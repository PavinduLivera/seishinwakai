"use client";

import * as XLSX from "xlsx";
import {
  ExcelDropdownRule,
  downloadWorkbookWithDropdowns,
} from "./xlsxDropdowns";
import {
  INITIAL_DOJOS,
  generateNextExternalPlayerCode,
  generateNextRegNo,
  getDojos,
  normalizeMembershipNo,
} from "./adminStore";
import {
  BELT_RANKS,
  BeltRank,
  BlackBeltCertificate,
  DojoBranch,
  Member,
  PlayerStatus,
  hasValidCallingName,
  isBlackBelt,
  normalizeBeltRank,
} from "./types";

export interface RawMemberExcelRow {
  rowNumber: number;
  reg_no: string;
  member_type: string;
  calling_name: string;
  full_name: string;
  dob: string;
  gender: string;
  nationality: string;
  school_name: string;
  phone: string;
  dojo_name: string;
  external_dojo_name: string;
  current_belt: string;
  dan_certificate_no: string;
  dan_certificate_date: string;
  joined_date: string;
  emergency_name: string;
  emergency_relationship: string;
  emergency_phone_1: string;
  emergency_phone_2: string;
  is_player: string;
  annual_fee_paid: string;
  status: string;
  notes: string;
}

export type MemberImportRowAction =
  | "create"
  | "update"
  | "skip_duplicate"
  | "error";

export interface MemberImportPreviewRow {
  rowNumber: number;
  action: MemberImportRowAction;
  error?: string;
  note?: string;
  rawName: string;
  rawRegNo: string;
  member?: Member;
}

export interface MemberImportPreview {
  rows: MemberImportPreviewRow[];
  createCount: number;
  updateCount: number;
  skippedCount: number;
  errorCount: number;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().split("T")[0];
  }
  if (typeof val === "number" && val > 15000 && val < 70000) {
    // Handle Excel serial date numbers (e.g. 40645 -> 2011-04-12)
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, "0")}-${String(parsed.m).padStart(
        2,
        "0"
      )}-${String(parsed.d).padStart(2, "0")}`;
    }
  }
  return String(val).trim();
}

function normalizeDateString(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "";
  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // YYYY/MM/DD
  const ymdSlash = s.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (ymdSlash) {
    return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, "0")}-${ymdSlash[3].padStart(
      2,
      "0"
    )}`;
  }
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  return s;
}

function parseBooleanish(raw: string, defaultVal: boolean): boolean {
  const s = (raw || "").trim().toLowerCase();
  if (!s) return defaultVal;
  if (["yes", "y", "true", "1", "paid", "active"].includes(s)) return true;
  if (["no", "n", "false", "0", "unpaid", "inactive"].includes(s)) return false;
  return defaultVal;
}

function parseGender(raw: string): "Male" | "Female" {
  const s = (raw || "").trim().toLowerCase();
  if (s.startsWith("f") || s === "girl" || s === "woman") return "Female";
  return "Male";
}

function parseStatus(raw: string): PlayerStatus {
  const s = (raw || "").trim().toLowerCase();
  if (s === "inactive" || s === "left" || s === "suspended") return "inactive";
  return "active";
}

