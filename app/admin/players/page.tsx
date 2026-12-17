"use client";

import { useEffect, useState } from "react";
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaEye,
  FaUserCheck,
  FaAward,
  FaPhoneAlt,
  FaCalendarAlt,
  FaBuilding,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getDojos,
  getPlayers,
  isChiefInstructor,
  savePlayer,
  deletePlayer,
  generateNextRegNo,
  getGradingResults,
  getGradingEvents,
} from "@/lib/adminStore";
import {
  BELT_RANKS,
  BeltRank,
  DojoBranch,
  GradingEvent,
  GradingResult,
  Player,
  PlayerStatus,
  getBeltBadgeStyle,
} from "@/lib/types";
import { buildPlayerQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";

interface PlayerFormState {
  id: string;
  reg_no: string;
  full_name: string;
  dob: string;
  gender: "Male" | "Female";
  phone: string;
  guardian_name: string;
  dojo_id: number;
  current_belt: BeltRank;
  joined_date: string;
  status: PlayerStatus;
  notes: string;
}

export default function AdminPlayersPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [results, setResults] = useState<GradingResult[]>([]);
  const [events, setEvents] = useState<GradingEvent[]>([]);
  const isChief = isChiefInstructor(currentUser);

  // Filters
  const [search, setSearch] = useState("");
  const [dojoFilter, setDojoFilter] = useState("all");
  const [beltFilter, setBeltFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPlayer, setViewingPlayer] = useState<Player | null>(null);

  const [form, setForm] = useState<PlayerFormState>({
    id: "",
    reg_no: "",
    full_name: "",
    dob: "",
    gender: "Male",
    phone: "",
    guardian_name: "",
    dojo_id: 1,
    current_belt: "10th Kyu - White",
    joined_date: new Date().toISOString().split("T")[0],
    status: "active",
    notes: "",
  });

  useEffect(() => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    setCurrentUser(user);

    const allDojos = getDojos();
    const allPlayers = getPlayers();
    setDojos(chief || !branch ? allDojos : allDojos.filter((d) => d.name === branch));
    setPlayers(
      chief || !branch
        ? allPlayers
        : allPlayers.filter((p) => p.dojo_name === branch)
    );
    setResults(getGradingResults());
    setEvents(getGradingEvents());
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      id: `pl-${Date.now()}`,
      reg_no: generateNextRegNo(players),
      full_name: "",
      dob: "",
      gender: "Male",
      phone: "",
      guardian_name: "",
      dojo_id: dojos[0]?.id ?? 1,
      current_belt: "10th Kyu - White",
      joined_date: new Date().toISOString().split("T")[0],
      status: "active",
      notes: "",
    });
    setFormOpen(true);
  };

  const openEditModal = (player: Player) => {
    setEditingId(player.id);
    setForm({
      id: player.id,
      reg_no: player.reg_no,
      full_name: player.full_name,
      dob: player.dob,
      gender: player.gender,
      phone: player.phone,
      guardian_name: player.guardian_name || "",
      dojo_id: player.dojo_id,
      current_belt: player.current_belt,
      joined_date: player.joined_date,
      status: player.status,
      notes: player.notes || "",
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedDojo = dojos.find((d) => d.id === Number(form.dojo_id)) ?? dojos[0];
    const payload: Player = {
      id: form.id,
      reg_no: form.reg_no.trim().toUpperCase(),
      full_name: form.full_name.trim(),
      dob: form.dob,
      gender: form.gender,
      phone: form.phone.trim(),
      guardian_name: form.guardian_name.trim() || undefined,
      dojo_id: selectedDojo.id,
      dojo_name: selectedDojo.name,
      sensei_name: selectedDojo.senseiName,
      current_belt: form.current_belt,
      joined_date: form.joined_date,
      status: form.status,
      notes: form.notes.trim() || undefined,
    };

    const updated = savePlayer(payload);
    setPlayers(updated);
    if (viewingPlayer && viewingPlayer.id === payload.id) {
      setViewingPlayer(payload);
    }
    setFormOpen(false);
  };

  const handleDelete = (player: Player) => {
    if (confirm(`Delete player "${player.full_name}" (${player.reg_no})?`)) {
      const updated = deletePlayer(player.id);
      setPlayers(updated);
      if (viewingPlayer?.id === player.id) setViewingPlayer(null);
    }
  };

  const filteredPlayers = players.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.reg_no.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q);
    const matchesDojo = dojoFilter === "all" || String(p.dojo_id) === dojoFilter;
    const matchesBelt = beltFilter === "all" || p.current_belt === beltFilter;
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesDojo && matchesBelt && matchesStatus;
  });

  const getPlayerHistory = (playerId: string) => {
    return results
      .filter((r) => r.player_id === playerId)
      .map((r) => ({
        ...r,
        event: events.find((e) => e.id === r.grading_event_id),
      }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight">
            {isChief ? "Players Directory" : `My Branch Players`}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isChief
              ? "Register students, track belt ranks, dojo assignments, and grading history."
              : `Viewing students registered under ${currentUser?.dojo_name || "your dojo"} (View Only).`}
          </p>
        </div>

        {isChief ? (
          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
          >
            <FaPlus /> Add New Player
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0">
            <FaEye /> View Only
          </span>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search name, Reg No, phone..."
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
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs font-bold text-gray-500 px-1">
        <span>
          Showing <span className="text-zinc-900">{filteredPlayers.length}</span> of{" "}
          {players.length} players
        </span>
      </div>

      {/* Table / Cards */}
      {filteredPlayers.length === 0 ? (
        <div className="bg-white text-center py-20 rounded-2xl border border-gray-100 text-gray-400 font-medium">
          No players match your search or filter criteria.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <th className="p-4">Reg No</th>
                    <th className="p-4">Player Details</th>
                    <th className="p-4">Dojo & Sensei</th>
                    <th className="p-4">Current Belt</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredPlayers.map((player) => (
                    <tr
                      key={player.id}
                      onClick={() => setViewingPlayer(player)}
                      className="hover:bg-gray-50/80 transition-colors cursor-pointer"
                    >
                      <td className="p-4 font-mono text-xs font-black text-zinc-700">
                        {player.reg_no}
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-zinc-900">
                          {player.full_name}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {player.phone} • {player.gender}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-zinc-800 text-xs">
                          {player.dojo_name}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          {player.sensei_name}
                        </div>
                      </td>
                      <td className="p-4">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full inline-block ${getBeltBadgeStyle(
                            player.current_belt
                          )}`}
                        >
                          {player.current_belt}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                            player.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {player.status}
                        </span>
                      </td>
                      <td className="p-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setViewingPlayer(player)}
                            title="View Profile & History"
                            className="p-2 bg-gray-100 text-gray-600 hover:bg-zinc-900 hover:text-white rounded-lg transition-colors cursor-pointer"
                          >
                            <FaEye className="text-xs" />
                          </button>
                          {isChief && (
                            <>
                              <button
                                onClick={() => openEditModal(player)}
                                title="Edit Player"
                                className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                              >
                                <FaEdit className="text-xs" />
                              </button>
                              <button
                                onClick={() => handleDelete(player)}
                                title="Delete Player"
                                className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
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
            {filteredPlayers.map((player) => (
              <div
                key={player.id}
                onClick={() => setViewingPlayer(player)}
                className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm space-y-3 cursor-pointer"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-black text-gray-400">
                      {player.reg_no}
                    </span>
                    <h3 className="font-bold text-zinc-900 text-base">
                      {player.full_name}
                    </h3>
                    <p className="text-xs text-gray-500">{player.dojo_name}</p>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${
                      player.status === "active"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {player.status}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${getBeltBadgeStyle(
                      player.current_belt
                    )}`}
                  >
                    {player.current_belt}
                  </span>
                  {isChief && (
                    <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openEditModal(player)}
                        className="p-2 bg-blue-50 text-blue-600 rounded-lg"
                      >
                        <FaEdit className="text-xs" />
                      </button>
                      <button
                        onClick={() => handleDelete(player)}
                        className="p-2 bg-red-50 text-red-600 rounded-lg"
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
      {/* ADD / EDIT PLAYER MODAL                    */}
      {/* ========================================== */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black uppercase italic">
                  {editingId ? "Edit" : "Register New"}{" "}
                  <span className="text-dojo-green">Player</span>
                </h2>
                <p className="text-[11px] text-gray-400">
                  Reg No: {form.reg_no}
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
              className="p-6 space-y-4 overflow-y-auto flex-1 text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Registration Number *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.reg_no}
                    onChange={(e) => setForm({ ...form, reg_no: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Kavindu Perera"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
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

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Current Belt Rank *
                  </label>
                  <select
                    value={form.current_belt}
                    onChange={(e) =>
                      setForm({ ...form, current_belt: e.target.value as BeltRank })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {BELT_RANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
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
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    placeholder="Optional for adults"
                    value={form.guardian_name}
                    onChange={(e) =>
                      setForm({ ...form, guardian_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Date of Birth
                  </label>
                  <input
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
                      setForm({ ...form, status: e.target.value as PlayerStatus })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Instructor Notes / Achievements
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
                  {editingId ? "Save Changes" : "Register Player"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* PLAYER PROFILE & GRADING HISTORY MODAL     */}
      {/* ========================================== */}
      {viewingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-start">
              <div>
                <span className="font-mono text-[11px] font-bold text-dojo-green">
                  {viewingPlayer.reg_no}
                </span>
                <h2 className="text-xl font-black uppercase italic mt-0.5">
                  {viewingPlayer.full_name}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {viewingPlayer.dojo_name} • {viewingPlayer.sensei_name}
                </p>
              </div>
              <button
                onClick={() => setViewingPlayer(null)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-sm">
              {/* Belt & Status Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div>
                  <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                    Current Rank
                  </span>
                  <span
                    className={`text-xs font-black px-3 py-1 rounded-full ${getBeltBadgeStyle(
                      viewingPlayer.current_belt
                    )}`}
                  >
                    {viewingPlayer.current_belt}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                    Status
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-black uppercase px-3 py-1 rounded-full ${
                      viewingPlayer.status === "active"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    <FaUserCheck /> {viewingPlayer.status}
                  </span>
                </div>
              </div>

              {/* Student Member QR ID Card */}
              <QrCodeCard
                badgeLabel="Student Member QR • Store & Verification"
                code={viewingPlayer.reg_no}
                name={viewingPlayer.full_name}
                subtitle={`${viewingPlayer.current_belt} • ${viewingPlayer.dojo_name}`}
                qrPayload={buildPlayerQrValue(viewingPlayer.reg_no)}
                accent="green"
              />

              {/* Bio Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-gray-50/70 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1">
                    <FaPhoneAlt /> Contact
                  </p>
                  <p className="font-bold text-zinc-900 mt-1">{viewingPlayer.phone}</p>
                  {viewingPlayer.guardian_name && (
                    <p className="text-gray-500 mt-0.5">
                      Guardian: {viewingPlayer.guardian_name}
                    </p>
                  )}
                </div>

                <div className="bg-gray-50/70 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1">
                    <FaCalendarAlt /> Dates
                  </p>
                  <p className="font-bold text-zinc-900 mt-1">
                    DOB: {viewingPlayer.dob || "—"}
                  </p>
                  <p className="text-gray-500 mt-0.5">
                    Joined: {viewingPlayer.joined_date || "—"}
                  </p>
                </div>

                <div className="col-span-2 bg-gray-50/70 p-3 rounded-xl">
                  <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1">
                    <FaBuilding /> Dojo & Instructor Notes
                  </p>
                  <p className="text-zinc-800 mt-1">
                    {viewingPlayer.notes || "No additional notes recorded."}
                  </p>
                </div>
              </div>

              {/* Grading History */}
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                  <FaAward className="text-dojo-red" /> Grading History
                </h3>
                {getPlayerHistory(viewingPlayer.id).length === 0 ? (
                  <p className="text-xs text-gray-400 bg-gray-50 p-4 rounded-xl text-center">
                    No grading records found for this player yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {getPlayerHistory(viewingPlayer.id).map((h) => (
                      <div
                        key={h.id}
                        className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-zinc-900 text-xs">
                            {h.event?.title || "Grading Examination"}
                          </p>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {h.previous_belt} →{" "}
                            <span className="font-bold text-zinc-800">
                              {h.awarded_belt}
                            </span>
                          </p>
                          {h.certificate_no && (
                            <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                              Cert: {h.certificate_no}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full self-start sm:self-center ${
                            h.result === "merit"
                              ? "bg-purple-100 text-purple-700"
                              : h.result === "pass"
                              ? "bg-green-100 text-green-700"
                              : h.result === "fail"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {h.result}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {isChief && (
              <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
                <button
                  onClick={() => {
                    const target = viewingPlayer;
                    setViewingPlayer(null);
                    openEditModal(target);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-white hover:bg-black cursor-pointer flex items-center gap-1.5"
                >
                  <FaEdit /> Edit Player
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
