"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FaAward,
  FaCalendarAlt,
  FaCertificate,
  FaCheck,
  FaCopy,
  FaEdit,
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaEye,
  FaPlus,
  FaSearch,
  FaShieldAlt,
  FaTrash,
  FaUserTie,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  deleteMemberDanCertificate,
  getDemoAdminUser,
  getDojos,
  getGradingEvents,
  getGradingResults,
  getInstructors,
  getMembers,
  isChiefInstructor,
  saveMemberDanCertificate,
} from "@/lib/adminStore";
import { copyTextToClipboard } from "@/lib/clipboard";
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
  getEventExaminers,
  getMemberDisplayName,
  hasValidCallingName,
  isBlackBelt,
} from "@/lib/types";

interface CertificateRegistryRow {
  key: string;
  member: Member;
  certificate_no: string;
  dan_rank: BeltRank;
  issued_date: string;
  examiner: string;
  grading_event_id?: string;
  grading_event_title?: string;
  remarks?: string;
  source: "member_registry" | "grading_record";
}

interface CertFormState {
  member_id: string;
  certificate_no: string;
  dan_rank: BeltRank;
  issued_date: string;
  examiner: string;
  grading_event_title: string;
  remarks: string;
  promote_belt: boolean;
}

export default function AdminCertificatesPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [allMembers, setAllMembers] = useState<Member[]>([]);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [events, setEvents] = useState<GradingEvent[]>([]);
  const [results, setResults] = useState<GradingResult[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const isChief = isChiefInstructor(currentUser);

  // Filters
  const [search, setSearch] = useState("");
  const [danFilter, setDanFilter] = useState("all");
  const [dojoFilter, setDojoFilter] = useState("all");
  const [copiedCertNo, setCopiedCertNo] = useState<string | null>(null);

  // Issue / Edit Certificate Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOriginalCertNo, setEditingOriginalCertNo] = useState<
    string | null
  >(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<CertFormState>({
    member_id: "",
    certificate_no: "",
    dan_rank: "1st Dan - Black",
    issued_date: new Date().toISOString().split("T")[0],
    examiner: "Shihan Samuel Chaminda Herath (5th Dan)",
    grading_event_title: "",
    remarks: "",
    promote_belt: true,
  });

  const refreshData = (user: DemoAdminUser | null) => {
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    const loadedMembers = getMembers();
    const loadedDojos = getDojos();

    setAllMembers(loadedMembers);
    setMembers(
      chief
        ? loadedMembers
        : branch
        ? loadedMembers.filter((m) => m.dojo_name === branch)
        : []
    );
    setDojos(
      chief
        ? loadedDojos
        : branch
        ? loadedDojos.filter((d) => d.name === branch)
        : []
    );
    setEvents(getGradingEvents());
    setResults(getGradingResults());
    setInstructors(getInstructors());
  };

  useEffect(() => {
    const user = getDemoAdminUser();
    setCurrentUser(user);
    refreshData(user);

    const onStorage = () => refreshData(getDemoAdminUser());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const eventMap = useMemo(
    () => new Map(events.map((e) => [e.id, e])),
    [events]
  );

  // Build unified Black Belt Certificate rows (Member Registry + any Passed Black Belt Grading Results)
  const certificateRows = useMemo<CertificateRegistryRow[]>(() => {
    const list: CertificateRegistryRow[] = [];
    const seenCerts = new Set<string>();

    for (const member of members) {
      for (const cert of member.dan_certificates ?? []) {
        const cleanNo = cert.certificate_no?.trim();
        if (!cleanNo) continue;
        const norm = cleanNo.toUpperCase();
        seenCerts.add(`${member.id}::${norm}`);
        const ev = cert.grading_event_id
          ? eventMap.get(cert.grading_event_id)
          : undefined;
        list.push({
          key: `${member.id}-${norm}`,
          member,
          certificate_no: cleanNo,
          dan_rank: cert.dan_rank,
          issued_date: cert.issued_date || ev?.grading_date || "",
          examiner:
            cert.examiner ||
            (ev ? getEventExaminers(ev).join(", ") : "") ||
            "Shihan Samuel Chaminda Herath (5th Dan)",
          grading_event_id: cert.grading_event_id,
          grading_event_title: cert.grading_event_title || ev?.title,
          remarks: cert.remarks,
          source: "member_registry",
        });
      }
    }

    // Include any passed Black Belt grading results with a certificate_no not yet on member.dan_certificates
    const memberById = new Map(members.map((m) => [m.id, m]));
    const memberByReg = new Map(
      members.map((m) => [m.reg_no.trim().toUpperCase(), m])
    );

    for (const r of results) {
      const cleanNo = r.certificate_no?.trim();
      if (
        !cleanNo ||
        !isBlackBelt(r.awarded_belt) ||
        (r.result !== "pass" && r.result !== "provisional_pass")
      ) {
        continue;
      }
      const member =
        memberById.get(r.player_id) ??
        memberByReg.get(r.reg_no.trim().toUpperCase());
      if (!member) continue;
      const dedupeKey = `${member.id}::${cleanNo.toUpperCase()}`;
      if (seenCerts.has(dedupeKey)) continue;
      seenCerts.add(dedupeKey);

      const ev = eventMap.get(r.grading_event_id);
      list.push({
        key: `res-${r.id}`,
        member,
        certificate_no: cleanNo,
        dan_rank: r.awarded_belt,
        issued_date: ev?.grading_date || "",
        examiner:
          (ev ? getEventExaminers(ev).join(", ") : "") ||
          "Shihan Samuel Chaminda Herath (5th Dan)",
        grading_event_id: r.grading_event_id,
        grading_event_title: ev?.title,
        remarks: r.remarks,
        source: "grading_record",
      });
    }

    return list.sort((a, b) =>
      (b.issued_date || "").localeCompare(a.issued_date || "")
    );
  }, [members, results, eventMap]);

  // Members who currently hold a Black Belt rank without a registered certificate for that Dan rank
  const unregisteredBlackBelts = useMemo(() => {
    return members.filter((m) => {
      if (!isBlackBelt(m.current_belt)) return false;
      const hasMatchingCert = certificateRows.some(
        (row) => row.member.id === m.id && row.dan_rank === m.current_belt
      );
      return !hasMatchingCert;
    });
  }, [members, certificateRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificateRows.filter((row) => {
      const matchesSearch =
        !q ||
        row.certificate_no.toLowerCase().includes(q) ||
        row.member.full_name.toLowerCase().includes(q) ||
        (row.member.calling_name &&
          row.member.calling_name.toLowerCase().includes(q)) ||
        row.member.reg_no.toLowerCase().includes(q) ||
        row.member.dojo_name.toLowerCase().includes(q) ||
        row.examiner.toLowerCase().includes(q);
      const matchesDan = danFilter === "all" || row.dan_rank === danFilter;
      const matchesDojo =
        dojoFilter === "all" || String(row.member.dojo_id) === dojoFilter;
      return matchesSearch && matchesDan && matchesDojo;
    });
  }, [certificateRows, search, danFilter, dojoFilter]);

  // KPIs
  const totalCertificates = certificateRows.length;
  const firstDanCount = certificateRows.filter(
    (r) => r.dan_rank === "1st Dan - Black"
  ).length;
  const seniorDanCount = certificateRows.filter((r) => {
    const idx = BELT_RANKS.indexOf(r.dan_rank);
    const minIdx = BELT_RANKS.indexOf("2nd Dan - Black");
    return idx >= minIdx && minIdx !== -1;
  }).length;

  const presetExaminers = useMemo(() => {
    const active = instructors
      .filter((i) => i.status === "active")
      .map((i) => `${i.name} (${i.rank.replace(/\s*Black Belt$/i, "").trim()})`);
    return active.length > 0
      ? active
      : ["Shihan Samuel Chaminda Herath (5th Dan)"];
  }, [instructors]);

  const openIssueModal = (prefillMember?: Member) => {
    const defaultMember =
      prefillMember ??
      allMembers.find((m) => isBlackBelt(m.current_belt)) ??
      allMembers[0];

    const defaultRank: BeltRank =
      defaultMember && isBlackBelt(defaultMember.current_belt)
        ? defaultMember.current_belt
        : "1st Dan - Black";

    setEditingOriginalCertNo(null);
    setFormError("");
    setForm({
      member_id: defaultMember?.id || "",
      certificate_no: "",
      dan_rank: defaultRank,
      issued_date: new Date().toISOString().split("T")[0],
      examiner: presetExaminers[0] || "Shihan Samuel Chaminda Herath (5th Dan)",
      grading_event_title: "",
      remarks: "",
      promote_belt: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (row: CertificateRegistryRow) => {
    setEditingOriginalCertNo(row.certificate_no);
    setFormError("");
    setForm({
      member_id: row.member.id,
      certificate_no: row.certificate_no,
      dan_rank: row.dan_rank,
      issued_date: row.issued_date || new Date().toISOString().split("T")[0],
      examiner: row.examiner,
      grading_event_title: row.grading_event_title || "",
      remarks: row.remarks || "",
      promote_belt: false,
    });
    setModalOpen(true);
  };

  const handleSaveCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!form.member_id) {
      setFormError("Please select a registered member.");
      return;
    }

    const cleanCertNo = form.certificate_no.trim();
    if (!cleanCertNo) {
      setFormError("Please enter the Black Belt Certificate Registration Number.");
      return;
    }

    // Duplicate registration number check across all members
    const normNew = cleanCertNo.toUpperCase();
    const normOrig = editingOriginalCertNo?.trim().toUpperCase();
    const conflictingRow = certificateRows.find(
      (r) =>
        r.certificate_no.trim().toUpperCase() === normNew &&
        !(r.member.id === form.member_id && normOrig === normNew)
    );

    if (conflictingRow) {
      setFormError(
        `Certificate Registration Number "${cleanCertNo}" is already issued to ${conflictingRow.member.full_name} (${conflictingRow.member.reg_no}).`
      );
      return;
    }

    const selectedMember = allMembers.find((m) => m.id === form.member_id);
    const shouldPromote =
      form.promote_belt &&
      selectedMember !== undefined &&
      BELT_RANKS.indexOf(form.dan_rank) >
        BELT_RANKS.indexOf(selectedMember.current_belt);

    const certPayload: BlackBeltCertificate = {
      certificate_no: cleanCertNo,
      dan_rank: form.dan_rank,
      issued_date: form.issued_date,
      examiner: form.examiner.trim() || undefined,
      grading_event_title: form.grading_event_title.trim() || undefined,
      remarks: form.remarks.trim() || undefined,
    };

    saveMemberDanCertificate(form.member_id, certPayload, {
      previousCertNo: editingOriginalCertNo ?? undefined,
      promoteBelt: shouldPromote,
    });

    refreshData(currentUser);
    setModalOpen(false);
  };

  const handleDeleteCertificate = (row: CertificateRegistryRow) => {
    if (
      confirm(
        `Remove Black Belt Certificate "${row.certificate_no}" (${row.dan_rank}) from ${row.member.full_name}?`
      )
    ) {
      deleteMemberDanCertificate(row.member.id, row.certificate_no);
      refreshData(currentUser);
    }
  };

  const handleCopyVerifyLink = async (certNo: string) => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/verify-certificate?cert=${encodeURIComponent(
      certNo
    )}`;
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedCertNo(certNo);
      setTimeout(() => setCopiedCertNo(null), 2000);
    } else {
      window.prompt("Copy verification link:", url);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight">
              Black Belt <span className="text-dojo-green">Certificates</span>
            </h1>
            <span className="font-mono text-[10px] font-bold bg-zinc-900 text-amber-300 px-2.5 py-1 rounded-full">
              SLKF/AFF/244
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isChief
              ? "Official Dan Certificate Registration Registry — every number issued here is verifiable on the public Certificate Verify page."
              : currentUser?.dojo_name
              ? `Viewing registered Black Belt certificates for ${currentUser.dojo_name} (View Only).`
              : "No dojo branch assigned to your instructor account yet."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/verify-certificate"
            target="_blank"
            className="inline-flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-zinc-800 px-4 py-3 rounded-xl text-xs font-bold transition-colors"
          >
            Public Verify <FaExternalLinkAlt className="text-[10px]" />
          </Link>

          {isChief ? (
            <button
              type="button"
              onClick={() => openIssueModal()}
              disabled={allMembers.length === 0}
              className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 disabled:opacity-50 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
            >
              <FaPlus /> Issue Certificate
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0">
              <FaEye /> View Only
            </span>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-zinc-950 text-white p-4 rounded-2xl border border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Total Certificates
            </span>
            <FaCertificate className="text-amber-400 text-sm" />
          </div>
          <p className="text-2xl font-black mt-1.5">{totalCertificates}</p>
          <p className="text-[10px] text-zinc-400 mt-0.5">
            Registered Dan Certificates
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              1st Dan (Shodan)
            </span>
            <FaAward className="text-zinc-900 text-sm" />
          </div>
          <p className="text-2xl font-black text-zinc-950 mt-1.5">
            {firstDanCount}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            First-degree Black Belts
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              2nd Dan &amp; Above
            </span>
            <FaUserTie className="text-dojo-green text-sm" />
          </div>
          <p className="text-2xl font-black text-zinc-950 mt-1.5">
            {seniorDanCount}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            Senior Dan / Instructor Rank
          </p>
        </div>

        <div
          className={`p-4 rounded-2xl border shadow-sm ${
            unregisteredBlackBelts.length > 0
              ? "bg-amber-50 border-amber-200"
              : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                unregisteredBlackBelts.length > 0
                  ? "text-amber-800"
                  : "text-[#047a32]"
              }`}
            >
              Pending Cert No
            </span>
            <FaShieldAlt
              className={`text-sm ${
                unregisteredBlackBelts.length > 0
                  ? "text-amber-600"
                  : "text-dojo-green"
              }`}
            />
          </div>
          <p className="text-2xl font-black text-zinc-950 mt-1.5">
            {unregisteredBlackBelts.length}
          </p>
          <p className="text-[10px] text-gray-600 mt-0.5">
            Black Belts missing Reg. No
          </p>
        </div>
      </div>

      {/* Unregistered Black Belt Members Alert */}
      {isChief && unregisteredBlackBelts.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <FaExclamationTriangle className="text-amber-600 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-xs sm:text-sm font-black text-amber-950">
                Black Belt Members Without a Certificate Registration Number (
                {unregisteredBlackBelts.length})
              </h2>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Assign their official Certificate Registration Number so their
                Black Belt can be verified publicly.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {unregisteredBlackBelts.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openIssueModal(m)}
                className="inline-flex items-center gap-2 bg-white hover:bg-amber-100/70 border border-amber-300 text-zinc-900 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <span className="font-mono text-[10px] font-bold text-gray-500">
                  {m.reg_no}
                </span>
                <span>{getMemberDisplayName(m)}</span>
                <span className="text-[10px] font-black bg-zinc-900 text-white px-2 py-0.5 rounded-full">
                  {m.current_belt}
                </span>
                <span className="text-[10px] font-black text-dojo-green">
                  + Add Cert No
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Certificate Reg. No, Member Name, JKS ID, Dojo, or Examiner..."
            className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium outline-none focus:bg-white focus:border-zinc-900"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={danFilter}
            onChange={(e) => setDanFilter(e.target.value)}
            className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Dan Ranks</option>
            {DAN_BELT_RANKS.map((dan) => (
              <option key={dan} value={dan}>
                {dan}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={dojoFilter}
            onChange={(e) => setDojoFilter(e.target.value)}
            className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold outline-none focus:border-zinc-900"
          >
            <option value="all">All Dojo Branches</option>
            {dojos.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Registry List */}
      {filteredRows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 sm:p-14 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center text-2xl">
            <FaCertificate />
          </div>
          <h3 className="text-base font-black text-zinc-900">
            {certificateRows.length === 0
              ? "No Black Belt Certificates Registered Yet"
              : "No Certificates Match Your Filter"}
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            {certificateRows.length === 0
              ? allMembers.length === 0
                ? "Add members first under the Members tab, then issue their official Black Belt Certificate Registration Numbers here."
                : 'Click "Issue Certificate" above (or record a Black Belt pass in Gradings) to register an official Black Belt Certificate Number.'
              : "Try clearing your search or changing the Dan rank / Dojo filter."}
          </p>
          {isChief && allMembers.length > 0 && certificateRows.length === 0 && (
            <button
              type="button"
              onClick={() => openIssueModal()}
              className="inline-flex items-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              <FaPlus /> Issue First Certificate
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-black uppercase tracking-wider text-gray-400">
                    <th className="py-3.5 px-4">Certificate Reg. No</th>
                    <th className="py-3.5 px-4">Holder (Official Name)</th>
                    <th className="py-3.5 px-4">Dan Rank</th>
                    <th className="py-3.5 px-4">Dojo Branch</th>
                    <th className="py-3.5 px-4">Issued Date &amp; Examiner</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.key}
                      className="hover:bg-gray-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black bg-zinc-950 text-amber-300 px-3 py-1 rounded-lg border border-zinc-800">
                          <FaAward className="text-[10px] text-amber-400" />
                          {row.certificate_no}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl overflow-hidden bg-zinc-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 border border-gray-200">
                            {row.member.profile_photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={row.member.profile_photo_url}
                                alt={row.member.full_name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              row.member.full_name
                                .split(" ")
                                .map((w) => w[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-950 truncate">
                              {row.member.full_name}
                            </p>
                            <p className="text-[11px] text-gray-500 font-mono">
                              {row.member.reg_no}
                              {hasValidCallingName(row.member.calling_name) &&
                              row.member.calling_name!.trim() !==
                                row.member.full_name.trim()
                                ? ` • ${row.member.calling_name}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 bg-zinc-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                          {row.dan_rank}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-zinc-700 font-medium">
                        {row.member.dojo_name}
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-zinc-800 flex items-center gap-1.5">
                          <FaCalendarAlt className="text-dojo-green text-[10px]" />
                          {row.issued_date || "—"}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate max-w-[230px]">
                          {row.examiner}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyVerifyLink(row.certificate_no)
                            }
                            title="Copy Public Verification Link"
                            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-zinc-700 cursor-pointer"
                          >
                            {copiedCertNo === row.certificate_no ? (
                              <FaCheck className="text-dojo-green text-xs" />
                            ) : (
                              <FaCopy className="text-xs" />
                            )}
                          </button>

                          <Link
                            href={`/verify-certificate?cert=${encodeURIComponent(
                              row.certificate_no
                            )}`}
                            target="_blank"
                            title="Open Public Verification Page"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#047a32] border border-emerald-200 text-[11px] font-bold"
                          >
                            Verify <FaExternalLinkAlt className="text-[9px]" />
                          </Link>

                          {isChief && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                title="Edit Certificate"
                                className="p-2 rounded-lg bg-gray-100 hover:bg-zinc-900 hover:text-white text-zinc-600 cursor-pointer transition-colors"
                              >
                                <FaEdit className="text-xs" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCertificate(row)}
                                title="Remove Certificate"
                                className="p-2 rounded-lg bg-red-50 hover:bg-red-600 hover:text-white text-red-600 cursor-pointer transition-colors"
                              >
                                <FaTrash className="text-xs" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredRows.map((row) => (
              <div
                key={row.key}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black bg-zinc-950 text-amber-300 px-3 py-1 rounded-lg">
                    <FaAward className="text-[10px] text-amber-400" />
                    {row.certificate_no}
                  </span>
                  <span className="bg-zinc-900 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                    {row.dan_rank}
                  </span>
                </div>

                <div>
                  <p className="font-bold text-zinc-950 text-sm">
                    {row.member.full_name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    <span className="font-mono">{row.member.reg_no}</span> •{" "}
                    {row.member.dojo_name}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Issued: <strong>{row.issued_date || "—"}</strong> •{" "}
                    {row.examiner}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/verify-certificate?cert=${encodeURIComponent(
                        row.certificate_no
                      )}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-[#047a32] border border-emerald-200 text-xs font-bold"
                    >
                      Verify <FaExternalLinkAlt className="text-[9px]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyVerifyLink(row.certificate_no)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 text-zinc-700 text-xs font-bold cursor-pointer"
                    >
                      {copiedCertNo === row.certificate_no ? (
                        <>
                          <FaCheck className="text-dojo-green" /> Copied
                        </>
                      ) : (
                        <>
                          <FaCopy /> Link
                        </>
                      )}
                    </button>
                  </div>

                  {isChief && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        className="p-2 rounded-lg bg-gray-100 text-zinc-700 cursor-pointer"
                      >
                        <FaEdit className="text-xs" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCertificate(row)}
                        className="p-2 rounded-lg bg-red-50 text-red-600 cursor-pointer"
                      >
                        <FaTrash className="text-xs" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ========================================== */}
      {/* ISSUE / EDIT BLACK BELT CERTIFICATE MODAL  */}
      {/* ========================================== */}
      {modalOpen && isChief && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-dojo-black text-white px-5 py-4 flex items-center justify-between border-b-2 border-dojo-green shrink-0">
              <div>
                <h2 className="text-base sm:text-lg font-black uppercase italic flex items-center gap-2">
                  <FaAward className="text-amber-400" />
                  {editingOriginalCertNo
                    ? "Edit Black Belt Certificate"
                    : "Issue Black Belt Certificate"}
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  SLKF Affiliated Registry • Reg. No: SLKF/AFF/244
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
              onSubmit={handleSaveCertificate}
              className="p-5 sm:p-6 space-y-4 overflow-y-auto text-sm"
            >
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Select Member *
                </label>
                <select
                  required
                  disabled={Boolean(editingOriginalCertNo)}
                  value={form.member_id}
                  onChange={(e) => {
                    const m = allMembers.find((x) => x.id === e.target.value);
                    setForm((prev) => ({
                      ...prev,
                      member_id: e.target.value,
                      dan_rank:
                        m && isBlackBelt(m.current_belt)
                          ? m.current_belt
                          : prev.dan_rank,
                    }));
                  }}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900 disabled:opacity-60"
                >
                  <option value="">— Select Member —</option>
                  {allMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.reg_no} — {m.full_name} ({m.current_belt})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Certificate Registration No *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. JKS-DAN-0001"
                    value={form.certificate_no}
                    onChange={(e) =>
                      setForm({ ...form, certificate_no: e.target.value })
                    }
                    className="w-full p-2.5 bg-zinc-950 text-amber-300 border border-zinc-800 rounded-xl font-mono font-bold placeholder:text-zinc-500 outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Awarded Dan Rank *
                  </label>
                  <select
                    value={form.dan_rank}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dan_rank: e.target.value as BeltRank,
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {DAN_BELT_RANKS.map((dan) => (
                      <option key={dan} value={dan}>
                        {dan}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Date Issued / Awarded *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.issued_date}
                    onChange={(e) =>
                      setForm({ ...form, issued_date: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Examination Title (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2026 Annual Dan Grading"
                    value={form.grading_event_title}
                    onChange={(e) =>
                      setForm({ ...form, grading_event_title: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Issuing Examiner / Panel
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shihan Samuel Chaminda Herath (5th Dan)"
                  value={form.examiner}
                  onChange={(e) =>
                    setForm({ ...form, examiner: e.target.value })
                  }
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
                {presetExaminers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {presetExaminers.slice(0, 3).map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => setForm({ ...form, examiner: ex })}
                        className="text-[10px] font-semibold bg-gray-100 hover:bg-gray-200 text-zinc-700 px-2 py-0.5 rounded-full cursor-pointer"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional certificate remarks"
                  value={form.remarks}
                  onChange={(e) =>
                    setForm({ ...form, remarks: e.target.value })
                  }
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
              </div>

              {!editingOriginalCertNo && (
                <label className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.promote_belt}
                    onChange={(e) =>
                      setForm({ ...form, promote_belt: e.target.checked })
                    }
                    className="h-4 w-4 accent-dojo-green"
                  />
                  <span className="text-xs font-bold text-[#047a32]">
                    Also update member&apos;s current belt rank to{" "}
                    <span className="underline">{form.dan_rank}</span> (if
                    higher)
                  </span>
                </label>
              )}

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
                  {editingOriginalCertNo ? "Save Changes" : "Register Certificate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