function parseBeltFuzzy(raw: string): BeltRank {
  const s = (raw || "").trim();
  if (!s) return "10th Kyu - White";
  const lower = s.toLowerCase();

  // Exact or normalized match
  const direct = BELT_RANKS.find((b) => b.toLowerCase() === lower);
  if (direct) return direct;

  // Match Dan ranks
  const danMatch = lower.match(/(\d+)(?:st|nd|rd|th)?\s*dan/);
  if (danMatch) {
    const num = Number(danMatch[1]);
    if (num === 1) return "1st Dan - Black";
    if (num === 2) return "2nd Dan - Black";
    if (num === 3) return "3rd Dan - Black";
    if (num === 4) return "4th Dan - Black";
    if (num >= 5) return "5th Dan - Black";
  }

  // Match Kyu number
  const kyuMatch = lower.match(/(\d+)(?:st|nd|rd|th)?\s*kyu/);
  if (kyuMatch) {
    const kyuNum = Number(kyuMatch[1]);
    const matched = BELT_RANKS.find((b) =>
      b.toLowerCase().startsWith(`${kyuNum}`)
    );
    if (matched) return matched;
  }

  // Match color keywords
  if (lower.includes("white")) return "10th Kyu - White";
  if (lower.includes("yellow")) return "9th Kyu - Yellow";
  if (lower.includes("orange")) return "7th Kyu - Orange";
  if (lower.includes("green")) return "6th Kyu - Green";
  if (lower.includes("blue")) return "5th Kyu - Blue";
  if (lower.includes("purple")) return "4th Kyu - Purple";
  if (lower.includes("brown")) return "3rd Kyu - Brown";
  if (lower.includes("black")) return "1st Dan - Black";

  return normalizeBeltRank(s);
}

function matchDojo(rawDojo: string, dojos: DojoBranch[]): DojoBranch {
  const fallback = dojos[0] ?? INITIAL_DOJOS[0];
  const clean = (rawDojo || "").trim().toLowerCase();
  if (!clean) return fallback;

  const exact = dojos.find((d) => d.name.toLowerCase() === clean);
  if (exact) return exact;

  const partial = dojos.find(
    (d) =>
      d.name.toLowerCase().includes(clean) ||
      clean.includes(d.name.toLowerCase()) ||
      d.name
        .toLowerCase()
        .split(/[\s-]+/)
        .some((word) => word.length >= 4 && clean.includes(word))
  );
  return partial ?? fallback;
}

const HEADER_ALIASES: Record<
  keyof Omit<RawMemberExcelRow, "rowNumber">,
  string[]
> = {
  reg_no: [
    "membershipno",
    "membershipnumber",
    "memberno",
    "membernumber",
    "jksno",
    "jksid",
    "regno",
    "registrationno",
    "id",
    "playerid",
  ],
  member_type: ["membertype", "registrationtype", "type", "membership"],
  calling_name: ["callingname", "nickname", "firstname", "shortName", "shortname"],
  full_name: [
    "fullnamecertificate",
    "fullnameasoncertificate",
    "fullname",
    "certificatename",
    "membername",
    "playername",
    "studentname",
    "name",
  ],
  dob: ["dateofbirth", "dob", "birthday", "birthdate"],
  gender: ["gender", "sex"],
  nationality: ["nationality", "country"],
  school_name: ["school", "schoolname", "college"],
  phone: [
    "contactnumber",
    "contactno",
    "phone",
    "phonenumber",
    "mobile",
    "mobileno",
    "telephone",
    "tel",
  ],
  dojo_name: ["dojobranch", "dojo", "branch", "trainingcenter", "center"],
  external_dojo_name: ["externaldojo", "externalclub", "otherdojo"],
  current_belt: [
    "currentbelt",
    "currentkyu",
    "beltrank",
    "belt",
    "kyu",
    "rank",
    "grade",
  ],
  joined_date: ["joineddate", "joindate", "datejoined", "enrolleddate"],
  emergency_name: [
    "parentemergencyname",
    "emergencyname",
    "parentname",
    "guardianname",
    "guardian",
    "parent",
  ],
  emergency_relationship: [
    "relationship",
    "emergencyrelationship",
    "relation",
  ],
  emergency_phone_1: [
    "emergencycontact1",
    "contactnumber1",
    "parentphone",
    "parentcontact",
    "guardianphone",
    "emergencyphone1",
    "emergencyphone",
  ],
  emergency_phone_2: [
    "emergencycontact2",
    "contactnumber2",
    "emergencyphone2",
    "secondaryphone",
  ],
  is_player: ["activeplayer", "isplayer", "player"],
  annual_fee_paid: [
    "annualfeepaid",
    "annualfee",
    "membershipfee",
    "feepaid",
    "renewal",
  ],
  status: ["status", "membershipstatus"],
  dan_certificate_no: [
    "blackbeltcertno",
    "blackbeltcertificateno",
    "dancertificateno",
    "dancertno",
    "certificateregistrationno",
    "certificateregno",
    "certificateno",
    "blackbeltregno",
  ],
  dan_certificate_date: [
    "blackbeltcertdate",
    "dancertificatedate",
    "dancertdate",
    "blackbeltissuedate",
    "certificateissuedate",
  ],
  notes: ["notes", "remarks", "comments"],
};

