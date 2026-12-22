"use client";

import * as XLSX from "xlsx";
import {
  ExcelDropdownRule,
  downloadWorkbookWithDropdowns,
} from "./xlsxDropdowns";
import { INITIAL_DOJOS, getDojos, getMembershipStartNumber } from "./adminStore";
import {
  BELT_RANKS,
  BeltRank,
  GradingEvent,
  GradingResult,
  GradingResultStatus,
  Player,
  SHOTOKAN_KATAS,
  getNextBelt,
  hasAnyWGrade,
} from "./types";

export interface RawCandidateRow {
  rowNumber: number;
  reg_no: string;
  full_name: string;
  dojo_name: string;
  previous_belt: string;
  applied_belt: string;
  kihon: string;
  shitei_kata_name: string;
  shitei_kata: string;
  sentei_kata_name: string;
  sentei_kata: string;
  kumite: string;
  result: string;
  awarded_belt: string;
  certificate_no: string;
  remarks: string;
  phone: string;
  gender: string;
  dob: string;
}

export type ImportRowAction =
  | "create"
  | "create_with_new_player"
  | "update"
  | "skip_duplicate"
  | "error";

export interface CandidateImportPreviewRow {
  rowNumber: number;
  action: ImportRowAction;
  error?: string;
  note?: string;
  rawName: string;
  rawRegNo: string;
  candidateResult?: GradingResult;
  newPlayer?: Player;
}

export interface CandidateImportPreview {
  rows: CandidateImportPreviewRow[];
  readyToImportCount: number;
  newPlayersCount: number;
  updatesCount: number;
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
  return String(val).trim();
}

const HEADER_ALIASES: Record<keyof Omit<RawCandidateRow, "rowNumber">, string[]> = {
  reg_no: [
    "membershipno",
    "membershipnumber",
    "memberno",
    "membernumber",
    "jksno",
    "regno",
    "registrationno",
    "registrationnumber",
    "reg",
    "regid",
    "indexno",
    "studentid",
    "playerid",
    "memberid",
  ],
  full_name: [
    "fullname",
    "playername",
    "candidatename",
    "studentname",
    "name",
    "candidate",
    "player",
  ],
  dojo_name: ["dojoname", "dojo", "branch", "dojobranch", "club", "center"],
  previous_belt: [
    "previousbelt",
    "currentbelt",
    "frombelt",
    "existingbelt",
    "presentbelt",
    "oldbelt",
    "belt",
  ],
  applied_belt: [
    "appliedbelt",
    "targetbelt",
    "nextbelt",
    "gradingbelt",
    "forbelt",
    "applyingbelt",
    "applyingfor",
    "newbelt",
  ],
  kihon: ["kihon", "kihonscore", "kihonmarks", "basics"],
  shitei_kata_name: [
    "shiteikataname",
    "shiteiname",
    "shiteikata1",
    "kata1",
    "compulsorykataname",
  ],
  shitei_kata: [
    "shiteikata",
    "shitei",
    "shiteikatascore",
    "shiteikatamarks",
    "shiteikataresult",
    "compulsorykata",
  ],
  sentei_kata_name: [
    "senteikataname",
    "senteiname",
    "senteikata1",
    "kata2",
    "tokuikataname",
    "optionalkataname",
  ],
  sentei_kata: [
    "senteikata",
    "sentei",
    "senteikatascore",
    "senteikatamarks",
    "senteikataresult",
    "tokuikata",
    "optionalkata",
  ],
  kumite: ["kumite", "kumitescore", "kumitemarks", "sparring"],
  result: ["result", "status", "examresult", "grade", "outcome"],
  awarded_belt: ["awardedbelt", "promotedbelt", "finalbelt"],
  certificate_no: [
    "certificateno",
    "certificatenumber",
    "certno",
    "certificate",
    "cert",
  ],
  remarks: ["remarks", "remark", "notes", "note", "comments", "comment", "feedback"],
  phone: ["phone", "phonenumber", "contact", "contactno", "contactnumber", "mobile", "tel"],
  gender: ["gender", "sex"],
  dob: ["dob", "dateofbirth", "birthdate", "birthday"],
};

function getFieldValue(
  normalizedRow: Record<string, string>,
  field: keyof Omit<RawCandidateRow, "rowNumber">
): string {
  for (const alias of HEADER_ALIASES[field]) {
    const val = normalizedRow[alias];
    if (val !== undefined && val !== "") return val;
  }
  return "";
}

