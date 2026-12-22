"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaEye,
  FaCog,
  FaGraduationCap,
  FaShieldAlt,
  FaCheckCircle,
  FaExclamationCircle,
  FaTrophy,
  FaUserTie,
  FaUserGraduate,
  FaUsers,
  FaFileExcel,
  FaAward,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getDojos,
  getInstructors,
  getMembershipStartNumber,
  getMembers,
  isChiefInstructor,
  saveMember,
  savePlayersBatchWithSync,
  deleteMember,
  generateNextExternalPlayerCode,
  generateNextRegNo,
  getGradingResults,
  getGradingEvents,
  setMembershipStartNumber,
  togglePlayerAnnualFee,
} from "@/lib/adminStore";
import {
  BELT_RANKS,
  BeltRank,
  BlackBeltCertificate,
  DAN_BELT_RANKS,
  DojoBranch,
  GradingEvent,
  GradingResult,
  InstructorAccount,
  Member,
  PlayerStatus,
  calculateAgeFromDob,
  getActiveMembershipFeeYear,
  getAnnualFeeStatus,
  getBeltBadgeStyle,
  getMemberDisplayName,
  getMemberInitials,
  getMembershipFeeYears,
  hasValidCallingName,
  isAssociationMember,
  isBlackBelt,
  isMemberPlayer,
} from "@/lib/types";
import PlayerProfileModal from "./PlayerProfileModal";
import ProfilePhotoPicker from "./ProfilePhotoPicker";
import ImportMembersModal from "./ImportMembersModal";

const EMERGENCY_RELATIONSHIPS = [
  "Father",
  "Mother",
  "Guardian",
  "Spouse",
  "Brother / Sister",
  "Relative",
  "Other",
];

const COMMON_NATIONALITIES = [
  "Sri Lankan",
  "Japanese",
  "Indian",
  "British",
  "Australian",
  "American",
  "Canadian",
  "Maldivian",
  "Singaporean",
  "Malaysian",
  "German",
  "French",
];

/**
 * Extracts selectable Calling Name options from an official Certificate Full Name.
 * Skips single-letter initials (e.g. "M", "S", "C") and adds a "First Last" option when 2+ real names exist.
 */
function extractCallingNameOptions(fullName: string): string[] {
  const words = (fullName || "")
    .split(/\s+/)
    .map((w) => w.replace(/^[.,]+|[.,]+$/g, "").trim())
    .filter((w) => w.replace(/[^a-zA-Z0-9\u0D80-\u0DFF]/g, "").length >= 2);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    const key = w.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(w);
    }
  }

  if (unique.length >= 2) {
    const firstLast = `${unique[0]} ${unique[unique.length - 1]}`;
    if (!seen.has(firstLast.toLowerCase())) {
      unique.push(firstLast);
    }
  }

  return unique;
}

interface MemberFormState {
  id: string;
  reg_no: string;
  profile_photo_url?: string;
  calling_name: string;
  full_name: string;
  dob: string;
  gender: "Male" | "Female";
  nationality: string;
  attends_school: boolean;
  school_name: string;
  phone: string;
  emergency_name: string;
  emergency_relationship: string;
  emergency_phone_1: string;
  emergency_phone_2: string;
  dojo_id: number;
  current_belt: BeltRank;
  joined_date: string;
  status: PlayerStatus;
  is_association_member: boolean;
  external_dojo_name: string;
  is_player: boolean;
  annual_fee_paid: boolean;
  annual_fee_year: string;
  dan_certificates: BlackBeltCertificate[];
  notes: string;
}

type RoleFilter = "all" | "players_only" | "instructors" | "both";

interface MembersDirectoryViewProps {
  mode: "members" | "players";
}