function mapRowFromHeaders(
  headers: string[],
  values: unknown[],
  rowNumber: number
): RawMemberExcelRow {
  const normalizedHeaders = headers.map(normalizeHeader);

  const getVal = (field: keyof Omit<RawMemberExcelRow, "rowNumber">): string => {
    const aliases = HEADER_ALIASES[field];
    for (const alias of aliases) {
      const idx = normalizedHeaders.indexOf(alias);
      if (idx !== -1) {
        const val = cellToString(values[idx]);
        if (val) return val;
      }
    }
    return "";
  };

  return {
    rowNumber,
    reg_no: getVal("reg_no"),
    member_type: getVal("member_type"),
    calling_name: getVal("calling_name"),
    full_name: getVal("full_name"),
    dob: getVal("dob"),
    gender: getVal("gender"),
    nationality: getVal("nationality"),
    school_name: getVal("school_name"),
    phone: getVal("phone"),
    dojo_name: getVal("dojo_name"),
    external_dojo_name: getVal("external_dojo_name"),
    current_belt: getVal("current_belt"),
    dan_certificate_no: getVal("dan_certificate_no"),
    dan_certificate_date: getVal("dan_certificate_date"),
    joined_date: getVal("joined_date"),
    emergency_name: getVal("emergency_name"),
    emergency_relationship: getVal("emergency_relationship"),
    emergency_phone_1: getVal("emergency_phone_1"),
    emergency_phone_2: getVal("emergency_phone_2"),
    is_player: getVal("is_player"),
    annual_fee_paid: getVal("annual_fee_paid"),
    status: getVal("status"),
    notes: getVal("notes"),
  };
}

export async function parseMembersExcelFile(
  file: File
): Promise<RawMemberExcelRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The uploaded Excel file has no sheets.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (matrix.length < 2) {
    throw new Error(
      "The file must contain a header row and at least one member row."
    );
  }

  const headers = matrix[0].map((h) => cellToString(h));
  const parsed: RawMemberExcelRow[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const rowValues = matrix[i];
    if (!Array.isArray(rowValues)) continue;
    const nonEmpty = rowValues.some((c) => cellToString(c) !== "");
    if (!nonEmpty) continue;
    parsed.push(mapRowFromHeaders(headers, rowValues, i + 1));
  }

  return parsed;
}