export function parseBeltRank(input: string): BeltRank | null {
  const raw = input.trim();
  if (!raw) return null;

  const lower = raw.toLowerCase().replace(/\s+/g, " ");

  // 1. Exact case-insensitive match
  const exact = BELT_RANKS.find((b) => b.toLowerCase() === lower);
  if (exact) return exact;

  // 2. Match by Dan number (e.g. "1st Dan", "2 Dan", "3rd Dan Black")
  const danMatch = lower.match(/\b([1-5])(?:st|nd|rd|th)?\s*dan\b/);
  if (danMatch) {
    const num = Number(danMatch[1]);
    const idx = 9 + num; // 1st Dan is index 10
    if (BELT_RANKS[idx]) return BELT_RANKS[idx];
  }

  // 3. Match by Kyu number (e.g. "10th Kyu", "9 kyu", "1st kyu")
  const kyuMatch = lower.match(/\b(10|[1-9])(?:st|nd|rd|th)?\s*kyu\b/);
  if (kyuMatch) {
    const kyu = Number(kyuMatch[1]);
    const idx = 10 - kyu; // 10th Kyu is index 0, 1st Kyu is index 9
    if (BELT_RANKS[idx]) return BELT_RANKS[idx];
  }

  // 4. Match by color / stripe keywords
  if (lower.includes("white")) return "10th Kyu - White";
  if (lower.includes("yellow")) {
    if (
      lower.includes("stripe") ||
      lower.includes("2nd") ||
      lower.includes("second") ||
      lower.includes("8")
    ) {
      return "8th Kyu - Yellow";
    }
    return "9th Kyu - Yellow";
  }
  if (lower.includes("orange")) return "7th Kyu - Orange";
  if (lower.includes("green")) return "6th Kyu - Green";
  if (lower.includes("blue")) return "5th Kyu - Blue";
  if (lower.includes("purple")) return "4th Kyu - Purple";
  if (lower.includes("brown")) {
    if (
      lower.includes("double") ||
      lower.includes("2 stripe") ||
      lower.includes("two stripe") ||
      lower.includes("1st")
    ) {
      return "1st Kyu - Brown";
    }
    if (
      lower.includes("stripe") ||
      lower.includes("1 stripe") ||
      lower.includes("2nd")
    ) {
      return "2nd Kyu - Brown";
    }
    return "3rd Kyu - Brown";
  }
  if (lower.includes("black")) return "1st Dan - Black";

  return null;
}

export function parseResultStatus(input: string): GradingResultStatus | null {
  const lower = input.trim().toLowerCase();
  if (!lower || lower === "pending") return "pending";
  if (lower === "pass" || lower === "passed" || lower === "p") return "pass";
  if (
    lower === "provisional pass" ||
    lower === "provisional_pass" ||
    lower === "provisional" ||
    lower === "prov" ||
    lower === "prov pass" ||
    lower === "p.pass" ||
    lower === "pp" ||
    lower === "merit"
  ) {
    return "provisional_pass";
  }
  if (lower === "fail" || lower === "failed" || lower === "f") return "fail";
  if (lower === "absent" || lower === "ab" || lower === "abs") return "absent";
  return null;
}

function matchDojo(input: string) {
  const activeDojos = getDojos();
  const defaultDojo = activeDojos[0] ?? INITIAL_DOJOS[0];
  const raw = input.trim().toLowerCase();
  if (!raw) return defaultDojo;

  const matched = activeDojos.find((d) => {
    const nameLower = d.name.toLowerCase();
    return (
      nameLower === raw ||
      nameLower.includes(raw) ||
      raw.includes(nameLower) ||
      nameLower.split(/[\s-]+/).some((token) => token.length > 3 && raw.includes(token))
    );
  });

  return matched ?? {
    ...defaultDojo,
    name: input.trim(),
  };
}

