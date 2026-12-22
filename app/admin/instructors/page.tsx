"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaUserTie,
  FaPlus,
  FaEdit,
  FaTrash,
  FaQrcode,
  FaSearch,
  FaPhoneAlt,
  FaEnvelope,
  FaBuilding,
  FaCheckCircle,
  FaExclamationCircle,
  FaIdBadge,
  FaInfoCircle,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  deleteHardcodedInstructors,
  deleteInstructor,
  generateNextInstructorCode,
  getDojos,
  getInstructors,
  getPlayers,
  isHardcodedInstructor,
  saveInstructor,
  setMemberPlayerRole,
  togglePlayerAnnualFee,
} from "@/lib/adminStore";
import {
  DojoBranch,
  InstructorAccount,
  Player,
  getActiveMembershipFeeYear,
  getAnnualFeeStatus,
  isAssociationMember,
  isEligibleForInstructor,
  isMemberPlayer,
} from "@/lib/types";
import { buildInstructorQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";

const DAN_RANKS = [
  "2nd Dan Black Belt",
  "3rd Dan Black Belt",
  "4th Dan Black Belt",
  "5th Dan Black Belt",
  "6th Dan Black Belt",
  "7th Dan Black Belt",
];

const INSTRUCTOR_ROLES = [
  "Founder & Chief Instructor",
  "Assistant Chief Instructor",
  "Senior Instructor",
  "Branch Instructor",
  "Junior Instructor",
];

function mapBeltToDanLabel(belt: string): string {
  const match = belt.match(/(\d+(?:st|nd|rd|th)\s+Dan)/i);
  if (match) return `${match[1]} Black Belt`;
  return "2nd Dan Black Belt";
}

export default function AdminInstructorsPage() {
  const currentYearStr = getActiveMembershipFeeYear();
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [search, setSearch] = useState("");
  const [dojoFilter, setDojoFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [alsoPlayer, setAlsoPlayer] = useState(true);
  const [qrTarget, setQrTarget] = useState<InstructorAccount | null>(null);

  const [form, setForm] = useState<InstructorAccount>({
    id: "",
    instructor_code: "",
    player_id: "",
    member_reg_no: "",
    email: "",
    password: "instructor123",
    name: "",
    rank: "2nd Dan Black Belt",
    role: "Branch Instructor",
    phone: "",
    dojo_name: "",
    status: "active",
  });

  useEffect(() => {
    const loadedIns = getInstructors();
    const loadedMembers = getPlayers();
    const loadedDojos = getDojos();
    setInstructors(loadedIns);
    setPlayers(loadedMembers);
    setDojos(loadedDojos);

    // Support direct "?promote=<memberId>" shortcut from Member Profile Modal
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const promoteId = params.get("promote");
      if (promoteId) {
        const linkedIds = new Set(
          loadedIns.map((i) => i.player_id).filter(Boolean)
        );
        const linkedNos = new Set(
          loadedIns.map((i) => i.member_reg_no?.toUpperCase()).filter(Boolean)
        );
        const target = loadedMembers.find(
          (m) =>
            m.id === promoteId &&
            m.status === "active" &&
            isAssociationMember(m) &&
            isEligibleForInstructor(m.current_belt) &&
            !linkedIds.has(m.id) &&
            !linkedNos.has(m.reg_no.toUpperCase())
        );
        if (target) {
          const baseName = target.full_name.trim();
          const prefixedName = /^sensei\b|^shihan\b/i.test(baseName)
            ? baseName
            : `Sensei ${baseName}`;
          setEditingId(null);
          setSelectedMemberId(target.id);
          setAlsoPlayer(isMemberPlayer(target));
          setForm({
            id: `ins-${Date.now()}`,
            instructor_code: generateNextInstructorCode(loadedIns),
            player_id: target.id,
            member_reg_no: target.reg_no,
            email: "",
            password: "instructor123",
            name: prefixedName,
            rank: mapBeltToDanLabel(target.current_belt),
            role: "Branch Instructor",
            phone: target.phone,
            dojo_name: "",
            status: "active",
          });
          setModalOpen(true);
        }
      }
    }
  }, []);

  const linkedPlayerIds = new Set(
    instructors.map((i) => i.player_id).filter(Boolean)
  );
  const linkedMemberNos = new Set(
    instructors.map((i) => i.member_reg_no?.toUpperCase()).filter(Boolean)
  );

  // Only active Seishinwakai Association Members holding 2nd Dan Black Belt or above (not already instructors)
  const eligibleMembers = players.filter(
    (p) =>
      p.status === "active" &&
      isAssociationMember(p) &&
      isEligibleForInstructor(p.current_belt) &&
      !linkedPlayerIds.has(p.id) &&
      !linkedMemberNos.has(p.reg_no.toUpperCase())
  );

  const findLinkedMember = (ins: InstructorAccount): Player | undefined =>
    players.find(
      (p) =>
        (ins.player_id && p.id === ins.player_id) ||
        (ins.member_reg_no &&
          p.reg_no.toUpperCase() === ins.member_reg_no.toUpperCase())
    );

  const filtered = instructors.filter((ins) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ins.name.toLowerCase().includes(q) ||
      ins.instructor_code.toLowerCase().includes(q) ||
      (ins.member_reg_no && ins.member_reg_no.toLowerCase().includes(q)) ||
      ins.email.toLowerCase().includes(q) ||
      ins.dojo_name.toLowerCase().includes(q);
    const matchesDojo =
      dojoFilter === "all" ||
      (dojoFilter === "__unassigned__" && !ins.dojo_name) ||
      ins.dojo_name === dojoFilter;
    return matchesSearch && matchesDojo;
  });

  const handleSelectEligibleMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    const member = eligibleMembers.find((m) => m.id === memberId);
    if (!member) return;
    setAlsoPlayer(isMemberPlayer(member));
    const baseName = member.full_name.trim();
    const prefixedName = /^sensei\b|^shihan\b/i.test(baseName)
      ? baseName
      : `Sensei ${baseName}`;
    setForm((prev) => ({
      ...prev,
      player_id: member.id,
      member_reg_no: member.reg_no,
      name: prefixedName,
      rank: mapBeltToDanLabel(member.current_belt),
      phone: member.phone,
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    const firstEligible = eligibleMembers[0];
    setSelectedMemberId(firstEligible?.id ?? "");
    setAlsoPlayer(firstEligible ? isMemberPlayer(firstEligible) : true);
    const baseName = firstEligible?.full_name.trim() ?? "";
    const prefixedName = baseName
      ? /^sensei\b|^shihan\b/i.test(baseName)
        ? baseName
        : `Sensei ${baseName}`
      : "";

    setForm({
      id: `ins-${Date.now()}`,
      instructor_code: generateNextInstructorCode(instructors),
      player_id: firstEligible?.id ?? "",
      member_reg_no: firstEligible?.reg_no ?? "",
      email: "",
      password: "instructor123",
      name: prefixedName,
      rank: firstEligible
        ? mapBeltToDanLabel(firstEligible.current_belt)
        : "2nd Dan Black Belt",
      role: "Branch Instructor",
      phone: firstEligible?.phone ?? "",
      dojo_name: "",
      status: "active",
    });
    setModalOpen(true);
  };

  const openEditModal = (ins: InstructorAccount) => {
    setEditingId(ins.id);
    const linked = findLinkedMember(ins);
    setSelectedMemberId(linked?.id ?? ins.player_id ?? "");
    setAlsoPlayer(linked ? isMemberPlayer(linked) : false);
    setForm({ ...ins, rank: mapBeltToDanLabel(ins.rank) });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId && !selectedMemberId) return;
    const payload: InstructorAccount = {
      ...form,
      instructor_code: form.instructor_code.trim().toUpperCase(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      dojo_name: form.dojo_name.trim(),
      password: form.password || "instructor123",
    };
    const updated = saveInstructor(payload);
    setInstructors(updated);

    // Sync "Also Active Player" role on linked Association Member
    const targetMemberId = payload.player_id || selectedMemberId;
    if (targetMemberId) {
      setPlayers(setMemberPlayerRole(targetMemberId, alsoPlayer));
    }
    setModalOpen(false);
  };

  const handleDelete = (ins: InstructorAccount) => {
    if (confirm(`Remove instructor "${ins.name}" (${ins.instructor_code})?`)) {
      setInstructors(deleteInstructor(ins.id));
    }
  };

  const hardcodedInsCount = instructors.filter((i) =>
    isHardcodedInstructor(i.id)
  ).length;

  const handleClearHardcodedInstructors = () => {
    if (
      confirm(
        `Remove all ${hardcodedInsCount} hardcoded default instructor(s)? (Any real instructors you added from Members will remain untouched.)`
      )
    ) {
      setInstructors(deleteHardcodedInstructors());
    }
  };

  const handleToggleFee = (linkedPlayer: Player) => {
    const updatedPlayers = togglePlayerAnnualFee(linkedPlayer.id, currentYearStr);
    setPlayers(updatedPlayers);
  };

  const activeCount = instructors.filter((i) => i.status === "active").length;
  const assignedBranchCount = new Set(
    instructors.map((i) => i.dojo_name).filter(Boolean)
  ).size;
  const unassignedCount = instructors.filter((i) => !i.dojo_name).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight">
            Dojo <span className="text-dojo-green">Instructors</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Promote registered 2nd Dan+ Members to Instructors with a separate Instructor ID, Dojo Portal login, and yearly membership tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hardcodedInsCount > 0 && (
            <button
              type="button"
              onClick={handleClearHardcodedInstructors}
              className="inline-flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              title="Remove hardcoded default instructors once you have added real instructors"
            >
              <FaTrash className="text-[10px]" /> Clear Hardcoded ({hardcodedInsCount})
            </button>
          )}
          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
          >
            <FaPlus /> Add Instructor
          </button>
        </div>
      </div>

      {/* Mini Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">
            Total Instructors
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">
            {instructors.length}{" "}
            <span className="text-xs font-bold text-dojo-green">
              ({activeCount} active)
            </span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">
            Assigned Branches
          </p>
          <p className="text-2xl font-black text-zinc-950 mt-1">
            {assignedBranchCount}{" "}
            {unassignedCount > 0 && (
              <span className="text-xs font-semibold text-gray-400">
                ({unassignedCount} unassigned)
              </span>
            )}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">
            Dojo Portal Access
          </p>
          <p className="text-xs font-semibold text-zinc-700 mt-1.5 leading-relaxed">
            Active accounts log into{" "}
            <span className="font-mono font-bold text-dojo-green">/admin</span>{" "}
            (automatically applies Instructor pricing on{" "}
            <span className="font-mono text-zinc-900">/store</span>)
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search name, Instructor ID (SWK-INS-...), Member No (JKS...), email, or dojo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-zinc-900"
          />
        </div>
        <select
          value={dojoFilter}
          onChange={(e) => setDojoFilter(e.target.value)}
          className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Dojos</option>
          <option value="__unassigned__">Unassigned Only</option>
          {dojos.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Instructors Table / Mobile Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-gray-100 text-center text-gray-400 text-sm font-medium">
          No instructors found.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <th className="p-4">Instructor &amp; IDs</th>
                    <th className="p-4">Rank &amp; Role</th>
                    <th className="p-4">Branch &amp; Contact</th>
                    <th className="p-4">Annual Fee ({currentYearStr})</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filtered.map((ins) => {
                    const linkedMember = findLinkedMember(ins);
                    const annualFee = linkedMember
                      ? getAnnualFeeStatus(linkedMember, currentYearStr)
                      : null;

                    return (
                      <tr key={ins.id} className="hover:bg-gray-50/70">
                        <td className="p-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              title="Instructor ID"
                              className="font-mono text-[11px] font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded"
                            >
                              {ins.instructor_code}
                            </span>
                            {(ins.member_reg_no || linkedMember?.reg_no) && (
                              <span
                                title="Linked Member No"
                                className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded inline-flex items-center gap-1"
                              >
                                <FaIdBadge className="text-[9px]" />
                                {ins.member_reg_no || linkedMember?.reg_no}
                              </span>
                            )}
                            {linkedMember && isMemberPlayer(linkedMember) && (
                              <span
                                title="This Instructor is also an active Player"
                                className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded"
                              >
                                Also Player
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-zinc-950 mt-1.5">
                            {ins.name}
                          </div>
                          <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <FaEnvelope className="text-[10px]" /> {ins.email}
                          </div>
                        </td>

                        <td className="p-4">
                          <span className="inline-block text-[11px] font-black px-2.5 py-0.5 rounded-full bg-zinc-900 text-white">
                            {ins.rank}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">{ins.role}</p>
                        </td>

                        <td className="p-4 text-xs">
                          {ins.dojo_name ? (
                            <p className="font-semibold text-zinc-800 flex items-center gap-1.5">
                              <FaBuilding className="text-dojo-green text-[10px]" />
                              {ins.dojo_name}
                            </p>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                              Unassigned
                            </span>
                          )}
                          <p className="text-gray-500 flex items-center gap-1.5 mt-1">
                            <FaPhoneAlt className="text-[10px]" /> {ins.phone}
                          </p>
                        </td>

                        <td className="p-4">
                          {linkedMember && annualFee ? (
                            <div>
                              <button
                                type="button"
                                onClick={() => handleToggleFee(linkedMember)}
                                title={
                                  annualFee.paid
                                    ? `Paid on ${annualFee.paid_date || currentYearStr} — click to mark unpaid`
                                    : `Click to mark ${currentYearStr} annual membership fee as paid`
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
                              {annualFee.paid && annualFee.paid_date && (
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  {annualFee.paid_date}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">
                              Not linked
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                              ins.status === "active"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-200 text-gray-600"
                            }`}
                          >
                            {ins.status}
                          </span>
                        </td>

                        <td className="p-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setQrTarget(ins)}
                              title="View / Download QR ID Card"
                              className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-400 hover:text-zinc-950 transition-colors cursor-pointer"
                            >
                              <FaQrcode className="text-xs" />
                            </button>
                            <button
                              onClick={() => openEditModal(ins)}
                              title="Edit Instructor"
                              className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
                            >
                              <FaEdit className="text-xs" />
                            </button>
                            <button
                              onClick={() => handleDelete(ins)}
                              title="Delete Instructor"
                              className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                            >
                              <FaTrash className="text-xs" />
                            </button>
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
          <div className="md:hidden space-y-3">
            {filtered.map((ins) => {
              const linkedMember = findLinkedMember(ins);
              const annualFee = linkedMember
                ? getAnnualFeeStatus(linkedMember, currentYearStr)
                : null;

              return (
                <div
                  key={ins.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[11px] font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                          {ins.instructor_code}
                        </span>
                        {(ins.member_reg_no || linkedMember?.reg_no) && (
                          <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                            {ins.member_reg_no || linkedMember?.reg_no}
                          </span>
                        )}
                        <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-zinc-900 text-white">
                          {ins.rank}
                        </span>
                      </div>
                      <h3 className="font-bold text-zinc-950 text-base mt-1.5 truncate">
                        {ins.name}
                      </h3>
                      <p className="text-xs text-gray-500">{ins.role}</p>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 ${
                        ins.status === "active"
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {ins.status}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3 space-y-1.5 text-xs">
                    <p className="font-semibold text-zinc-800 flex items-center gap-1.5">
                      <FaBuilding className="text-dojo-green text-[10px] shrink-0" />
                      <span className="truncate">
                        {ins.dojo_name || "Unassigned (No Dojo)"}
                      </span>
                    </p>
                    <p className="text-gray-600 flex items-center gap-1.5">
                      <FaPhoneAlt className="text-[10px] shrink-0 text-gray-400" />
                      <span>{ins.phone}</span>
                    </p>
                    <p className="text-gray-500 flex items-center gap-1.5 truncate">
                      <FaEnvelope className="text-[10px] shrink-0 text-gray-400" />
                      <span className="truncate">{ins.email}</span>
                    </p>
                    {linkedMember && annualFee && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleFee(linkedMember)}
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full border cursor-pointer ${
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
                          {currentYearStr} Annual Fee:{" "}
                          {annualFee.paid ? "Paid" : "Unpaid"}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => setQrTarget(ins)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-400 hover:text-zinc-950 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FaQrcode className="text-xs" /> QR ID
                    </button>
                    <button
                      onClick={() => openEditModal(ins)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FaEdit className="text-xs" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(ins)}
                      title="Delete Instructor"
                      className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Add / Edit Instructor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                  <FaUserTie className="text-amber-400" />
                  {editingId ? "Edit" : "Promote"} Instructor
                </h2>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Requires registered Member with 2nd Dan Black Belt or above
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4 overflow-y-auto text-sm"
            >
              {/* Member-First Eligibility Picker (Add mode) */}
              {!editingId ? (
                eligibleMembers.length === 0 ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <FaInfoCircle className="text-amber-600 mt-0.5 shrink-0" />
                      <div className="text-xs text-amber-900 leading-relaxed">
                        <p className="font-bold">
                          No eligible 2nd Dan+ Members available to promote.
                        </p>
                        <p className="mt-1">
                          Every Instructor must first be registered as a Member in the{" "}
                          <strong>Members Directory</strong> with a belt rank of{" "}
                          <strong>2nd Dan - Black</strong> or higher.
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/admin/members"
                      onClick={() => setModalOpen(false)}
                      className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-colors"
                    >
                      Go to Members Directory →
                    </Link>
                  </div>
                ) : (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-2">
                    <label className="block text-[11px] font-bold text-emerald-900 uppercase">
                      Select Registered Member (2nd Dan Black Belt &amp; Above) *
                    </label>
                    <select
                      required
                      value={selectedMemberId}
                      onChange={(e) => handleSelectEligibleMember(e.target.value)}
                      className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl font-semibold outline-none focus:border-zinc-900"
                    >
                      {eligibleMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.reg_no} — {m.full_name} ({m.current_belt})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-emerald-800">
                      A separate Instructor ID (
                      <span className="font-mono font-bold">
                        {form.instructor_code}
                      </span>
                      ) will be issued and linked to Member{" "}
                      <span className="font-mono font-bold">
                        {form.member_reg_no}
                      </span>
                      .
                    </p>
                  </div>
                )
              ) : (
                form.member_reg_no && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-gray-500 font-semibold">
                      Linked Member Number
                    </span>
                    <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {form.member_reg_no}
                    </span>
                  </div>
                )
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Instructor ID (Separate) *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.instructor_code}
                    onChange={(e) =>
                      setForm({ ...form, instructor_code: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "active" | "inactive",
                      })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Instructor Display Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Sensei Kavinda Perera"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Black Belt Rank (Min. 2nd Dan) *
                  </label>
                  <select
                    value={form.rank}
                    onChange={(e) => setForm({ ...form, rank: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {DAN_RANKS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Role *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {INSTRUCTOR_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Assigned Dojo{" "}
                    <span className="text-gray-400 normal-case font-normal">
                      (Optional)
                    </span>
                  </label>
                  <select
                    value={form.dojo_name}
                    onChange={(e) =>
                      setForm({ ...form, dojo_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    <option value="">— Unassigned (No Dojo Assigned) —</option>
                    {dojos.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    placeholder="e.g. 0771234567"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                {/* Dual Role Toggle: Instructor can also be an Active Player */}
                <div className="sm:col-span-2 bg-blue-50/60 border border-blue-200/80 rounded-xl p-3.5">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alsoPlayer}
                      onChange={(e) => setAlsoPlayer(e.target.checked)}
                      className="h-4 w-4 accent-dojo-green mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-bold text-zinc-900">
                        Also Active Player (Training / Competitions)
                      </span>
                      <span className="block text-[11px] text-gray-600">
                        Keep checked if this Instructor also trains or competes as a Player (will appear in the Players roster with achievements).
                      </span>
                    </div>
                  </label>
                </div>

                {/* Portal Login Credentials */}
                <div className="sm:col-span-2 bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold text-zinc-800 uppercase tracking-wider">
                      Dojo Portal Login Credentials
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Used to sign into the Instructor Portal (<span className="font-mono">/admin</span>). Logging in automatically enables Instructor Pricing in the Store.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Portal Login Email *
                      </label>
                      <input
                        required
                        type="email"
                        placeholder="sensei@seishinwakai.lk"
                        value={form.email}
                        onChange={(e) =>
                          setForm({ ...form, email: e.target.value })
                        }
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        Portal Login Password *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.password}
                        onChange={(e) =>
                          setForm({ ...form, password: e.target.value })
                        }
                        className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-mono outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>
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
                  disabled={!editingId && eligibleMembers.length === 0}
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed cursor-pointer"
                >
                  {editingId ? "Save Changes" : "Issue Instructor ID"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Instructor QR ID Modal */}
      {qrTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-dojo-black text-white p-4 flex justify-between items-center">
              <h3 className="text-sm font-black uppercase italic flex items-center gap-2">
                <FaQrcode className="text-amber-400" /> Instructor QR ID Card
              </h3>
              <button
                onClick={() => setQrTarget(null)}
                className="p-1.5 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-lg" />
              </button>
            </div>
            <div className="p-5">
              <QrCodeCard
                badgeLabel="Instructor ID • Dojo Portal"
                code={qrTarget.instructor_code}
                name={qrTarget.name}
                subtitle={`${qrTarget.rank} • ${
                  qrTarget.dojo_name || "Unassigned Branch"
                }${qrTarget.member_reg_no ? ` • Member ${qrTarget.member_reg_no}` : ""}`}
                qrPayload={buildInstructorQrValue(qrTarget.instructor_code)}
                accent="amber"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