export function buildMembersImportPreview(
  rawRows: RawMemberExcelRow[],
  existingMembers: Member[],
  options: {
    updateExisting: boolean;
    feeYear: string;
  }
): MemberImportPreview {
  const dojos = getDojos();
  const todayIso = new Date().toISOString().split("T")[0];
  const existingByReg = new Map<string, Member>(
    existingMembers.map((m) => [normalizeMembershipNo(m.reg_no), m])
  );

  // Track simulated list so auto-assigned JKS / EXT codes increment cleanly row-by-row
  const workingList: Member[] = [...existingMembers];
  const seenInFile = new Set<string>();
  const rows: MemberImportPreviewRow[] = [];

  for (const raw of rawRows) {
    const fullName = raw.full_name.trim();
    if (!fullName) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        error: "Full Name (Certificate) is required.",
        rawName: raw.calling_name || "(Missing Name)",
        rawRegNo: raw.reg_no || "—",
      });
      continue;
    }

    const typeLower = raw.member_type.trim().toLowerCase();
    const isAssocMember = !(
      typeLower.includes("non") ||
      typeLower.includes("ext") ||
      raw.reg_no.trim().toUpperCase().startsWith("EXT-")
    );

    let regNo = raw.reg_no.trim()
      ? normalizeMembershipNo(raw.reg_no)
      : isAssocMember
      ? generateNextRegNo(workingList)
      : generateNextExternalPlayerCode(workingList);

    // Ensure raw numeric membership codes like "15" become "JKS0015" for Association Members
    if (isAssocMember && /^\d+$/.test(regNo)) {
      regNo = `JKS${regNo.padStart(4, "0")}`;
    }

    if (seenInFile.has(regNo)) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "skip_duplicate",
        note: `Duplicate Membership No (${regNo}) inside this Excel file.`,
        rawName: fullName,
        rawRegNo: regNo,
      });
      continue;
    }
    seenInFile.add(regNo);

    const existing = existingByReg.get(regNo);
    if (existing && !options.updateExisting) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "skip_duplicate",
        note: `Already exists (${existing.full_name}). Enable "Update existing" to overwrite.`,
        rawName: fullName,
        rawRegNo: regNo,
      });
      continue;
    }

    const matchedDojo = matchDojo(raw.dojo_name, dojos);
    const rawCallingClean = raw.calling_name.trim();
    const callingName = hasValidCallingName(rawCallingClean)
      ? rawCallingClean
      : existing?.calling_name && hasValidCallingName(existing.calling_name)
      ? existing.calling_name
      : undefined;
    const schoolClean = raw.school_name.trim();
    const belt = parseBeltFuzzy(raw.current_belt);
    const feePaid = parseBooleanish(raw.annual_fee_paid, false);
    const existingRenewals = existing?.membership_renewals ?? {};

    const member: Member = {
      id: existing?.id || `pl-${Date.now()}-${raw.rowNumber}`,
      reg_no: regNo,
      profile_photo_url: existing?.profile_photo_url,
      calling_name: callingName,
      full_name: fullName,
      dob: normalizeDateString(raw.dob) || existing?.dob || "",
      gender: raw.gender
        ? parseGender(raw.gender)
        : existing?.gender || "Male",
      nationality:
        raw.nationality.trim() || existing?.nationality || "Sri Lankan",
      attends_school: Boolean(schoolClean) || Boolean(existing?.attends_school),
      school_name: schoolClean || existing?.school_name || undefined,
      phone: raw.phone.trim() || existing?.phone || "",
      guardian_name:
        raw.emergency_name.trim() || existing?.guardian_name || undefined,
      emergency_name:
        raw.emergency_name.trim() || existing?.emergency_name || undefined,
      emergency_relationship:
        raw.emergency_relationship.trim() ||
        existing?.emergency_relationship ||
        (raw.emergency_name.trim() ? "Parent" : undefined),
      emergency_phone_1:
        raw.emergency_phone_1.trim() ||
        existing?.emergency_phone_1 ||
        undefined,
      emergency_phone_2:
        raw.emergency_phone_2.trim() ||
        existing?.emergency_phone_2 ||
        undefined,
      dojo_id: matchedDojo.id,
      dojo_name: matchedDojo.name,
      sensei_name: matchedDojo.senseiName,
      current_belt: belt,
      joined_date:
        normalizeDateString(raw.joined_date) ||
        existing?.joined_date ||
        todayIso,
      status: raw.status ? parseStatus(raw.status) : existing?.status || "active",
      is_association_member: isAssocMember,
      external_dojo_name: !isAssocMember
        ? raw.external_dojo_name.trim() ||
          existing?.external_dojo_name ||
          undefined
        : undefined,
      is_player: isAssocMember
        ? parseBooleanish(raw.is_player, existing?.is_player !== false)
        : true,
      membership_renewals: isAssocMember
        ? {
            ...existingRenewals,
            [options.feeYear]: feePaid
              ? {
                  paid: true,
                  paid_date:
                    existingRenewals[options.feeYear]?.paid_date || todayIso,
                  receipt_no:
                    existingRenewals[options.feeYear]?.receipt_no ||
                    `MEM-${options.feeYear}-${regNo}`,
                }
              : existingRenewals[options.feeYear] ?? { paid: false },
          }
        : undefined,
      achievements: existing?.achievements,
      dan_certificates: (() => {
        const existingCerts = [...(existing?.dan_certificates ?? [])];
        const rawCert = raw.dan_certificate_no.trim();
        if (rawCert) {
          const danRank: BeltRank = isBlackBelt(belt)
            ? belt
            : "1st Dan - Black";
          const certEntry: BlackBeltCertificate = {
            certificate_no: rawCert,
            dan_rank: danRank,
            issued_date:
              normalizeDateString(raw.dan_certificate_date) ||
              normalizeDateString(raw.joined_date) ||
              todayIso,
          };
          const idx = existingCerts.findIndex(
            (c) =>
              c.certificate_no.trim().toUpperCase() === rawCert.toUpperCase()
          );
          if (idx >= 0) existingCerts[idx] = { ...existingCerts[idx], ...certEntry };
          else existingCerts.unshift(certEntry);
        }
        return existingCerts.length > 0 ? existingCerts : undefined;
      })(),
      notes: raw.notes.trim() || existing?.notes || undefined,
    };

    workingList.push(member);
    rows.push({
      rowNumber: raw.rowNumber,
      action: existing ? "update" : "create",
      note: existing
        ? `Updates existing record (${existing.reg_no})`
        : !raw.reg_no.trim()
        ? `Auto-assigned ${regNo}`
        : undefined,
      rawName: fullName,
      rawRegNo: regNo,
      member,
    });
  }

  return {
    rows,
    createCount: rows.filter((r) => r.action === "create").length,
    updateCount: rows.filter((r) => r.action === "update").length,
    skippedCount: rows.filter((r) => r.action === "skip_duplicate").length,
    errorCount: rows.filter((r) => r.action === "error").length,
  };
}