function extractMaxRegNumber(players: Player[]): number {
  return players.reduce((max, p) => {
    const match = p.reg_no.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
}

export async function parseCandidatesExcelFile(file: File): Promise<RawCandidateRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The uploaded workbook has no sheets.");
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: "",
    raw: false,
  });

  const rows: RawCandidateRow[] = [];

  rawObjects.forEach((obj, index) => {
    const normalizedRow: Record<string, string> = {};
    for (const [key, value] of Object.entries(obj)) {
      const normKey = normalizeHeader(key);
      if (normKey) {
        normalizedRow[normKey] = cellToString(value);
      }
    }

    const row: RawCandidateRow = {
      rowNumber: index + 2, // Row 1 is headers in Excel
      reg_no: getFieldValue(normalizedRow, "reg_no"),
      full_name: getFieldValue(normalizedRow, "full_name"),
      dojo_name: getFieldValue(normalizedRow, "dojo_name"),
      previous_belt: getFieldValue(normalizedRow, "previous_belt"),
      applied_belt: getFieldValue(normalizedRow, "applied_belt"),
      kihon: getFieldValue(normalizedRow, "kihon"),
      shitei_kata_name: getFieldValue(normalizedRow, "shitei_kata_name"),
      shitei_kata: getFieldValue(normalizedRow, "shitei_kata"),
      sentei_kata_name: getFieldValue(normalizedRow, "sentei_kata_name"),
      sentei_kata: getFieldValue(normalizedRow, "sentei_kata"),
      kumite: getFieldValue(normalizedRow, "kumite"),
      result: getFieldValue(normalizedRow, "result"),
      awarded_belt: getFieldValue(normalizedRow, "awarded_belt"),
      certificate_no: getFieldValue(normalizedRow, "certificate_no"),
      remarks: getFieldValue(normalizedRow, "remarks"),
      phone: getFieldValue(normalizedRow, "phone"),
      gender: getFieldValue(normalizedRow, "gender"),
      dob: getFieldValue(normalizedRow, "dob"),
    };

    // Skip completely blank rows
    const hasAnyValue = Object.entries(row).some(
      ([k, v]) => k !== "rowNumber" && String(v).trim() !== ""
    );
    if (hasAnyValue) {
      rows.push(row);
    }
  });

  return rows;
}

