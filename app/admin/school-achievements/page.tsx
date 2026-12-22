"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaDatabase,
  FaEdit,
  FaEye,
  FaGraduationCap,
  FaLock,
  FaMapMarkerAlt,
  FaMedal,
  FaPlus,
  FaSearch,
  FaTrash,
  FaTrophy,
  FaUndo,
  FaUserGraduate,
  FaUserTie,
  FaWeight,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getDojos,
  getMembers,
  getSchoolAchievements,
  isChiefInstructor,
  restoreSchoolAchievement,
  saveSchoolAchievement,
  softDeleteSchoolAchievement,
} from "@/lib/adminStore";
import {
  ACHIEVEMENT_PLACEMENTS,
  AchievementPlacement,
  DojoBranch,
  KUMITE_WEIGHT_CLASSES,
  Member,
  SCHOOL_CHAMPIONSHIP_LEVELS,
  SCHOOL_OVERALL_RESULTS,
  SCHOOL_PLAYER_EVENT_TYPES,
  SchoolAchievement,
  SchoolChampionshipLevel,
  SchoolPlayerAchievement,
  SchoolPlayerEventType,
  isAssociationMember,
} from "@/lib/types";

function normalizeCoachName(name: string): string {
  return (name || "")
    .trim()
    .toLowerCase()
    .replace(/^(shihan|sensei)\s+/i, "")
    .replace(/\s+/g, " ");
}

function isCoachAssignedToSchool(
  school: DojoBranch | undefined,
  coachNameOnRecord: string,
  user: DemoAdminUser | null
): boolean {
  if (!user) return false;
  const userNorm = normalizeCoachName(user.name);
  if (school) {
    if (normalizeCoachName(school.senseiName) === userNorm) return true;
    if (
      user.dojo_name &&
      school.name.trim().toLowerCase() === user.dojo_name.trim().toLowerCase()
    ) {
      return true;
    }
  }
  if (coachNameOnRecord && normalizeCoachName(coachNameOnRecord) === userNorm) {
    return true;
  }
  return false;
}

function getLevelBadgeClass(level: SchoolChampionshipLevel): string {
  switch (level) {
    case "National":
    case "All-Island":
      return "bg-red-50 text-dojo-red border-red-200";
    case "Provincial":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "District":
    case "Zonal":
      return "bg-emerald-50 text-[#047a32] border-emerald-200";
    default:
      return "bg-purple-50 text-purple-700 border-purple-200";
  }
}

function getPlacementBadgeClass(placement: AchievementPlacement): string {
  if (placement.startsWith("Gold")) {
    return "bg-amber-100 text-amber-900 border-amber-300";
  }
  if (placement.startsWith("Silver")) {
    return "bg-slate-100 text-slate-700 border-slate-300";
  }
  if (placement.startsWith("Bronze")) {
    return "bg-orange-100 text-orange-800 border-orange-300";
  }
  return "bg-gray-100 text-gray-700 border-gray-200";
}

interface SchoolAchievementForm {
  id: string;
  school_id: number;
  championship_level: SchoolChampionshipLevel;
  championship_name: string;
  date: string;
  venue: string;
  overall_result: string;
  gold_count: number;
  silver_count: number;
  bronze_count: number;
  player_achievements: SchoolPlayerAchievement[];
  notes: string;
}

export default function AdminSchoolAchievementsPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [schools, setSchools] = useState<DojoBranch[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [allRecords, setAllRecords] = useState<SchoolAchievement[]>([]);
  const [viewTab, setViewTab] = useState<"active" | "deleted">("active");
  const [search, setSearch] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SchoolAchievement | null>(
    null
  );

  // Draft sub-form for adding a school player's achievement inside the modal
  const [draftMemberSelect, setDraftMemberSelect] = useState<string>("__manual__");
  const [draftPlayerName, setDraftPlayerName] = useState("");
  const [draftEventType, setDraftEventType] =
    useState<SchoolPlayerEventType>("Kata");
  const [draftWeightClass, setDraftWeightClass] = useState("");
  const [draftAgeCategory, setDraftAgeCategory] = useState("");
  const [draftPlacement, setDraftPlacement] =
    useState<AchievementPlacement>("Gold (1st Place)");

  const [form, setForm] = useState<SchoolAchievementForm>({
    id: "",
    school_id: 0,
    championship_level: "Provincial",
    championship_name: "",
    date: new Date().toISOString().split("T")[0],
    venue: "",
    overall_result: "Overall Champions",
    gold_count: 0,
    silver_count: 0,
    bronze_count: 0,
    player_achievements: [],
    notes: "",
  });

  const isChief = isChiefInstructor(currentUser);

  useEffect(() => {
    const user = getDemoAdminUser();
    setCurrentUser(user);
    const schoolList = getDojos().filter((d) => d.branch_type === "school");
    setSchools(schoolList);
    setMembers(getMembers());
    setAllRecords(getSchoolAchievements(true));
  }, []);

  // Schools that the current logged-in user is allowed to Add/Edit/Soft-Delete for
  const editableSchools = useMemo(() => {
    if (isChief) return schools;
    return schools.filter((s) =>
      isCoachAssignedToSchool(s, s.senseiName, currentUser)
    );
  }, [isChief, schools, currentUser]);

  const canModifyRecord = (record: SchoolAchievement): boolean => {
    if (isChief) return true;
    const matchedSchool = schools.find(
      (s) =>
        s.id === record.school_id ||
        s.name.toLowerCase() === record.school_name.toLowerCase()
    );
    return isCoachAssignedToSchool(
      matchedSchool,
      record.assigned_coach,
      currentUser
    );
  };

  const activeRecords = useMemo(
    () => allRecords.filter((r) => !r.is_deleted),
    [allRecords]
  );
  const deletedRecords = useMemo(
    () => allRecords.filter((r) => Boolean(r.is_deleted)),
    [allRecords]
  );

  const displayedBase =
    isChief && viewTab === "deleted" ? deletedRecords : activeRecords;

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return displayedBase.filter((rec) => {
      const matchesSearch =
        !q ||
        rec.school_name.toLowerCase().includes(q) ||
        rec.championship_name.toLowerCase().includes(q) ||
        rec.assigned_coach.toLowerCase().includes(q) ||
        rec.overall_result.toLowerCase().includes(q) ||
        (rec.venue && rec.venue.toLowerCase().includes(q)) ||
        (rec.player_achievements ?? []).some(
          (pa) =>
            pa.player_name.toLowerCase().includes(q) ||
            (pa.member_reg_no && pa.member_reg_no.toLowerCase().includes(q))
        );
      const matchesSchool =
        schoolFilter === "all" || String(rec.school_id) === schoolFilter;
      const matchesLevel =
        levelFilter === "all" || rec.championship_level === levelFilter;
      return matchesSearch && matchesSchool && matchesLevel;
    });
  }, [displayedBase, search, schoolFilter, levelFilter]);

  const totalGold = activeRecords.reduce((sum, r) => sum + (r.gold_count || 0), 0);
  const totalSilver = activeRecords.reduce(
    (sum, r) => sum + (r.silver_count || 0),
    0
  );
  const totalBronze = activeRecords.reduce(
    (sum, r) => sum + (r.bronze_count || 0),
    0
  );

  const showNotice = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => {
      setToastNotice((prev) => (prev === msg ? null : prev));
    }, 5500);
  };

  const resetDraftPlayer = () => {
    setDraftMemberSelect("__manual__");
    setDraftPlayerName("");
    setDraftEventType("Kata");
    setDraftWeightClass("");
    setDraftAgeCategory("");
    setDraftPlacement("Gold (1st Place)");
  };

  const selectedFormSchool = useMemo(
    () => schools.find((s) => s.id === Number(form.school_id)) ?? null,
    [schools, form.school_id]
  );

  // Registered members attending the selected school (shown first in dropdown)
  const membersAtSelectedSchool = useMemo(() => {
    if (!selectedFormSchool) return [];
    const targetName = selectedFormSchool.name.trim().toLowerCase();
    return members.filter(
      (m) =>
        m.school_name && m.school_name.trim().toLowerCase() === targetName
    );
  }, [members, selectedFormSchool]);

  const otherMembers = useMemo(() => {
    const schoolMemberIds = new Set(membersAtSelectedSchool.map((m) => m.id));
    return members.filter((m) => !schoolMemberIds.has(m.id));
  }, [members, membersAtSelectedSchool]);

  const handleAddPlayerAchievement = () => {
    const chosenMember =
      draftMemberSelect !== "__manual__"
        ? members.find((m) => m.id === draftMemberSelect)
        : undefined;
    const finalName = chosenMember
      ? chosenMember.full_name
      : draftPlayerName.trim();
    if (!finalName) return;

    const isKumiteEvent =
      draftEventType === "Kumite" || draftEventType === "Team Kumite";

    const newEntry: SchoolPlayerAchievement = {
      id: `spa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      member_id: chosenMember?.id,
      member_reg_no: chosenMember?.reg_no,
      player_name: finalName,
      event_type: draftEventType,
      weight_class: isKumiteEvent ? draftWeightClass.trim() || undefined : undefined,
      age_category: draftAgeCategory.trim() || undefined,
      placement: draftPlacement,
    };

    setForm((prev) => ({
      ...prev,
      player_achievements: [...prev.player_achievements, newEntry],
    }));
    resetDraftPlayer();
  };

  const handleRemovePlayerAchievement = (entryId: string) => {
    setForm((prev) => ({
      ...prev,
      player_achievements: prev.player_achievements.filter(
        (pa) => pa.id !== entryId
      ),
    }));
  };

  const handleSyncTallyFromPlayers = () => {
    const gold = form.player_achievements.filter((pa) =>
      pa.placement.startsWith("Gold")
    ).length;
    const silver = form.player_achievements.filter((pa) =>
      pa.placement.startsWith("Silver")
    ).length;
    const bronze = form.player_achievements.filter((pa) =>
      pa.placement.startsWith("Bronze")
    ).length;
    setForm((prev) => ({
      ...prev,
      gold_count: gold,
      silver_count: silver,
      bronze_count: bronze,
    }));
  };

  const openAddModal = () => {
    if (editableSchools.length === 0) return;
    setEditingRecord(null);
    resetDraftPlayer();
    setForm({
      id: `sch-ach-${Date.now()}`,
      school_id: editableSchools[0].id,
      championship_level: "Provincial",
      championship_name: "",
      date: new Date().toISOString().split("T")[0],
      venue: "",
      overall_result: "Overall Champions",
      gold_count: 0,
      silver_count: 0,
      bronze_count: 0,
      player_achievements: [],
      notes: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (rec: SchoolAchievement) => {
    if (!canModifyRecord(rec)) return;
    setEditingRecord(rec);
    resetDraftPlayer();
    setForm({
      id: rec.id,
      school_id: rec.school_id,
      championship_level: rec.championship_level,
      championship_name: rec.championship_name,
      date: rec.date,
      venue: rec.venue || "",
      overall_result: rec.overall_result,
      gold_count: rec.gold_count,
      silver_count: rec.silver_count,
      bronze_count: rec.bronze_count,
      player_achievements: [...(rec.player_achievements ?? [])],
      notes: rec.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSchool =
      editableSchools.find((s) => s.id === Number(form.school_id)) ??
      schools.find((s) => s.id === Number(form.school_id));
    if (!targetSchool) return;

    const actorName = currentUser?.name || "Admin";
    const nowIso = new Date().toISOString();

    const payload: SchoolAchievement = {
      id: form.id,
      school_id: targetSchool.id,
      school_name: targetSchool.name,
      assigned_coach: targetSchool.senseiName,
      championship_level: form.championship_level,
      championship_name: form.championship_name.trim(),
      date: form.date,
      venue: form.venue.trim() || undefined,
      overall_result: form.overall_result.trim() || "Medal Winners",
      gold_count: Math.max(0, Number(form.gold_count) || 0),
      silver_count: Math.max(0, Number(form.silver_count) || 0),
      bronze_count: Math.max(0, Number(form.bronze_count) || 0),
      player_achievements: form.player_achievements,
      notes: form.notes.trim() || undefined,
      is_public: false,
      created_at: editingRecord?.created_at || nowIso,
      created_by: editingRecord?.created_by || actorName,
      updated_at: editingRecord ? nowIso : undefined,
      updated_by: editingRecord ? actorName : undefined,
      is_deleted: false,
    };

    const updated = saveSchoolAchievement(payload);
    setAllRecords(updated);
    setModalOpen(false);
    showNotice(
      editingRecord
        ? `Updated achievement for ${targetSchool.name}.`
        : `Added achievement for ${targetSchool.name}.`
    );
  };

  const handleSoftDelete = (rec: SchoolAchievement) => {
    if (!canModifyRecord(rec)) return;
    if (
      !confirm(
        `Remove "${rec.championship_name}" (${rec.school_name}) from the dashboard?\n\nNote: This record will be hidden from the dashboard but safely preserved in the database.`
      )
    ) {
      return;
    }
    const actorName = currentUser?.name || "Admin";
    const updated = softDeleteSchoolAchievement(rec.id, actorName);
    setAllRecords(updated);
    showNotice(
      `Deleted "${rec.championship_name}" from dashboard. Record remains safely preserved in the database.`
    );
  };

  const handleRestore = (rec: SchoolAchievement) => {
    if (!isChief) return;
    const actorName = currentUser?.name || "Chief Instructor";
    const updated = restoreSchoolAchievement(rec.id, actorName);
    setAllRecords(updated);
    showNotice(`Restored "${rec.championship_name}" back to active dashboard.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-zinc-900 text-white">
              <FaLock className="text-[9px] text-dojo-green" /> Internal Only • Chief &amp; Instructors
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              <FaDatabase className="text-[9px]" /> Soft-Delete Protected
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight">
            School <span className="text-dojo-green">Achievements</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isChief
              ? "Track Zonal, Provincial, and All-Island school karate championships. Assigned school coaches can add & edit their own school's records."
              : editableSchools.length > 0
              ? `Viewing all school achievements. You can add, edit, or delete achievements for your assigned school${
                  editableSchools.length > 1 ? "s" : ""
                }: ${editableSchools.map((s) => s.name).join(", ")}.`
              : "Viewing all school achievements across Seishinwakai partner schools (View Only — no school assigned to you yet)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {editableSchools.length > 0 ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
            >
              <FaPlus /> Add School Achievement
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-full text-xs font-semibold">
              <FaEye /> View Only
            </span>
          )}
        </div>
      </div>

      {/* Soft-Delete / Action Notice Toast */}
      {toastNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-xs font-semibold shadow-xs">
          <div className="flex items-center gap-2">
            <FaCheckCircle className="text-dojo-green shrink-0" />
            <span>{toastNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer"
          >
            <IoMdClose />
          </button>
        </div>
      )}

      {/* No School Branches Warning (Chief Only) */}
      {schools.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            No School branches registered yet. Add a school under{" "}
            <strong>Dojos → Branch Type: School</strong> first to record school achievements.
          </span>
          {isChief && (
            <Link
              href="/admin/dojos"
              className="bg-zinc-900 hover:bg-black text-white px-3.5 py-2 rounded-xl font-bold text-xs"
            >
              Go to Dojos →
            </Link>
          )}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">
            School Achievements
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">
            {activeRecords.length}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Across {schools.length} partner school{schools.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-amber-600">
            Gold Medals
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">{totalGold}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">1st Place finishes</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-slate-500">
            Silver Medals
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">{totalSilver}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">2nd Place finishes</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-orange-600">
            Bronze Medals
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">{totalBronze}</p>
          <p className="text-[11px] text-gray-400 mt-0.5">3rd Place finishes</p>
        </div>
      </div>

      {/* Chief Instructor Active vs Soft-Deleted Audit Toggle */}
      {isChief && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-white p-1 rounded-xl border border-gray-200 shadow-xs">
            <button
              type="button"
              onClick={() => setViewTab("active")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewTab === "active"
                  ? "bg-zinc-950 text-white"
                  : "text-gray-600 hover:text-zinc-950"
              }`}
            >
              Active Dashboard ({activeRecords.length})
            </button>
            <button
              type="button"
              onClick={() => setViewTab("deleted")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewTab === "deleted"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-gray-600 hover:text-zinc-950"
              }`}
            >
              <FaDatabase className="text-[10px]" />
              Deleted • Preserved in DB ({deletedRecords.length})
            </button>
          </div>
          {viewTab === "deleted" && (
            <p className="text-[11px] text-amber-800 font-medium">
              Soft-deleted items are hidden from the active dashboard but permanently kept in the database.
            </p>
          )}
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search school, championship, player name, coach..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium outline-none focus:border-zinc-900 focus:bg-white"
          />
        </div>

        <select
          value={schoolFilter}
          onChange={(e) => setSchoolFilter(e.target.value)}
          className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Partner Schools</option>
          {schools.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Championship Levels</option>
          {SCHOOL_CHAMPIONSHIP_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
      </div>

      {/* Achievements Cards Grid */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white text-center py-16 rounded-2xl border border-gray-100 text-gray-400 text-sm font-medium">
          {viewTab === "deleted"
            ? "No soft-deleted school achievements in the audit archive."
            : "No school achievements match your search or filter criteria."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecords.map((rec) => {
            const canModify = canModifyRecord(rec);
            const totalMedals =
              (rec.gold_count || 0) +
              (rec.silver_count || 0) +
              (rec.bronze_count || 0);

            return (
              <div
                key={rec.id}
                className={`bg-white rounded-2xl border shadow-sm p-5 flex flex-col justify-between gap-4 ${
                  rec.is_deleted
                    ? "border-amber-300 bg-amber-50/30"
                    : "border-gray-100"
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${getLevelBadgeClass(
                          rec.championship_level
                        )}`}
                      >
                        {rec.championship_level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        <FaTrophy className="text-[9px]" /> {rec.overall_result}
                      </span>
                      {rec.is_deleted && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-red-100 text-dojo-red border border-red-200">
                          Deleted from Dashboard
                        </span>
                      )}
                    </div>

                    {!rec.is_deleted && (
                      canModify ? (
                        <span className="text-[10px] font-bold text-[#047a32] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                          {isChief ? "Chief Access" : "Assigned Coach"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
                          <FaEye className="text-[9px]" /> View Only
                        </span>
                      )
                    )}
                  </div>

                  {/* School & Championship Title */}
                  <div>
                    <p className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                      <FaGraduationCap className="shrink-0" />
                      <span>{rec.school_name}</span>
                    </p>
                    <h3 className="text-base font-black text-zinc-950 mt-1 leading-snug">
                      {rec.championship_name}
                    </h3>
                  </div>

                  {/* Medal Tally Bar */}
                  <div className="grid grid-cols-4 gap-2 bg-[#f8f9fb] border border-gray-100 rounded-xl p-2.5 text-center">
                    <div>
                      <span className="block text-[9px] font-bold uppercase text-amber-700">
                        Gold
                      </span>
                      <span className="text-sm font-black text-zinc-950">
                        {rec.gold_count}
                      </span>
                    </div>
                    <div className="border-l border-gray-200">
                      <span className="block text-[9px] font-bold uppercase text-slate-500">
                        Silver
                      </span>
                      <span className="text-sm font-black text-zinc-950">
                        {rec.silver_count}
                      </span>
                    </div>
                    <div className="border-l border-gray-200">
                      <span className="block text-[9px] font-bold uppercase text-orange-700">
                        Bronze
                      </span>
                      <span className="text-sm font-black text-zinc-950">
                        {rec.bronze_count}
                      </span>
                    </div>
                    <div className="border-l border-gray-200">
                      <span className="block text-[9px] font-bold uppercase text-dojo-green">
                        Total
                      </span>
                      <span className="text-sm font-black text-dojo-green">
                        {totalMedals}
                      </span>
                    </div>
                  </div>

                  {/* Meta Details */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
                      <FaUserTie className="text-dojo-green text-[10px]" />
                      Coach: {rec.assigned_coach}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FaCalendarAlt className="text-[10px] text-gray-400" />
                      {rec.date}
                    </span>
                    {rec.venue && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <FaMapMarkerAlt className="text-[10px] text-gray-400" />
                        {rec.venue}
                      </span>
                    )}
                  </div>

                  {rec.notes && (
                    <p className="text-xs text-zinc-600 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 leading-relaxed">
                      {rec.notes}
                    </p>
                  )}

                  {/* School Players' Individual / Team Achievements */}
                  {(rec.player_achievements?.length ?? 0) > 0 && (
                    <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                        <FaUserGraduate className="text-blue-600" />
                        School Players&apos; Achievements (
                        {rec.player_achievements?.length})
                      </p>
                      <div className="space-y-1.5">
                        {(rec.player_achievements ?? []).map((pa) => (
                          <div
                            key={pa.id}
                            className="bg-white border border-gray-100 rounded-lg px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-zinc-900">
                                  {pa.player_name}
                                </span>
                                {pa.member_reg_no && (
                                  <span className="font-mono text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                    {pa.member_reg_no}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-gray-500">
                                <span className="font-bold text-zinc-800">
                                  {pa.event_type}
                                  {pa.weight_class ? ` (${pa.weight_class})` : ""}
                                </span>
                                {pa.age_category && (
                                  <span>• {pa.age_category}</span>
                                )}
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${getPlacementBadgeClass(
                                pa.placement
                              )}`}
                            >
                              <FaMedal className="text-[9px]" /> {pa.placement}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {rec.is_deleted && (
                    <div className="bg-amber-100/70 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-950">
                      Deleted from dashboard by{" "}
                      <strong>{rec.deleted_by || "Staff"}</strong> on{" "}
                      {rec.deleted_at
                        ? new Date(rec.deleted_at).toLocaleString("en-GB")
                        : "—"}
                      . Preserved in database.
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100 text-[11px] text-gray-400">
                  <span className="truncate">
                    Recorded by {rec.created_by}
                    {rec.updated_by ? ` • Edited by ${rec.updated_by}` : ""}
                  </span>

                  {rec.is_deleted ? (
                    isChief && (
                      <button
                        type="button"
                        onClick={() => handleRestore(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dojo-green hover:bg-green-700 text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                      >
                        <FaUndo className="text-[10px]" /> Restore
                      </button>
                    )
                  ) : (
                    canModify && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          title="Edit School Achievement"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                          <FaEdit className="text-[10px]" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSoftDelete(rec)}
                          title="Remove from Dashboard (Preserved in DB)"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                          <FaTrash className="text-[10px]" /> Delete
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================== */}
      {/* ADD / EDIT SCHOOL ACHIEVEMENT MODAL        */}
      {/* ========================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                  <FaMedal className="text-amber-400" />
                  {editingRecord ? "Edit" : "Add"} School Achievement
                </h2>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Visible internally to Chief Instructor &amp; Instructors (public display disabled for now)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    School *
                  </label>
                  <select
                    required
                    value={form.school_id}
                    onChange={(e) =>
                      setForm({ ...form, school_id: Number(e.target.value) })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {editableSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — Coach: {s.senseiName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Championship Level *
                  </label>
                  <select
                    value={form.championship_level}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        championship_level: e.target
                          .value as SchoolChampionshipLevel,
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {SCHOOL_CHAMPIONSHIP_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Championship / Tournament Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Western Province School Games Karate Championship 2026"
                    value={form.championship_name}
                    onChange={(e) =>
                      setForm({ ...form, championship_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Overall Result / Award *
                  </label>
                  <input
                    required
                    type="text"
                    list="school-overall-results"
                    placeholder="e.g. Overall Champions"
                    value={form.overall_result}
                    onChange={(e) =>
                      setForm({ ...form, overall_result: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                  <datalist id="school-overall-results">
                    {SCHOOL_OVERALL_RESULTS.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Venue (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sugathadasa Indoor Stadium"
                    value={form.venue}
                    onChange={(e) =>
                      setForm({ ...form, venue: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                {/* Medal Counts */}
                <div className="sm:col-span-2 bg-amber-50/60 border border-amber-200/80 rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                      School Overall Medal Tally
                    </p>
                    {form.player_achievements.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSyncTallyFromPlayers}
                        className="text-[10px] font-bold text-[#047a32] bg-white border border-emerald-300 hover:bg-emerald-50 px-2.5 py-1 rounded-lg cursor-pointer transition-colors"
                      >
                        Sync Tally from {form.player_achievements.length} Player Results
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-amber-700 uppercase mb-1">
                        Gold
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.gold_count}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            gold_count: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full p-2 bg-white border border-amber-200 rounded-lg font-bold text-center outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                        Silver
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.silver_count}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            silver_count: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg font-bold text-center outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-orange-700 uppercase mb-1">
                        Bronze
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.bronze_count}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            bronze_count: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full p-2 bg-white border border-orange-200 rounded-lg font-bold text-center outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>
                </div>

                {/* School Players' Achievements Builder */}
                <div className="sm:col-span-2 bg-blue-50/50 border border-blue-200/80 rounded-xl p-3.5 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                      <FaUserGraduate className="text-blue-600" /> School
                      Players&apos; Achievements ({form.player_achievements.length})
                    </p>
                    <p className="text-[11px] text-blue-800/80 mt-0.5">
                      Add individual or team results won by students from this school.
                    </p>
                  </div>

                  {/* Mini Add Player Result Box */}
                  <div className="bg-white border border-blue-100 rounded-xl p-3 space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                          Select School Student or Type Name
                        </label>
                        <select
                          value={draftMemberSelect}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraftMemberSelect(val);
                            if (val !== "__manual__") {
                              const found = members.find((m) => m.id === val);
                              if (found) setDraftPlayerName(found.full_name);
                            } else {
                              setDraftPlayerName("");
                            }
                          }}
                          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold outline-none focus:border-zinc-900"
                        >
                          <option value="__manual__">
                            Type Student / Team Name Manually
                          </option>
                          {membersAtSelectedSchool.length > 0 && (
                            <optgroup
                              label={`Registered Students at ${
                                selectedFormSchool?.name || "This School"
                              }`}
                            >
                              {membersAtSelectedSchool.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.reg_no} — {m.full_name}
                                  {!isAssociationMember(m) ? " (Non-Member)" : ""}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {otherMembers.length > 0 && (
                            <optgroup label="Other Registered Association Members">
                              {otherMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.reg_no} — {m.full_name}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                      </div>

                      {draftMemberSelect === "__manual__" && (
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            placeholder="e.g. Sithum Jayasooriya or Under 16 Boys Squad"
                            value={draftPlayerName}
                            onChange={(e) => setDraftPlayerName(e.target.value)}
                            className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-medium outline-none focus:border-zinc-900"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                          Event
                        </label>
                        <select
                          value={draftEventType}
                          onChange={(e) => {
                            const nextEv = e.target
                              .value as SchoolPlayerEventType;
                            setDraftEventType(nextEv);
                            if (nextEv === "Kata" || nextEv === "Team Kata") {
                              setDraftWeightClass("");
                            }
                          }}
                          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold outline-none focus:border-zinc-900"
                        >
                          {SCHOOL_PLAYER_EVENT_TYPES.map((ev) => (
                            <option key={ev} value={ev}>
                              {ev}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                          Placement / Medal
                        </label>
                        <select
                          value={draftPlacement}
                          onChange={(e) =>
                            setDraftPlacement(
                              e.target.value as AchievementPlacement
                            )
                          }
                          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold outline-none focus:border-zinc-900"
                        >
                          {ACHIEVEMENT_PLACEMENTS.map((pl) => (
                            <option key={pl} value={pl}>
                              {pl}
                            </option>
                          ))}
                        </select>
                      </div>

                      {(draftEventType === "Kumite" ||
                        draftEventType === "Team Kumite") && (
                        <div>
                          <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1 flex items-center gap-1">
                            <FaWeight className="text-dojo-green" /> Weight Class
                          </label>
                          <input
                            type="text"
                            list="school-kumite-weights"
                            placeholder="e.g. -45kg, -55kg"
                            value={draftWeightClass}
                            onChange={(e) =>
                              setDraftWeightClass(e.target.value)
                            }
                            className="w-full p-2 bg-emerald-50/40 border border-emerald-300 rounded-lg font-semibold outline-none focus:border-zinc-900"
                          />
                          <datalist id="school-kumite-weights">
                            {KUMITE_WEIGHT_CLASSES.map((wc) => (
                              <option key={wc} value={wc} />
                            ))}
                          </datalist>
                        </div>
                      )}

                      <div
                        className={
                          draftEventType === "Kumite" ||
                          draftEventType === "Team Kumite"
                            ? ""
                            : "sm:col-span-2"
                        }
                      >
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                          Age / Division (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Under 14 Boys, Under 16 Girls"
                          value={draftAgeCategory}
                          onChange={(e) => setDraftAgeCategory(e.target.value)}
                          className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-medium outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddPlayerAchievement}
                        disabled={
                          draftMemberSelect === "__manual__" &&
                          !draftPlayerName.trim()
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-black disabled:bg-gray-300 text-white font-bold text-[11px] cursor-pointer transition-colors"
                      >
                        <FaPlus className="text-[9px]" /> Add Player Result
                      </button>
                    </div>
                  </div>

                  {/* Added Player Results List */}
                  {form.player_achievements.length > 0 && (
                    <div className="space-y-1.5">
                      {form.player_achievements.map((pa) => (
                        <div
                          key={pa.id}
                          className="bg-white border border-blue-100 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-zinc-900">
                              {pa.player_name}
                            </span>
                            {pa.member_reg_no && (
                              <span className="ml-1.5 font-mono text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                {pa.member_reg_no}
                              </span>
                            )}
                            <p className="text-[10px] text-gray-500">
                              {pa.event_type}
                              {pa.weight_class ? ` (${pa.weight_class})` : ""}
                              {pa.age_category ? ` • ${pa.age_category}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPlacementBadgeClass(
                                pa.placement
                              )}`}
                            >
                              {pa.placement}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemovePlayerAchievement(pa.id)
                              }
                              title="Remove player result"
                              className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <IoMdClose />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Highlights / Event Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Under 16 Boys Team Kata Gold, 4 Individual Kumite medals..."
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 cursor-pointer"
                >
                  {editingRecord ? "Save Changes" : "Save Achievement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