export function downloadMembersExcelTemplate(): void {
  const dojos = getDojos();
  const sampleDojo1 = dojos[0]?.name || "Hombo Dojo - Piliyandala";
  const sampleDojo2 = dojos[1]?.name || sampleDojo1;

  const templateRows = [
    {
      "Membership No": "JKS0001",
      "Member Type": "Member",
      "Calling Name": "Kavindu",
      "Full Name (Certificate)": "Kavindu Nimal Perera",
      "Date of Birth": "2011-04-12",
      Gender: "Male",
      Nationality: "Sri Lankan",
      School: "Royal College, Colombo",
      "Contact Number": "0771234567",
      "Dojo Branch": sampleDojo1,
      "External Dojo": "",
      "Current Belt": "1st Dan - Black",
      "Black Belt Cert No": "JKS-DAN-0001",
      "Black Belt Cert Date": "2025-12-10",
      "Joined Date": "2024-02-10",
      "Parent / Emergency Name": "Nimal Perera",
      Relationship: "Father",
      "Emergency Contact 1": "0771234567",
      "Emergency Contact 2": "0712345670",
      "Active Player": "Yes",
      "Annual Fee Paid": "Yes",
      Status: "Active",
      Notes: "Replace or delete sample rows before uploading",
    },
    {
      "Membership No": "",
      "Member Type": "Non-Member",
      "Calling Name": "Sithum",
      "Full Name (Certificate)": "Sithum Jayasooriya",
      "Date of Birth": "2012-06-15",
      Gender: "Male",
      Nationality: "Sri Lankan",
      School: "Prince of Wales' College, Moratuwa",
      "Contact Number": "0719988776",
      "Dojo Branch": sampleDojo2,
      "External Dojo": "External Dojo (Panadura)",
      "Current Belt": "5th Kyu - Blue",
      "Black Belt Cert No": "",
      "Black Belt Cert Date": "",
      "Joined Date": "2025-01-15",
      "Parent / Emergency Name": "Lakshman Jayasooriya",
      Relationship: "Father",
      "Emergency Contact 1": "0719988776",
      "Emergency Contact 2": "",
      "Active Player": "Yes",
      "Annual Fee Paid": "No",
      Status: "Active",
      Notes: "Leave Membership No blank to auto-assign JKS / EXT ID",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(templateRows);
  ws["!cols"] = [
    { wch: 15 }, // A: Membership No
    { wch: 14 }, // B: Member Type
    { wch: 16 }, // C: Calling Name
    { wch: 30 }, // D: Full Name (Certificate)
    { wch: 14 }, // E: Date of Birth
    { wch: 10 }, // F: Gender
    { wch: 14 }, // G: Nationality
    { wch: 28 }, // H: School
    { wch: 15 }, // I: Contact Number
    { wch: 28 }, // J: Dojo Branch
    { wch: 22 }, // K: External Dojo
    { wch: 20 }, // L: Current Belt
    { wch: 18 }, // M: Black Belt Cert No
    { wch: 18 }, // N: Black Belt Cert Date
    { wch: 14 }, // O: Joined Date
    { wch: 22 }, // P: Parent / Emergency Name
    { wch: 14 }, // Q: Relationship
    { wch: 18 }, // R: Emergency Contact 1
    { wch: 18 }, // S: Emergency Contact 2
    { wch: 14 }, // T: Active Player
    { wch: 16 }, // U: Annual Fee Paid
    { wch: 11 }, // V: Status
    { wch: 32 }, // W: Notes
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Members");

  // Reference Sheet with valid Belt Ranks & Dojo Names (used by native Excel dropdowns)
  const maxRefLen = Math.max(BELT_RANKS.length, dojos.length, 2);
  const refRows = Array.from({ length: maxRefLen }, (_, i) => ({
    "Valid Belt Ranks": BELT_RANKS[i] ?? "",
    "Registered Dojo / School Branches": dojos[i]?.name ?? "",
    "Member Type Options":
      i === 0 ? "Member" : i === 1 ? "Non-Member" : "",
  }));
  const refSheet = XLSX.utils.json_to_sheet(refRows);
  refSheet["!cols"] = [{ wch: 22 }, { wch: 34 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, refSheet, "Reference");

  // Register official Excel Named Ranges so cross-sheet dropdowns work cleanly on every Excel (Mac/Windows) version
  const namedRanges: { Name: string; Ref: string }[] = [
    { Name: "BeltRanks", Ref: `Reference!$A$2:$A$${1 + BELT_RANKS.length}` },
  ];
  if (dojos.length > 0) {
    namedRanges.push({
      Name: "DojoBranches",
      Ref: `Reference!$B$2:$B$${1 + dojos.length}`,
    });
  }
  wb.Workbook = { Names: namedRanges };

  // Real native Excel dropdowns (Data Validation) for rows 2..500
  const dropdownRules: ExcelDropdownRule[] = [
    {
      sqref: "L2:L500",
      formula: "BeltRanks",
      promptTitle: "Current Kyu / Belt Rank",
      prompt: "Select an official Kyu or Dan Belt Rank from the dropdown.",
    },
    {
      sqref: "B2:B500",
      formula: '"Member,Non-Member"',
      promptTitle: "Member Type",
      prompt: "Select Member (Seishinwakai JKS) or Non-Member (External/School).",
    },
    {
      sqref: "F2:F500",
      formula: '"Male,Female"',
    },
    {
      sqref: "T2:T500",
      formula: '"Yes,No"',
    },
    {
      sqref: "U2:U500",
      formula: '"Yes,No"',
    },
    {
      sqref: "V2:V500",
      formula: '"Active,Inactive"',
    },
  ];

  if (dojos.length > 0) {
    dropdownRules.push({
      sqref: "J2:J500",
      formula: "DojoBranches",
      promptTitle: "Dojo Branch",
      prompt: "Select a registered Dojo or School branch.",
    });
  }

  downloadWorkbookWithDropdowns(
    wb,
    "Seishinwakai_Members_Import_Template.xlsx",
    dropdownRules
  );
}