export function buildCandidateImportPreview(params: {
  rawRows: RawCandidateRow[];
  selectedEvent: GradingEvent;
  existingPlayers: Player[];
  existingEventResults: GradingResult[];
  autoCreatePlayers: boolean;
  updateExistingCandidates: boolean;
}): CandidateImportPreview {
  const {
    rawRows,
    selectedEvent,
    existingPlayers,
    existingEventResults,
    autoCreatePlayers,
    updateExistingCandidates,
  } = params;

  const playersByReg = new Map<string, Player>();
  const playersByName = new Map<string, Player>();
  for (const p of existingPlayers) {
    playersByReg.set(p.reg_no.trim().toUpperCase(), p);
    playersByName.set(p.full_name.trim().toLowerCase(), p);
  }

  const eventResultByPlayerId = new Map<string, GradingResult>();
  for (const r of existingEventResults) {
    eventResultByPlayerId.set(r.player_id, r);
  }

  const seenPlayerIdsInFile = new Set<string>();
  const seenNamesInFile = new Set<string>();

  const dateParts = selectedEvent.grading_date.split("-");
  const ym = dateParts.length >= 2 ? `${dateParts[0]}-${dateParts[1]}` : String(new Date().getFullYear());
  let certCounter = existingEventResults.length;
  let nextRegCounter = Math.max(
    extractMaxRegNumber(existingPlayers),
    getMembershipStartNumber() - 1
  );
  const currentYear = new Date().getFullYear();
  const todayIso = new Date().toISOString().split("T")[0];
  const batchStamp = Date.now();

  const previewRows: CandidateImportPreviewRow[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i];
    const cleanReg = raw.reg_no.trim().toUpperCase();
    const cleanName = raw.full_name.trim();

    if (!cleanReg && !cleanName) {
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawName: "(Blank)",
        rawRegNo: "",
        error: "Missing both Reg No and Full Name.",
      });
      continue;
    }

    // 1. Resolve player (match by Reg No first, then Full Name)
    let matchedPlayer =
      (cleanReg ? playersByReg.get(cleanReg) : undefined) ??
      (cleanName ? playersByName.get(cleanName.toLowerCase()) : undefined);

    let newPlayerToCreate: Player | undefined;

    if (!matchedPlayer) {
      if (!autoCreatePlayers) {
        previewRows.push({
          rowNumber: raw.rowNumber,
          action: "error",
          rawName: cleanName || "(Unknown)",
          rawRegNo: cleanReg,
          error:
            "Player not found in Players list. Enable 'Auto-register new players' or add them first.",
        });
        continue;
      }

      if (!cleanName) {
        previewRows.push({
          rowNumber: raw.rowNumber,
          action: "error",
          rawName: "(Missing Name)",
          rawRegNo: cleanReg,
          error: "Full Name is required to auto-register a new player.",
        });
        continue;
      }

      // Check duplicate within the same uploaded file
      const nameKey = cleanName.toLowerCase();
      if (seenNamesInFile.has(nameKey)) {
        previewRows.push({
          rowNumber: raw.rowNumber,
          action: "skip_duplicate",
          rawName: cleanName,
          rawRegNo: cleanReg,
          note: "Duplicate row in uploaded file.",
        });
        continue;
      }

      const parsedPrevForNew = raw.previous_belt
        ? parseBeltRank(raw.previous_belt)
        : "10th Kyu - White";
      if (raw.previous_belt && !parsedPrevForNew) {
        previewRows.push({
          rowNumber: raw.rowNumber,
          action: "error",
          rawName: cleanName,
          rawRegNo: cleanReg,
          error: `Unrecognized Previous Belt: "${raw.previous_belt}".`,
        });
        continue;
      }

      const resolvedDojo = matchDojo(raw.dojo_name);
      const assignedRegNo =
        cleanReg || `JKS${String(++nextRegCounter).padStart(4, "0")}`;
      const normalizedGender: "Male" | "Female" =
        raw.gender.trim().toLowerCase().startsWith("f") ? "Female" : "Male";

      newPlayerToCreate = {
        id: `pl-${batchStamp}-${i}`,
        reg_no: assignedRegNo,
        full_name: cleanName,
        dob: raw.dob || "",
        gender: normalizedGender,
        phone: raw.phone || "",
        dojo_id: resolvedDojo.id,
        dojo_name: resolvedDojo.name,
        sensei_name: resolvedDojo.senseiName,
        current_belt: parsedPrevForNew ?? "10th Kyu - White",
        joined_date: todayIso,
        status: "active",
      };

      matchedPlayer = newPlayerToCreate;
      playersByReg.set(assignedRegNo, newPlayerToCreate);
      playersByName.set(nameKey, newPlayerToCreate);
    }

    // 2. Duplicate check within uploaded file
    if (seenPlayerIdsInFile.has(matchedPlayer.id)) {
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "skip_duplicate",
        rawName: matchedPlayer.full_name,
        rawRegNo: matchedPlayer.reg_no,
        note: "Duplicate candidate in this Excel file.",
      });
      continue;
    }

    // 3. Check if already enrolled in this grading event
    const existingResult = eventResultByPlayerId.get(matchedPlayer.id);
    if (existingResult && !updateExistingCandidates) {
      seenPlayerIdsInFile.add(matchedPlayer.id);
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "skip_duplicate",
        rawName: matchedPlayer.full_name,
        rawRegNo: matchedPlayer.reg_no,
        note: "Already in this grading event (skipped).",
      });
      continue;
    }

    // 4. Parse belts & result status
    const previousBelt = raw.previous_belt
      ? parseBeltRank(raw.previous_belt)
      : existingResult?.previous_belt ?? matchedPlayer.current_belt;
    if (!previousBelt) {
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawName: matchedPlayer.full_name,
        rawRegNo: matchedPlayer.reg_no,
        error: `Unrecognized Previous Belt: "${raw.previous_belt}".`,
      });
      continue;
    }

    const appliedBelt = raw.applied_belt
      ? parseBeltRank(raw.applied_belt)
      : existingResult?.applied_belt ?? getNextBelt(previousBelt);
    if (!appliedBelt) {
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawName: matchedPlayer.full_name,
        rawRegNo: matchedPlayer.reg_no,
        error: `Unrecognized Applied Belt: "${raw.applied_belt}".`,
      });
      continue;
    }

    const status = parseResultStatus(raw.result);
    if (!status) {
      previewRows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawName: matchedPlayer.full_name,
        rawRegNo: matchedPlayer.reg_no,
        error: `Invalid Result "${raw.result}". Use Pass, Provisional Pass, Fail, Absent, or Pending.`,
      });
      continue;
    }

    const isPassing = status === "pass" || status === "provisional_pass";
    let awardedBelt: BeltRank;
    if (isPassing) {
      if (raw.awarded_belt) {
        const parsedAwarded = parseBeltRank(raw.awarded_belt);
        if (!parsedAwarded) {
          previewRows.push({
            rowNumber: raw.rowNumber,
            action: "error",
            rawName: matchedPlayer.full_name,
            rawRegNo: matchedPlayer.reg_no,
            error: `Unrecognized Awarded Belt: "${raw.awarded_belt}".`,
          });
          continue;
        }
        awardedBelt = parsedAwarded;
      } else {
        awardedBelt = appliedBelt;
      }
    } else {
      awardedBelt = previousBelt;
    }

    let certNo = raw.certificate_no.trim() || existingResult?.certificate_no || "";
    if (isPassing && !certNo) {
      certCounter += 1;
      certNo = `SWK-${ym}-${String(certCounter).padStart(3, "0")}`;
    }

    const rawKihon = raw.kihon.trim() || existingResult?.kihon || undefined;
    const rawShitei =
      raw.shitei_kata.trim() || existingResult?.shitei_kata || undefined;
    const rawSentei =
      raw.sentei_kata.trim() || existingResult?.sentei_kata || undefined;
    const rawKumite = raw.kumite.trim() || existingResult?.kumite || undefined;

    const effectiveStatus: GradingResultStatus =
      status === "pass" &&
      hasAnyWGrade({
        kihon: rawKihon,
        shitei_kata: rawShitei,
        sentei_kata: rawSentei,
        kumite: rawKumite,
      })
        ? "provisional_pass"
        : status;

    const candidateResult: GradingResult = {
      id: existingResult ? existingResult.id : `res-${batchStamp}-${i}`,
      grading_event_id: selectedEvent.id,
      player_id: matchedPlayer.id,
      reg_no: matchedPlayer.reg_no,
      player_name: matchedPlayer.full_name,
      dojo_name: raw.dojo_name.trim() ? matchDojo(raw.dojo_name).name : matchedPlayer.dojo_name,
      previous_belt: previousBelt,
      applied_belt: appliedBelt,
      kihon: rawKihon,
      shitei_kata_name:
        raw.shitei_kata_name.trim() || existingResult?.shitei_kata_name || undefined,
      shitei_kata: rawShitei,
      sentei_kata_name:
        raw.sentei_kata_name.trim() || existingResult?.sentei_kata_name || undefined,
      sentei_kata: rawSentei,
      kumite: rawKumite,
      result: effectiveStatus,
      awarded_belt: awardedBelt,
      certificate_no: certNo,
      remarks: raw.remarks.trim() || existingResult?.remarks || undefined,
    };

    seenPlayerIdsInFile.add(matchedPlayer.id);
    seenNamesInFile.add(matchedPlayer.full_name.toLowerCase());

    const action: ImportRowAction = existingResult
      ? "update"
      : newPlayerToCreate
      ? "create_with_new_player"
      : "create";

    previewRows.push({
      rowNumber: raw.rowNumber,
      action,
      rawName: matchedPlayer.full_name,
      rawRegNo: matchedPlayer.reg_no,
      candidateResult,
      newPlayer: newPlayerToCreate,
      note:
        action === "create_with_new_player"
          ? "Will also register player in Players list"
          : action === "update"
          ? "Will update existing grading record"
          : undefined,
    });
  }

  let readyToImportCount = 0;
  let newPlayersCount = 0;
  let updatesCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const row of previewRows) {
    if (row.action === "create") {
      readyToImportCount += 1;
    } else if (row.action === "create_with_new_player") {
      readyToImportCount += 1;
      newPlayersCount += 1;
    } else if (row.action === "update") {
      readyToImportCount += 1;
      updatesCount += 1;
    } else if (row.action === "skip_duplicate") {
      skippedCount += 1;
    } else if (row.action === "error") {
      errorCount += 1;
    }
  }

  return {
    rows: previewRows,
    readyToImportCount,
    newPlayersCount,
    updatesCount,
    skippedCount,
    errorCount,
  };
}