export default function MembersDirectoryView({ mode }: MembersDirectoryViewProps) {
  const isPlayersView = mode === "players";
  const currentYearStr = getActiveMembershipFeeYear();
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [schoolBranches, setSchoolBranches] = useState<DojoBranch[]>([]);
  const [schoolMode, setSchoolMode] = useState<"partner" | "custom">("custom");
  const [members, setMembers] = useState<Member[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [results, setResults] = useState<GradingResult[]>([]);
  const [events, setEvents] = useState<GradingEvent[]>([]);
  const isChief = isChiefInstructor(currentUser);

  // Membership Number Sequence Config
  const [startSeqNumber, setStartSeqNumber] = useState<number>(1);
  const [seqModalOpen, setSeqModalOpen] = useState(false);
  const [seqInput, setSeqInput] = useState("1");

  // Annual Membership Fee Year Filter
  const [feeYear, setFeeYear] = useState<string>(currentYearStr);
  const [feeFilter, setFeeFilter] = useState<"all" | "paid" | "unpaid">("all");

  // Filters
  const [search, setSearch] = useState("");
  const [dojoFilter, setDojoFilter] = useState("all");
  const [beltFilter, setBeltFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [playerTypeFilter, setPlayerTypeFilter] = useState<
    "all" | "member" | "external"
  >("all");

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingMember, setViewingMember] = useState<Member | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const [form, setForm] = useState<MemberFormState>({
    id: "",
    reg_no: "",
    profile_photo_url: undefined,
    calling_name: "",
    full_name: "",
    dob: "",
    gender: "Male",
    nationality: "Sri Lankan",
    attends_school: true,
    school_name: "",
    phone: "",
    emergency_name: "",
    emergency_relationship: "Father",
    emergency_phone_1: "",
    emergency_phone_2: "",
    dojo_id: 1,
    current_belt: "10th Kyu - White",
    joined_date: new Date().toISOString().split("T")[0],
    status: "active",
    is_association_member: true,
    external_dojo_name: "",
    is_player: true,
    annual_fee_paid: false,
    annual_fee_year: currentYearStr,
    dan_certificates: [],
    notes: "",
  });

  useEffect(() => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    setCurrentUser(user);

    const allDojos = getDojos();
    const allMembers = getMembers();
    setSchoolBranches(allDojos.filter((d) => d.branch_type === "school"));
    setDojos(
      chief ? allDojos : branch ? allDojos.filter((d) => d.name === branch) : []
    );
    setMembers(
      chief
        ? allMembers
        : branch
        ? allMembers.filter((m) => m.dojo_name === branch)
        : []
    );
    setInstructors(getInstructors());
    setResults(getGradingResults());
    setEvents(getGradingEvents());
    const savedStart = getMembershipStartNumber();
    setStartSeqNumber(savedStart);
    setSeqInput(String(savedStart));
  }, []);

  const findLinkedInstructor = (member: Member): InstructorAccount | undefined =>
    instructors.find(
      (ins) =>
        (ins.player_id && ins.player_id === member.id) ||
        (ins.member_reg_no &&
          ins.member_reg_no.toUpperCase() === member.reg_no.toUpperCase())
    );

  // Association Members only (for official Members Registry)
  const associationMembersOnly = members.filter((m) => isAssociationMember(m));

  // Scoped base list: Association Members (Members view) OR all Active Players including Non-Member External/School Players (Players view)
  const baseList = isPlayersView
    ? members.filter((m) => isMemberPlayer(m))
    : associationMembersOnly;

  const nextAutoMembershipNo = generateNextRegNo(members);
  const liveFormAge = calculateAgeFromDob(form.dob);

  const handleSaveStartSeq = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(seqInput.replace(/\D/g, ""), 10);
    const saved = setMembershipStartNumber(Number.isNaN(parsed) ? 1 : parsed);
    setStartSeqNumber(saved);
    setSeqInput(String(saved));
    setSeqModalOpen(false);
  };

  const openAddModal = () => {
    setEditingId(null);
    const latestSchools = getDojos().filter((d) => d.branch_type === "school");
    setSchoolBranches(latestSchools);
    setSchoolMode("custom");
    setForm({
      id: `pl-${Date.now()}`,
      reg_no: generateNextRegNo(getMembers()),
      profile_photo_url: undefined,
      calling_name: "",
      full_name: "",
      dob: "",
      gender: "Male",
      nationality: "Sri Lankan",
      attends_school: true,
      school_name: "",
      phone: "",
      emergency_name: "",
      emergency_relationship: "Father",
      emergency_phone_1: "",
      emergency_phone_2: "",
      dojo_id: dojos[0]?.id ?? 1,
      current_belt: "10th Kyu - White",
      joined_date: new Date().toISOString().split("T")[0],
      status: "active",
      is_association_member: true,
      external_dojo_name: "",
      is_player: true,
      annual_fee_paid: false,
      annual_fee_year: feeYear,
      dan_certificates: [],
      notes: "",
    });
    setFormOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingId(member.id);
    const latestSchools = getDojos().filter((d) => d.branch_type === "school");
    setSchoolBranches(latestSchools);
    const matchesPartnerSchool = Boolean(
      member.school_name &&
        latestSchools.some(
          (s) =>
            s.name.trim().toLowerCase() ===
            member.school_name!.trim().toLowerCase()
        )
    );
    setSchoolMode(matchesPartnerSchool ? "partner" : "custom");
    const feeRec = getAnnualFeeStatus(member, feeYear);
    setForm({
      id: member.id,
      reg_no: member.reg_no,
      profile_photo_url: member.profile_photo_url,
      calling_name: hasValidCallingName(member.calling_name)
        ? member.calling_name!.trim()
        : "",
      full_name: member.full_name,
      dob: member.dob,
      gender: member.gender,
      nationality: member.nationality || "Sri Lankan",
      attends_school: Boolean(member.attends_school ?? member.school_name),
      school_name: member.school_name || "",
      phone: member.phone,
      emergency_name: member.emergency_name || member.guardian_name || "",
      emergency_relationship: member.emergency_relationship || "Father",
      emergency_phone_1: member.emergency_phone_1 || "",
      emergency_phone_2: member.emergency_phone_2 || "",
      dojo_id: member.dojo_id,
      current_belt: member.current_belt,
      joined_date: member.joined_date,
      status: member.status,
      is_association_member: isAssociationMember(member),
      external_dojo_name: member.external_dojo_name || "",
      is_player: isMemberPlayer(member),
      annual_fee_paid: feeRec.paid,
      annual_fee_year: feeYear,
      dan_certificates: member.dan_certificates
        ? member.dan_certificates.map((c) => ({ ...c }))
        : [],
      notes: member.notes || "",
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedDojo =
      dojos.find((d) => d.id === Number(form.dojo_id)) ?? dojos[0];
    const emergencyNameClean = form.emergency_name.trim();
    const existingMember = editingId
      ? members.find((p) => p.id === editingId)
      : undefined;
    const todayIso = new Date().toISOString().split("T")[0];
    const regClean = form.reg_no.trim().toUpperCase();
    const existingRenewals = existingMember?.membership_renewals ?? {};
    const existingYrRec = existingRenewals[form.annual_fee_year];

    const payload: Member = {
      id: form.id,
      reg_no: regClean,
      profile_photo_url: form.profile_photo_url,
      calling_name: form.calling_name.trim() || undefined,
      full_name: form.full_name.trim(),
      dob: form.dob,
      gender: form.gender,
      nationality: form.nationality.trim() || "Sri Lankan",
      attends_school: form.attends_school,
      school_name: form.attends_school
        ? form.school_name.trim() || undefined
        : undefined,
      phone: form.phone.trim(),
      guardian_name: emergencyNameClean || undefined,
      emergency_name: emergencyNameClean || undefined,
      emergency_relationship: emergencyNameClean
        ? form.emergency_relationship.trim() || undefined
        : undefined,
      emergency_phone_1: form.emergency_phone_1.trim() || undefined,
      emergency_phone_2: form.emergency_phone_2.trim() || undefined,
      dojo_id: selectedDojo?.id ?? 1,
      dojo_name: selectedDojo?.name ?? "Hombo Dojo - Piliyandala",
      sensei_name: selectedDojo?.senseiName ?? "Shihan S C Herath",
      current_belt: form.current_belt,
      joined_date: form.joined_date,
      status: form.status,
      is_association_member: form.is_association_member,
      external_dojo_name: !form.is_association_member
        ? form.external_dojo_name.trim() || undefined
        : undefined,
      is_player: form.is_association_member ? form.is_player : true,
      membership_renewals: form.is_association_member
        ? {
            ...existingRenewals,
            [form.annual_fee_year]: form.annual_fee_paid
              ? {
                  paid: true,
                  paid_date: existingYrRec?.paid_date || todayIso,
                  receipt_no:
                    existingYrRec?.receipt_no ||
                    `MEM-${form.annual_fee_year}-${regClean}`,
                }
              : { paid: false },
          }
        : undefined,
      achievements: existingMember?.achievements,
      dan_certificates: (() => {
        const cleaned = form.dan_certificates
          .map((c) => ({
            ...c,
            certificate_no: c.certificate_no.trim(),
            issued_date: c.issued_date.trim(),
            examiner: c.examiner?.trim() || undefined,
          }))
          .filter((c) => c.certificate_no.length > 0);
        return cleaned.length > 0 ? cleaned : undefined;
      })(),
      notes: form.notes.trim() || undefined,
    };

    const updated = saveMember(payload);
    setMembers(
      isChief
        ? updated
        : currentUser?.dojo_name
        ? updated.filter((m) => m.dojo_name === currentUser.dojo_name)
        : []
    );
    setInstructors(getInstructors());
    if (viewingMember && viewingMember.id === payload.id) {
      setViewingMember(payload);
    }
    setFormOpen(false);
  };

  const handleToggleAnnualFee = (member: Member) => {
    if (!isChief) return;
    const updated = togglePlayerAnnualFee(member.id, feeYear);
    setMembers(
      isChief
        ? updated
        : currentUser?.dojo_name
        ? updated.filter((m) => m.dojo_name === currentUser.dojo_name)
        : []
    );
    if (viewingMember?.id === member.id) {
      const refreshed = updated.find((p) => p.id === member.id);
      if (refreshed) setViewingMember(refreshed);
    }
  };

  const handleDelete = (member: Member) => {
    if (confirm(`Delete member "${member.full_name}" (${member.reg_no})?`)) {
      const updated = deleteMember(member.id);
      setMembers(
        isChief
          ? updated
          : currentUser?.dojo_name
          ? updated.filter((m) => m.dojo_name === currentUser.dojo_name)
          : []
      );
      if (viewingMember?.id === member.id) setViewingMember(null);
    }
  };

  const handleBulkImportConfirm = async (membersToSave: Member[]) => {
    if (!isChief || membersToSave.length === 0) return;
    setImportModalOpen(false);
    setImportNotice(
      `Saving ${membersToSave.length} member${
        membersToSave.length === 1 ? "" : "s"
      } to Supabase database...`
    );
    const { players: updated, synced, error } = await savePlayersBatchWithSync(
      membersToSave
    );
    setMembers(
      isChief
        ? updated
        : currentUser?.dojo_name
        ? updated.filter((m) => m.dojo_name === currentUser.dojo_name)
        : []
    );
    if (synced) {
      setImportNotice(
        `Imported ${membersToSave.length} member${
          membersToSave.length === 1 ? "" : "s"
        } from Excel and saved to Supabase database!`
      );
    } else {
      setImportNotice(
        `Saved ${membersToSave.length} member(s) locally, but Supabase sync reported an error: ${
          error || "Unknown error"
        }`
      );
    }
  };

  const feeYears = getMembershipFeeYears();

  // Role breakdown stats (for Master Members view — Association Members only)
  const totalPlayersRole = associationMembersOnly.filter((m) =>
    isMemberPlayer(m)
  ).length;
  const totalInstructorsRole = associationMembersOnly.filter((m) =>
    Boolean(findLinkedInstructor(m))
  ).length;
  const totalDualRole = associationMembersOnly.filter(
    (m) => isMemberPlayer(m) && Boolean(findLinkedInstructor(m))
  ).length;

  // Players view breakdown (Seishinwakai Member Players vs External / School-Only Non-Member Players)
  const memberPlayersCount = baseList.filter((m) =>
    isAssociationMember(m)
  ).length;
  const externalPlayersCount = baseList.filter(
    (m) => !isAssociationMember(m)
  ).length;

  const filteredMembers = baseList.filter((m) => {
    const q = search.trim().toLowerCase();
    const linkedIns = findLinkedInstructor(m);
    const isAssoc = isAssociationMember(m);
    const matchesSearch =
      !q ||
      m.full_name.toLowerCase().includes(q) ||
      (m.calling_name && m.calling_name.toLowerCase().includes(q)) ||
      (m.nationality && m.nationality.toLowerCase().includes(q)) ||
      (m.external_dojo_name &&
        m.external_dojo_name.toLowerCase().includes(q)) ||
      (m.school_name && m.school_name.toLowerCase().includes(q)) ||
      m.reg_no.toLowerCase().includes(q) ||
      (linkedIns && linkedIns.instructor_code.toLowerCase().includes(q)) ||
      m.phone.toLowerCase().includes(q);
    const matchesDojo = dojoFilter === "all" || String(m.dojo_id) === dojoFilter;
    const matchesBelt = beltFilter === "all" || m.current_belt === beltFilter;
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    const isFeePaid = isAssoc && getAnnualFeeStatus(m, feeYear).paid;
    const matchesFee =
      feeFilter === "all" ||
      (feeFilter === "paid" && isAssoc && isFeePaid) ||
      (feeFilter === "unpaid" && isAssoc && !isFeePaid);

    const isPl = isMemberPlayer(m);
    const isIns = Boolean(linkedIns);
    const matchesRole =
      isPlayersView ||
      roleFilter === "all" ||
      (roleFilter === "players_only" && isPl && !isIns) ||
      (roleFilter === "instructors" && isIns) ||
      (roleFilter === "both" && isPl && isIns);

    const matchesPlayerType =
      !isPlayersView ||
      playerTypeFilter === "all" ||
      (playerTypeFilter === "member" && isAssoc) ||
      (playerTypeFilter === "external" && !isAssoc);

    return (
      matchesSearch &&
      matchesDojo &&
      matchesBelt &&
      matchesStatus &&
      matchesFee &&
      matchesRole &&
      matchesPlayerType
    );
  });

  const feeEligibleList = baseList.filter((m) => isAssociationMember(m));
  const paidFeeCount = feeEligibleList.filter(
    (m) => getAnnualFeeStatus(m, feeYear).paid
  ).length;
  const unpaidFeeCount = feeEligibleList.length - paidFeeCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight">
            {isPlayersView
              ? isChief
                ? "Active Players"
                : "My Branch Players"
              : isChief
              ? "Association Members"
              : "Branch Members"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isPlayersView
              ? isChief
                ? "All active Players — includes both Seishinwakai Association Members and Non-Member school players training at external dojos."
                : currentUser?.dojo_name
                ? `Active Players training under ${currentUser.dojo_name} (View Only).`
                : "No dojo branch assigned to your instructor account yet."
              : isChief
              ? "Official Seishinwakai Association Members — every Member gets a JKS ID and yearly renewal tracking."
              : currentUser?.dojo_name
              ? `Viewing Members registered under ${currentUser.dojo_name} (View Only).`
              : "No dojo branch assigned to your instructor account yet."}
          </p>
        </div>

        {isChief ? (
          <div className="flex flex-wrap items-center gap-2">
            {!isPlayersView && (
              <button
                type="button"
                onClick={() => {
                  setSeqInput(String(startSeqNumber));
                  setSeqModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-zinc-800 px-4 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                title="Configure starting auto-assigned Membership Number"
              >
                <FaCog className="text-zinc-500" />
                <span>
                  Next Auto ID:{" "}
                  <strong className="font-mono text-dojo-green">
                    {nextAutoMembershipNo}
                  </strong>
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-[#047a32] border border-emerald-200 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
              title="Bulk import existing members from Excel or CSV"
            >
              <FaFileExcel className="text-sm" /> Import Excel
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
            >
              <FaPlus /> {isPlayersView ? "Add Player" : "Add New Member"}
            </button>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0">
            <FaEye /> View Only
          </span>
        )}
      </div>

      {/* Bulk Import Confirmation Banner */}
      {importNotice && (
        <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 text-[#047a32] px-4 py-3 rounded-2xl text-xs font-semibold shadow-sm">
          <div className="flex items-center gap-2">
            <FaCheckCircle className="shrink-0 text-dojo-green text-sm" />
            <span>{importNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1 rounded-lg cursor-pointer"
            aria-label="Dismiss import notice"
          >
            <IoMdClose className="text-base" />
          </button>
        </div>
      )}

      {/* Role Summary Tabs (Master Members View) */}
      {!isPlayersView && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
              roleFilter === "all"
                ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                All Members
              </span>
              <FaUsers
                className={`text-xs ${
                  roleFilter === "all" ? "text-dojo-green" : "text-gray-400"
                }`}
              />
            </div>
            <p className="text-xl font-black mt-1">{associationMembersOnly.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter("players_only")}
            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
              roleFilter === "players_only"
                ? "bg-dojo-green text-white border-dojo-green shadow-sm"
                : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                Players (Total)
              </span>
              <FaUserGraduate
                className={`text-xs ${
                  roleFilter === "players_only" ? "text-white" : "text-dojo-green"
                }`}
              />
            </div>
            <p className="text-xl font-black mt-1">
              {totalPlayersRole}{" "}
              <span className="text-[11px] font-semibold opacity-75">
                ({totalPlayersRole - totalDualRole} student)
              </span>
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter("instructors")}
            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
              roleFilter === "instructors"
                ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-sm"
                : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                Instructors
              </span>
              <FaUserTie
                className={`text-xs ${
                  roleFilter === "instructors" ? "text-zinc-950" : "text-amber-600"
                }`}
              />
            </div>
            <p className="text-xl font-black mt-1">{totalInstructorsRole}</p>
          </button>

          <button
            type="button"
            onClick={() => setRoleFilter("both")}
            className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
              roleFilter === "both"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                Instructor + Player
              </span>
              <FaTrophy
                className={`text-xs ${
                  roleFilter === "both" ? "text-white" : "text-blue-600"
                }`}
              />
            </div>
            <p className="text-xl font-black mt-1">{totalDualRole}</p>
          </button>
        </div>
      )}

      {/* Players View Type Filter Tabs (All Players vs Seishinwakai Members vs Non-Member / External Dojo) */}
      {isPlayersView && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setPlayerTypeFilter("all")}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                playerTypeFilter === "all"
                  ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
                  : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 block">
                All Active Players
              </span>
              <p className="text-xl font-black mt-1">{baseList.length}</p>
            </button>

            <button
              type="button"
              onClick={() => setPlayerTypeFilter("member")}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                playerTypeFilter === "member"
                  ? "bg-dojo-green text-white border-dojo-green shadow-sm"
                  : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
                Seishinwakai Members (JKS)
              </span>
              <p className="text-xl font-black mt-1">{memberPlayersCount}</p>
            </button>

            <button
              type="button"
              onClick={() => setPlayerTypeFilter("external")}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                playerTypeFilter === "external"
                  ? "bg-purple-700 text-white border-purple-700 shadow-sm"
                  : "bg-white text-zinc-800 border-gray-100 hover:border-gray-300"
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-75 block">
                Non-Member / External Dojo
              </span>
              <p className="text-xl font-black mt-1">{externalPlayersCount}</p>
            </button>
          </div>

          {isChief && (
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
              <span>
                You can add both <strong>Seishinwakai Members</strong> and{" "}
                <strong>Non-Member school players</strong> (who train at external dojos) directly from here.
              </span>
              <Link
                href="/admin/members"
                className="font-bold text-[#047a32] hover:underline"
              >
                Association Members Registry ({associationMembersOnly.length}) →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search calling name, full name, JKS ID, SWK-INS, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-zinc-900 focus:bg-white"
          />
        </div>

        <select
          value={dojoFilter}
          onChange={(e) => setDojoFilter(e.target.value)}
          className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Dojo Branches</option>
          {dojos.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={beltFilter}
          onChange={(e) => setBeltFilter(e.target.value)}
          className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Belt Ranks</option>
          {BELT_RANKS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>

        <div className="flex gap-2">
          <select
            value={feeYear}
            onChange={(e) => setFeeYear(e.target.value)}
            title="Annual Membership Fee Year"
            className="w-24 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-none focus:border-zinc-900"
          >
            {feeYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          <select
            value={feeFilter}
            onChange={(e) =>
              setFeeFilter(e.target.value as "all" | "paid" | "unpaid")
            }
            className="flex-1 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Fees</option>
            <option value="paid">Fee Paid</option>
            <option value="unpaid">Fee Unpaid</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-gray-500 px-1">
        <span>
          Showing{" "}
          <span className="text-zinc-900">{filteredMembers.length}</span> of{" "}
          {baseList.length} {isPlayersView ? "players" : "members"}
        </span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full text-[11px] font-bold">
            <FaCheckCircle className="text-[10px]" /> {feeYear} Paid:{" "}
            {paidFeeCount}
          </span>
          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full text-[11px] font-bold">
            <FaExclamationCircle className="text-[10px]" /> Unpaid:{" "}
            {unpaidFeeCount}
          </span>
        </div>
      </div>

      {/* Table / Cards */}
      {filteredMembers.length === 0 ? (
        <div className="bg-white text-center py-20 rounded-2xl border border-gray-100 text-gray-400 font-medium">
          No {isPlayersView ? "players" : "members"} match your search or filter
          criteria.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <th className="p-4">Membership No</th>
                    <th className="p-4">Member &amp; Roles</th>
                    <th className="p-4">Dojo &amp; Sensei</th>
                    <th className="p-4">Current Belt</th>
                    <th className="p-4">Annual Fee ({feeYear})</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredMembers.map((member) => {
                    const isAssoc = isAssociationMember(member);
                    const annualFee = getAnnualFeeStatus(member, feeYear);
                    const linkedIns = findLinkedInstructor(member);
                    const isPl = isMemberPlayer(member);

                    return (
                      <tr
                        key={member.id}
                        onClick={() => setViewingMember(member)}
                        className="hover:bg-gray-50/80 transition-colors cursor-pointer"
                      >
                        <td className="p-4">
                          <span
                            className={`font-mono text-xs font-black block ${
                              isAssoc ? "text-zinc-800" : "text-purple-700"
                            }`}
                          >
                            {member.reg_no}
                          </span>
                          {!isAssoc && (
                            <span className="text-[9px] font-bold uppercase text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded inline-block mt-1">
                              Non-Member
                            </span>
                          )}
                          {linkedIns && (
                            <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded inline-block mt-1">
                              {linkedIns.instructor_code}
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="h-10 w-10 rounded-xl overflow-hidden bg-zinc-900 text-white text-xs font-bold flex items-center justify-center shrink-0 border border-gray-200">
                              {member.profile_photo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={member.profile_photo_url}
                                  alt={getMemberDisplayName(member)}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                getMemberInitials(member)
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-zinc-900 flex items-center gap-1.5 flex-wrap">
                                <span>{getMemberDisplayName(member)}</span>
                                {!isAssoc ? (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                    External / School Player
                                  </span>
                                ) : (
                                  isPl && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#047a32] border border-emerald-200">
                                      Player
                                    </span>
                                  )
                                )}
                                {linkedIns && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                    Instructor
                                  </span>
                                )}
                                {(member.achievements?.length ?? 0) > 0 && (
                                  <span
                                    title={`${member.achievements?.length} championship achievement(s)`}
                                    className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100/80 text-amber-900 border border-amber-300"
                                  >
                                    <FaTrophy className="text-[9px] text-amber-600" />
                                    {member.achievements?.length}
                                  </span>
                                )}
                              </div>
                              {hasValidCallingName(member.calling_name) &&
                                member.calling_name!.trim() !==
                                  member.full_name.trim() && (
                                  <div className="text-[11px] text-gray-500 font-medium mt-0.5">
                                    Cert: {member.full_name}
                                  </div>
                                )}
                              <div className="text-xs text-gray-500 mt-0.5">
                                {member.phone}
                                {calculateAgeFromDob(member.dob) !== null
                                  ? ` • ${calculateAgeFromDob(member.dob)} yrs`
                                  : ""}{" "}
                                • {member.gender}
                              </div>
                              {member.attends_school && member.school_name && (
                                <div className="text-[11px] text-blue-700 mt-0.5 truncate max-w-[220px]">
                                  {member.school_name}
                                </div>
                              )}
                              {!isAssoc && member.external_dojo_name && (
                                <div className="text-[10px] text-purple-700 mt-0.5 truncate max-w-[220px]">
                                  External Dojo: {member.external_dojo_name}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-zinc-800 text-xs">
                            {member.dojo_name}
                          </div>
                          <div className="text-[11px] text-gray-400 mt-0.5">
                            {member.sensei_name}
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-full inline-block ${getBeltBadgeStyle(
                              member.current_belt
                            )}`}
                          >
                            {member.current_belt}
                          </span>
                        </td>
                        <td
                          className="p-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!isAssoc ? (
                            <span className="inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">
                              N/A (Non-Member)
                            </span>
                          ) : isChief ? (
                            <button
                              type="button"
                              onClick={() => handleToggleAnnualFee(member)}
                              title={
                                annualFee.paid
                                  ? `Paid on ${annualFee.paid_date || feeYear} — click to mark unpaid`
                                  : `Click to mark ${feeYear} annual membership fee as paid`
                              }
                              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                                annualFee.paid
                                  ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                              }`}
                            >
                              {annualFee.paid ? (
                                <>
                                  <FaCheckCircle className="text-[10px]" /> Paid
                                </>
                              ) : (
                                <>
                                  <FaExclamationCircle className="text-[10px]" />{" "}
                                  Unpaid
                                </>
                              )}
                            </button>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                annualFee.paid
                                  ? "bg-green-50 text-green-700 border-green-200"
                                  : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}
                            >
                              {annualFee.paid ? "Paid" : "Unpaid"}
                            </span>
                          )}
                          {isAssoc && annualFee.paid && annualFee.paid_date && (
                            <div className="text-[10px] text-gray-400 mt-0.5">
                              {annualFee.paid_date}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                              member.status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {member.status}
                          </span>
                        </td>
                        <td
                          className="p-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setViewingMember(member)}
                              title="View Profile & History"
                              className="p-2 bg-gray-100 text-gray-600 hover:bg-zinc-900 hover:text-white rounded-lg transition-colors cursor-pointer"
                            >
                              <FaEye className="text-xs" />
                            </button>
                            {isChief && (
                              <>
                                <button
                                  onClick={() => openEditModal(member)}
                                  title="Edit Member"
                                  className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                >
                                  <FaEdit className="text-xs" />
                                </button>
                                <button
                                  onClick={() => handleDelete(member)}
                                  title="Delete Member"
                                  className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                >
                                  <FaTrash className="text-xs" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredMembers.map((member) => {
              const isAssoc = isAssociationMember(member);
              const annualFee = getAnnualFeeStatus(member, feeYear);
              const linkedIns = findLinkedInstructor(member);
              const isPl = isMemberPlayer(member);

              return (
                <div
                  key={member.id}
                  onClick={() => setViewingMember(member)}
                  className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm space-y-3 cursor-pointer"
                >
                  <div className="flex justify-between items-start gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-xl overflow-hidden bg-zinc-900 text-white text-xs font-bold flex items-center justify-center shrink-0 border border-gray-200 mt-0.5">
                        {member.profile_photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.profile_photo_url}
                            alt={getMemberDisplayName(member)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getMemberInitials(member)
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-mono text-[10px] font-black ${
                              isAssoc ? "text-gray-500" : "text-purple-700"
                            }`}
                          >
                            {member.reg_no}
                          </span>
                          {!isAssoc ? (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                              Non-Member Player
                            </span>
                          ) : (
                            isPl && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-[#047a32] border border-emerald-200">
                                Player
                              </span>
                            )
                          )}
                          {linkedIns && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              Instructor • {linkedIns.instructor_code}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-zinc-900 text-base mt-1 flex items-center gap-1.5">
                          <span className="truncate">
                            {getMemberDisplayName(member)}
                          </span>
                          {(member.achievements?.length ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 shrink-0">
                              <FaTrophy className="text-[8px]" />
                              {member.achievements?.length}
                            </span>
                          )}
                        </h3>
                        {hasValidCallingName(member.calling_name) &&
                          member.calling_name!.trim() !==
                            member.full_name.trim() && (
                            <p className="text-[11px] text-gray-500">
                              Cert: {member.full_name}
                            </p>
                          )}
                        <p className="text-xs text-gray-500 mt-0.5">
                          {member.dojo_name}
                        </p>
                        {!isAssoc && member.external_dojo_name && (
                          <p className="text-[10px] text-purple-700 mt-0.5">
                            External Dojo: {member.external_dojo_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-1 rounded-full shrink-0 ${
                        member.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {member.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${getBeltBadgeStyle(
                          member.current_belt
                        )}`}
                      >
                        {member.current_belt}
                      </span>
                      {!isAssoc ? (
                        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">
                          Fee N/A
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!isChief}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isChief) handleToggleAnnualFee(member);
                          }}
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                            annualFee.paid
                              ? "bg-green-50 text-green-700 border-green-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {annualFee.paid ? (
                            <FaCheckCircle className="text-[9px]" />
                          ) : (
                            <FaExclamationCircle className="text-[9px]" />
                          )}
                          {feeYear} {annualFee.paid ? "Paid" : "Unpaid"}
                        </button>
                      )}
                    </div>
                    {isChief && (
                      <div
                        className="flex gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openEditModal(member)}
                          className="p-2 bg-blue-50 text-blue-600 rounded-lg"
                        >
                          <FaEdit className="text-xs" />
                        </button>
                        <button
                          onClick={() => handleDelete(member)}
                          className="p-2 bg-red-50 text-red-600 rounded-lg"
                        >
                          <FaTrash className="text-xs" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ========================================== */}
      {/* ADD / EDIT MEMBER MODAL                    */}
      {/* ========================================== */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black uppercase italic">
                  {editingId ? "Edit" : "Register New"}{" "}
                  <span className="text-dojo-green">
                    {form.is_association_member ? "Member" : "Non-Member Player"}
                  </span>
                </h2>
                <p className="text-[11px] text-gray-400">
                  {form.is_association_member
                    ? `Association Membership No: ${form.reg_no}`
                    : `External / School Player ID: ${form.reg_no}`}
                </p>
              </div>
              <button
                onClick={() => setFormOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-sm"
            >
              {/* Registration Type Toggle: Association Member vs Non-Member (External Dojo / School Only) */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
                <span className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                  Registration Type
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const allCurrent = getMembers();
                      const nextCode = form.reg_no.startsWith("JKS")
                        ? form.reg_no
                        : generateNextRegNo(allCurrent);
                      setForm({
                        ...form,
                        is_association_member: true,
                        reg_no: nextCode,
                      });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      form.is_association_member
                        ? "bg-dojo-green text-white border-dojo-green shadow-xs"
                        : "bg-white text-zinc-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <span className="block text-xs font-bold">
                      Seishinwakai Member (JKS)
                    </span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        form.is_association_member
                          ? "text-emerald-100"
                          : "text-gray-400"
                      }`}
                    >
                      Official Association Member + Annual Fee
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const allCurrent = getMembers();
                      const nextExt = form.reg_no.startsWith("EXT-")
                        ? form.reg_no
                        : generateNextExternalPlayerCode(allCurrent);
                      setForm({
                        ...form,
                        is_association_member: false,
                        is_player: true,
                        reg_no: nextExt,
                      });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      !form.is_association_member
                        ? "bg-purple-700 text-white border-purple-700 shadow-xs"
                        : "bg-white text-zinc-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <span className="block text-xs font-bold">
                      Non-Member Player (External / School)
                    </span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        !form.is_association_member
                          ? "text-purple-100"
                          : "text-gray-400"
                      }`}
                    >
                      School team player training at another dojo
                    </span>
                  </button>
                </div>

                {!form.is_association_member && (
                  <div className="pt-1">
                    <label className="block text-[10px] font-bold text-purple-800 uppercase mb-1">
                      External Dojo / Club Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. JKA Panadura / School Squad Only"
                      value={form.external_dojo_name}
                      onChange={(e) =>
                        setForm({ ...form, external_dojo_name: e.target.value })
                      }
                      className="w-full p-2 bg-white border border-purple-200 rounded-lg text-xs font-medium outline-none focus:border-purple-700"
                    />
                  </div>
                )}
              </div>

              {/* Profile Photo (Live Camera Capture or Upload) */}
              <ProfilePhotoPicker
                value={form.profile_photo_url}
                memberKey={form.reg_no || form.id}
                memberName={form.calling_name || form.full_name}
                onChange={(url) => setForm({ ...form, profile_photo_url: url })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase">
                      Full Name (As on Certificate) *
                    </label>
                    <span className="text-[10px] font-semibold text-gray-400">
                      Printed on official grading certificates
                    </span>
                  </div>
                  <input
                    required
                    type="text"
                    placeholder="e.g. M Pavindu Pravishka Livera"
                    value={form.full_name}
                    onChange={(e) =>
                      setForm({ ...form, full_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                </div>

                <div className="sm:col-span-2 bg-emerald-50/50 border border-emerald-200/70 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="block text-[11px] font-bold text-zinc-700 uppercase">
                      Calling Name{" "}
                      <span className="font-normal normal-case text-gray-500">
                        (Select from Certificate Name or type manually)
                      </span>
                    </label>
                    {form.calling_name && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, calling_name: "" })}
                        className="text-[10px] font-bold text-gray-500 hover:text-red-600 underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {(() => {
                    const nameOptions = extractCallingNameOptions(
                      form.full_name
                    );
                    if (nameOptions.length === 0) {
                      return (
                        <p className="text-[11px] text-gray-500">
                          Type the Full Name (Certificate) above to pick a
                          Calling Name from it, or type any name manually below.
                        </p>
                      );
                    }
                    return (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#047a32] mr-1">
                          Quick Pick:
                        </span>
                        {nameOptions.map((opt) => {
                          const isSelected =
                            form.calling_name.trim().toLowerCase() ===
                            opt.toLowerCase();
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  calling_name: isSelected ? "" : opt,
                                })
                              }
                              className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                                isSelected
                                  ? "bg-dojo-green text-white border-dojo-green shadow-sm"
                                  : "bg-white text-zinc-800 border-gray-200 hover:border-dojo-green hover:text-[#047a32]"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <input
                    type="text"
                    placeholder="Or type Calling Name manually (leave blank to display full name)"
                    value={form.calling_name}
                    onChange={(e) =>
                      setForm({ ...form, calling_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-semibold outline-none focus:border-dojo-green"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase">
                      {form.is_association_member
                        ? "Membership Number *"
                        : "Player Reference ID *"}
                    </label>
                    {!editingId && (
                      <span className="text-[10px] font-bold text-dojo-green">
                        Auto-assigned (editable)
                      </span>
                    )}
                  </div>
                  <input
                    required
                    type="text"
                    placeholder={
                      form.is_association_member ? "e.g. JKS0001" : "e.g. EXT-001"
                    }
                    value={form.reg_no}
                    onChange={(e) =>
                      setForm({ ...form, reg_no: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold uppercase outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-gray-500 uppercase">
                      Date of Birth *
                    </label>
                    {liveFormAge !== null && (
                      <span className="text-[10px] font-bold bg-[#e3f7ea] text-[#047a32] px-2 py-0.5 rounded-full">
                        Auto Age: {liveFormAge} yrs
                      </span>
                    )}
                  </div>
                  <input
                    required
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Gender
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gender: e.target.value as "Male" | "Female",
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Nationality *
                  </label>
                  <input
                    required
                    type="text"
                    list="nationality-options"
                    placeholder="e.g. Sri Lankan"
                    value={form.nationality}
                    onChange={(e) =>
                      setForm({ ...form, nationality: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                  <datalist id="nationality-options">
                    {COMMON_NATIONALITIES.map((nat) => (
                      <option key={nat} value={nat} />
                    ))}
                  </datalist>
                </div>

                {/* Member Roles Section (Only for Seishinwakai Association Members) */}
                {form.is_association_member && (
                  <div className="sm:col-span-2 bg-zinc-50 border border-gray-200 rounded-xl p-3.5 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider">
                      Association Member Roles
                    </p>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.is_player}
                        onChange={(e) =>
                          setForm({ ...form, is_player: e.target.checked })
                        }
                        className="h-4 w-4 accent-dojo-green mt-0.5"
                      />
                      <div>
                        <span className="block text-xs font-bold text-zinc-900">
                          Active Player (Training / Competitions)
                        </span>
                        <span className="block text-[11px] text-gray-500">
                          Included in the Players roster &amp; achievements. Instructors who also train or compete should keep this checked. (2nd Dan+ Members can be promoted to Instructor from the Instructors tab.)
                        </span>
                      </div>
                    </label>
                  </div>
                )}

                {/* School Attending Section */}
                <div className="sm:col-span-2 bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 space-y-2.5">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.attends_school}
                      onChange={(e) =>
                        setForm({ ...form, attends_school: e.target.checked })
                      }
                      className="h-4 w-4 accent-dojo-green"
                    />
                    <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                      <FaGraduationCap className="text-blue-600" /> Currently
                      Attending School
                    </span>
                  </label>

                  {form.attends_school && (
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                          Select School (Our Schools or Type Other)
                        </label>
                        <select
                          value={
                            schoolMode === "partner"
                              ? form.school_name
                              : "__custom__"
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "__custom__") {
                              setSchoolMode("custom");
                              const wasPartner = schoolBranches.some(
                                (s) => s.name === form.school_name
                              );
                              setForm({
                                ...form,
                                school_name: wasPartner ? "" : form.school_name,
                              });
                            } else {
                              setSchoolMode("partner");
                              setForm({ ...form, school_name: val });
                            }
                          }}
                          className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                        >
                          <option value="__custom__">
                            Other School (Type school name manually)
                          </option>
                          {schoolBranches.length > 0 && (
                            <optgroup label="Seishinwakai School Branches">
                              {schoolBranches.map((s) => (
                                <option key={s.id} value={s.name}>
                                  {s.name} ({s.senseiName})
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>

                      {schoolMode === "partner" ? (
                        <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-800">
                          <span className="font-semibold">
                            Seishinwakai School Branch:{" "}
                            <strong>{form.school_name}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSchoolMode("custom");
                              setForm({ ...form, school_name: "" });
                            }}
                            className="text-[10px] font-bold underline hover:text-emerald-950 cursor-pointer shrink-0"
                          >
                            Type other
                          </button>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                            Type School Name
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Royal College, Colombo"
                            value={form.school_name}
                            onChange={(e) =>
                              setForm({ ...form, school_name: e.target.value })
                            }
                            className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                          />
                          {schoolBranches.length === 0 && (
                            <p className="text-[10px] text-blue-700 mt-1">
                              Tip: Schools added under Dojos (Branch Type:
                              School) appear automatically in the dropdown
                              above.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Contact Number *
                  </label>
                  <input
                    required
                    type="tel"
                    placeholder="0771234567"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Dojo Branch *
                  </label>
                  <select
                    value={form.dojo_id}
                    onChange={(e) =>
                      setForm({ ...form, dojo_id: Number(e.target.value) })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {dojos.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.senseiName})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Parent / Emergency Details Section */}
                <div className="sm:col-span-2 bg-amber-50/60 border border-amber-200/80 rounded-xl p-3.5 space-y-3">
                  <p className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                    <FaShieldAlt className="text-amber-600" /> Parent /
                    Emergency Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        placeholder="Parent or Emergency Contact Name"
                        value={form.emergency_name}
                        onChange={(e) =>
                          setForm({ ...form, emergency_name: e.target.value })
                        }
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg font-medium text-xs outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Relationship
                      </label>
                      <select
                        value={form.emergency_relationship}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            emergency_relationship: e.target.value,
                          })
                        }
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg font-semibold text-xs outline-none focus:border-zinc-900"
                      >
                        {EMERGENCY_RELATIONSHIPS.map((rel) => (
                          <option key={rel} value={rel}>
                            {rel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Contact Number 1
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. 0771234567"
                        value={form.emergency_phone_1}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            emergency_phone_1: e.target.value,
                          })
                        }
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-medium outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Contact Number 2 (Optional)
                      </label>
                      <input
                        type="tel"
                        placeholder="e.g. 0712345678"
                        value={form.emergency_phone_2}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            emergency_phone_2: e.target.value,
                          })
                        }
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-medium outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Current Kyu / Belt Rank *
                  </label>
                  <select
                    value={form.current_belt}
                    onChange={(e) => {
                      const nextBelt = e.target.value as BeltRank;
                      setForm((prev) => {
                        let nextCerts = prev.dan_certificates;
                        if (
                          isBlackBelt(nextBelt) &&
                          !nextCerts.some((c) => c.dan_rank === nextBelt)
                        ) {
                          nextCerts = [
                            ...nextCerts,
                            {
                              certificate_no: "",
                              dan_rank: nextBelt,
                              issued_date: new Date().toISOString().split("T")[0],
                              examiner:
                                "Shihan Samuel Chaminda Herath (5th Dan)",
                            },
                          ];
                        }
                        return {
                          ...prev,
                          current_belt: nextBelt,
                          dan_certificates: nextCerts,
                        };
                      });
                    }}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {BELT_RANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Black Belt (Dan) Certificate Registration Numbers */}
                {(isBlackBelt(form.current_belt) ||
                  form.dan_certificates.length > 0) && (
                  <div className="sm:col-span-2 bg-zinc-950 text-white border border-zinc-800 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                          <FaAward /> Black Belt (Dan) Certificate Registration
                        </p>
                        <p className="text-[10px] text-zinc-400 mt-0.5">
                          Official Black Belt certificate registration numbers can be verified publicly via Certificate Verify.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            dan_certificates: [
                              ...prev.dan_certificates,
                              {
                                certificate_no: "",
                                dan_rank: isBlackBelt(prev.current_belt)
                                  ? prev.current_belt
                                  : "1st Dan - Black",
                                issued_date: new Date()
                                  .toISOString()
                                  .split("T")[0],
                                examiner:
                                  "Shihan Samuel Chaminda Herath (5th Dan)",
                              },
                            ],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-lg cursor-pointer"
                      >
                        <FaPlus className="text-[9px]" /> Add Dan Certificate
                      </button>
                    </div>

                    {form.dan_certificates.length === 0 ? (
                      <p className="text-[11px] text-zinc-400 italic">
                        No Black Belt certificate number added yet. Click &ldquo;Add Dan Certificate&rdquo; above.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {form.dan_certificates.map((cert, idx) => (
                          <div
                            key={idx}
                            className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                          >
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                                Certificate Reg. No *
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. JKS-DAN-0001"
                                value={cert.certificate_no}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    dan_certificates: prev.dan_certificates.map(
                                      (item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              certificate_no: e.target.value,
                                            }
                                          : item
                                    ),
                                  }))
                                }
                                className="w-full p-2 bg-zinc-950 border border-zinc-700 rounded-lg font-mono text-xs font-bold text-amber-300 placeholder:text-zinc-600 outline-none focus:border-amber-400"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                                Dan Rank
                              </label>
                              <select
                                value={cert.dan_rank}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    dan_certificates: prev.dan_certificates.map(
                                      (item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              dan_rank: e.target
                                                .value as BeltRank,
                                            }
                                          : item
                                    ),
                                  }))
                                }
                                className="w-full p-2 bg-zinc-950 border border-zinc-700 rounded-lg text-xs font-semibold text-white outline-none focus:border-amber-400"
                              >
                                {DAN_BELT_RANKS.map((dan) => (
                                  <option key={dan} value={dan}>
                                    {dan}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                                Issue Date
                              </label>
                              <input
                                type="date"
                                value={cert.issued_date}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    dan_certificates: prev.dan_certificates.map(
                                      (item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              issued_date: e.target.value,
                                            }
                                          : item
                                    ),
                                  }))
                                }
                                className="w-full p-2 bg-zinc-950 border border-zinc-700 rounded-lg text-xs text-white outline-none focus:border-amber-400"
                              />
                            </div>
                            <div className="sm:col-span-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    dan_certificates:
                                      prev.dan_certificates.filter(
                                        (_, i) => i !== idx
                                      ),
                                  }))
                                }
                                className="w-full sm:w-auto px-2.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 text-[10px] font-bold cursor-pointer"
                                title="Remove Dan Certificate"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="sm:col-span-12">
                              <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                                Issuing Examiner / Panel (Optional)
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Shihan Samuel Chaminda Herath (5th Dan)"
                                value={cert.examiner || ""}
                                onChange={(e) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    dan_certificates: prev.dan_certificates.map(
                                      (item, i) =>
                                        i === idx
                                          ? { ...item, examiner: e.target.value }
                                          : item
                                    ),
                                  }))
                                }
                                className="w-full p-2 bg-zinc-950 border border-zinc-700 rounded-lg text-xs text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-amber-400"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Joined Date
                  </label>
                  <input
                    type="date"
                    value={form.joined_date}
                    onChange={(e) =>
                      setForm({ ...form, joined_date: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Membership Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PlayerStatus,
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                {form.is_association_member ? (
                  <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl p-3 flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={form.annual_fee_paid}
                        onChange={(e) =>
                          setForm({ ...form, annual_fee_paid: e.target.checked })
                        }
                        className="h-4 w-4 accent-dojo-green"
                      />
                      <div>
                        <span className="block text-xs font-bold text-zinc-900">
                          {form.annual_fee_year} Annual Fee Paid
                        </span>
                        <span className="block text-[10px] text-gray-500">
                          Annual membership fees begin from 2027 (no fee for 2026)
                        </span>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="bg-purple-50/60 border border-purple-200/80 rounded-xl p-3 flex items-center text-xs text-purple-900">
                    <span>
                      <strong>No Association Fee:</strong> Non-Member external / school players do not pay Seishinwakai annual membership fees.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Instructor Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional remarks about Kata/Kumite strengths, medical notes, etc."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 cursor-pointer"
                >
                  {editingId
                    ? "Save Changes"
                    : form.is_association_member
                    ? "Register Member"
                    : "Add Non-Member Player"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* MEMBERSHIP NUMBER START SEQUENCE MODAL     */}
      {/* ========================================== */}
      {seqModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center">
              <h2 className="text-base font-black uppercase italic">
                Auto Membership <span className="text-dojo-green">Sequence</span>
              </h2>
              <button
                type="button"
                onClick={() => setSeqModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-lg" />
              </button>
            </div>
            <form
              onSubmit={handleSaveStartSeq}
              className="p-5 space-y-4 text-sm"
            >
              <p className="text-xs text-gray-600 leading-relaxed">
                If you already have an initial set of issued Membership Numbers
                (for example{" "}
                <strong className="font-mono text-zinc-900">
                  JKS0001 – JKS0050
                </strong>
                ), set the starting number below so newly added members
                auto-assign from{" "}
                <strong className="font-mono text-dojo-green">JKS0051</strong>{" "}
                onward.
              </p>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Start Auto-Assigning From Number *
                </label>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-2.5 bg-gray-100 border border-gray-200 rounded-xl font-mono font-bold text-zinc-700">
                    JKS
                  </span>
                  <input
                    required
                    min={1}
                    type="number"
                    value={seqInput}
                    onChange={(e) => setSeqInput(e.target.value)}
                    placeholder="e.g. 51"
                    className="flex-1 p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold outline-none focus:border-zinc-900"
                  />
                </div>
                <p className="text-[11px] text-gray-500 mt-1.5">
                  Preview:{" "}
                  <strong className="font-mono text-dojo-green">
                    JKS
                    {String(
                      Math.max(1, parseInt(seqInput, 10) || 1)
                    ).padStart(4, "0")}
                  </strong>{" "}
                  (auto-assign always picks the higher of this number or the
                  highest existing member number + 1)
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSeqModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black uppercase text-white bg-dojo-green hover:bg-green-700 cursor-pointer"
                >
                  Save Sequence
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* BULK EXCEL IMPORT MODAL                    */}
      {/* ========================================== */}
      {importModalOpen && isChief && (
        <ImportMembersModal
          existingMembers={getMembers()}
          feeYear={feeYear}
          onClose={() => setImportModalOpen(false)}
          onImportConfirm={handleBulkImportConfirm}
        />
      )}

      {/* ========================================== */}
      {/* MEMBER PROFILE & GRADING HISTORY MODAL     */}
      {/* ========================================== */}
      {viewingMember && (
        <PlayerProfileModal
          player={viewingMember}
          results={results}
          events={events}
          linkedInstructor={findLinkedInstructor(viewingMember)}
          onClose={() => setViewingMember(null)}
          canManageAchievements={isChief}
          onPlayerUpdated={(updatedMember, allMembers) => {
            setMembers(
              isChief
                ? allMembers
                : currentUser?.dojo_name
                ? allMembers.filter(
                    (m) => m.dojo_name === currentUser.dojo_name
                  )
                : []
            );
            setViewingMember(updatedMember);
          }}
          onEdit={
            isChief
              ? (target) => {
                  setViewingMember(null);
                  openEditModal(target);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