export function downloadCandidatesTemplate(): void {
  const sampleRows = [
    {
      "Membership No": "JKS0001",
      "Name": "Kavindu Perera",
      "Dojo": "Hombo Dojo - Piliyandala",
      "Previous Belt": "6th Kyu - Green",
      "Applied Belt": "5th Kyu - Blue",
      "Kihon": "85",
      "Shitei Kata Name": "Heian Yondan",
      "Shitei Kata": "86",
      "Sentei Kata Name": "Heian Sandan",
      "Sentei Kata": "82",
      "Kumite": "84",
      "Result": "Pass",
      "Certificate No": "",
      "Remarks": "",
      "Phone": "0771234567",
      "Gender": "Male",
    },
    {
      "Membership No": "",
      "Name": "Nethmi Rajapaksa",
      "Dojo": "YMCA Branch - Moratuwa",
      "Previous Belt": "White",
      "Applied Belt": "Yellow",
      "Kihon": "75",
      "Shitei Kata Name": "Taikyoku Shodan",
      "Shitei Kata": "74",
      "Sentei Kata Name": "",
      "Sentei Kata": "—",
      "Kumite": "72",
      "Result": "Provisional Pass",
      "Certificate No": "",
      "Remarks": "Good Kihon and spirit",
      "Phone": "0719876543",
      "Gender": "Female",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [
    { wch: 16 },
    { wch: 24 },
    { wch: 26 },
    { wch: 24 },
    { wch: 24 },
    { wch: 10 },
    { wch: 18 },
    { wch: 12 },
    { wch: 18 },
    { wch: 12 },
    { wch: 10 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 },
    { wch: 14 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Candidates");

  // Second sheet with valid reference values
  const liveDojos = getDojos();
  const maxRefRows = Math.max(
    BELT_RANKS.length,
    SHOTOKAN_KATAS.length,
    liveDojos.length,
    5
  );
  const statuses = ["Pass", "Provisional Pass", "Fail", "Absent", "Pending"];
  const refRows = Array.from({ length: maxRefRows }, (_, idx) => ({
    "Valid Belt Ranks": BELT_RANKS[idx] ?? "",
    "Shotokan Katas": SHOTOKAN_KATAS[idx] ?? "",
    "Valid Results": statuses[idx] ?? "",
    "Available Dojos": liveDojos[idx]?.name ?? "",
  }));

  const refWs = XLSX.utils.json_to_sheet(refRows);
  refWs["!cols"] = [{ wch: 32 }, { wch: 22 }, { wch: 18 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, refWs, "Reference");

  const candidateNames: { Name: string; Ref: string }[] = [
    { Name: "BeltRanks", Ref: `Reference!$A$2:$A$${1 + BELT_RANKS.length}` },
    {
      Name: "ShotokanKatas",
      Ref: `Reference!$B$2:$B$${1 + SHOTOKAN_KATAS.length}`,
    },
    { Name: "GradingResults", Ref: `Reference!$C$2:$C$${1 + statuses.length}` },
  ];
  if (liveDojos.length > 0) {
    candidateNames.push({
      Name: "DojoBranches",
      Ref: `Reference!$D$2:$D$${1 + liveDojos.length}`,
    });
  }
  wb.Workbook = { Names: candidateNames };

  const candidateDropdowns: ExcelDropdownRule[] = [
    {
      sqref: "D2:D500",
      formula: "BeltRanks",
      promptTitle: "Previous Belt",
      prompt: "Select the candidate's current Kyu / Dan Belt Rank.",
    },
    {
      sqref: "E2:E500",
      formula: "BeltRanks",
      promptTitle: "Applied Belt",
      prompt: "Select the Kyu / Dan Belt Rank being graded for.",
    },
    {
      sqref: "G2:G500",
      formula: "ShotokanKatas",
      promptTitle: "Shitei Kata",
      prompt: "Select a Shotokan Kata from the list.",
    },
    {
      sqref: "I2:I500",
      formula: "ShotokanKatas",
      promptTitle: "Sentei Kata",
      prompt: "Select a Shotokan Kata from the list (optional).",
    },
    {
      sqref: "L2:L500",
      formula: "GradingResults",
      promptTitle: "Grading Result",
      prompt: "Select Pass, Provisional Pass, Fail, Absent, or Pending.",
    },
    {
      sqref: "P2:P500",
      formula: '"Male,Female"',
    },
  ];

  if (liveDojos.length > 0) {
    candidateDropdowns.push({
      sqref: "C2:C500",
      formula: "DojoBranches",
    });
  }

  downloadWorkbookWithDropdowns(
    wb,
    "Seishinwakai-Candidates-Template.xlsx",
    candidateDropdowns
  );
}
