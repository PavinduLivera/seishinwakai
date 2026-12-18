"use client";

import { useEffect, useState } from "react";
import {
  FaBuilding,
  FaPlus,
  FaEdit,
  FaTrash,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaUserTie,
  FaClock,
  FaUsers,
  FaSearch,
  FaTimes,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  deleteDojo,
  getDojos,
  getInstructors,
  getPlayers,
  saveDojo,
} from "@/lib/adminStore";
import { DojoBranch, DojoSession, InstructorAccount, Player } from "@/lib/types";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

interface DojoFormState {
  id: number;
  name: string;
  senseiName: string;
  address: string;
  phone: string;
  mapLink: string;
  status: "active" | "inactive";
  external_branch_id: string;
  sessions: DojoSession[];
}

export default function AdminDojosPage() {
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<DojoFormState>({
    id: 0,
    name: "",
    senseiName: "",
    address: "",
    phone: "",
    mapLink: "",
    status: "active",
    external_branch_id: "",
    sessions: [{ day: "Saturday", time: "4:00 PM - 6:00 PM", focus: "Kata & Kumite" }],
  });

  useEffect(() => {
    setDojos(getDojos());
    setInstructors(getInstructors());
    setPlayers(getPlayers());
  }, []);

  const filteredDojos = dojos.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.senseiName.toLowerCase().includes(q) ||
      d.address.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    const nextId = dojos.reduce((max, d) => (d.id > max ? d.id : max), 0) + 1;
    setEditingId(null);
    setForm({
      id: nextId,
      name: "",
      senseiName: instructors[0]?.name ?? "",
      address: "",
      phone: "",
      mapLink: "",
      status: "active",
      external_branch_id: "",
      sessions: [{ day: "Saturday", time: "4:00 PM - 6:00 PM", focus: "Kata & Kumite" }],
    });
    setModalOpen(true);
  };

  const openEditModal = (dojo: DojoBranch) => {
    setEditingId(dojo.id);
    setForm({
      id: dojo.id,
      name: dojo.name,
      senseiName: dojo.senseiName,
      address: dojo.address,
      phone: dojo.phone,
      mapLink: dojo.mapLink || "",
      status: dojo.status,
      external_branch_id: dojo.external_branch_id || "",
      sessions:
        dojo.sessions.length > 0
          ? dojo.sessions.map((s) => ({ ...s }))
          : [{ day: "Saturday", time: "4:00 PM - 6:00 PM", focus: "Kata" }],
    });
    setModalOpen(true);
  };

  const addSessionRow = () => {
    setForm((prev) => ({
      ...prev,
      sessions: [...prev.sessions, { day: "Monday", time: "4:00 PM - 6:00 PM", focus: "Kata" }],
    }));
  };

  const updateSessionRow = (
    index: number,
    field: keyof DojoSession,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s, i) =>
        i === index ? { ...s, [field]: value } : s
      ),
    }));
  };

  const removeSessionRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((_, i) => i !== index),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedSessions = form.sessions
      .map((s) => ({
        day: s.day.trim(),
        time: s.time.trim(),
        focus: s.focus.trim(),
      }))
      .filter((s) => s.day && s.time);

    const payload: DojoBranch = {
      id: form.id,
      name: form.name.trim(),
      senseiName: form.senseiName.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      mapLink: form.mapLink.trim() || undefined,
      status: form.status,
      external_branch_id: form.external_branch_id.trim() || undefined,
      sessions: cleanedSessions,
    };

    const updated = saveDojo(payload);
    setDojos(updated);
    setModalOpen(false);
  };

  const handleDelete = (dojo: DojoBranch) => {
    if (confirm(`Delete dojo branch "${dojo.name}"?`)) {
      setDojos(deleteDojo(dojo.id));
    }
  };

  const activeCount = dojos.filter((d) => d.status === "active").length;
  const totalSessions = dojos.reduce((sum, d) => sum + d.sessions.length, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 uppercase italic tracking-tight">
            Dojos &amp; <span className="text-dojo-green">Branches</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage dojo branches, assigned branch senseis, locations, and weekly training timetables.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer shrink-0"
        >
          <FaPlus /> Add Dojo Branch
        </button>
      </div>

      {/* Mini Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">Total Dojos</p>
          <p className="text-2xl font-black text-zinc-950 mt-1">
            {dojos.length}{" "}
            <span className="text-xs font-bold text-dojo-green">({activeCount} active)</span>
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">Weekly Sessions</p>
          <p className="text-2xl font-black text-zinc-950 mt-1">{totalSessions}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">Enrolled Students</p>
          <p className="text-2xl font-black text-zinc-950 mt-1">{players.length}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search dojo name, sensei, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-zinc-900"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-zinc-900"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Dojos Grid */}
      {filteredDojos.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-gray-100 text-center text-gray-400 text-sm font-medium">
          No dojo branches found.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredDojos.map((dojo) => {
            const studentCount = players.filter((p) => p.dojo_id === dojo.id).length;
            return (
              <div
                key={dojo.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-black text-zinc-950">
                          {dojo.name}
                        </h2>
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                            dojo.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {dojo.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                        <FaUserTie className="text-dojo-green shrink-0" />
                        <span className="font-semibold text-zinc-800">{dojo.senseiName}</span>
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-black bg-gray-100 text-zinc-800 px-3 py-1.5 rounded-xl shrink-0">
                      <FaUsers className="text-dojo-green" /> {studentCount}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-600 bg-gray-50 p-3.5 rounded-xl">
                    <p className="flex items-center gap-2">
                      <FaMapMarkerAlt className="text-dojo-red shrink-0" />
                      <span>{dojo.address}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <FaPhoneAlt className="text-zinc-500 shrink-0" />
                      <span>{dojo.phone}</span>
                    </p>
                    {dojo.external_branch_id && (
                      <p className="font-mono text-[11px] text-gray-400">
                        External Branch ID: {dojo.external_branch_id}
                      </p>
                    )}
                  </div>

                  {/* Weekly Timetable */}
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                      <FaClock /> Training Schedule ({dojo.sessions.length})
                    </p>
                    {dojo.sessions.length === 0 ? (
                      <p className="text-xs text-gray-400">No training sessions added.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {dojo.sessions.map((s, idx) => (
                          <div
                            key={`${s.day}-${idx}`}
                            className="text-[11px] bg-gray-50 border border-gray-100 px-2.5 py-1.5 rounded-lg flex justify-between gap-2"
                          >
                            <span className="font-bold text-zinc-900">{s.day}</span>
                            <span className="text-gray-500 truncate">{s.time}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                  {dojo.mapLink ? (
                    <a
                      href={dojo.mapLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-dojo-green hover:underline"
                    >
                      Google Maps <FaExternalLinkAlt className="text-[10px]" />
                    </a>
                  ) : (
                    <span />
                  )}

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openEditModal(dojo)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-zinc-900 text-zinc-700 hover:text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <FaEdit /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(dojo)}
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                      title="Delete Dojo"
                    >
                      <FaTrash className="text-xs" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Dojo Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                <FaBuilding className="text-dojo-green" />
                {editingId ? "Edit" : "Add"} Dojo Branch
              </h2>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Dojo Branch Name *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Hombo Dojo - Piliyandala"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Branch Sensei *
                  </label>
                  <input
                    required
                    list="instructor-names-list"
                    type="text"
                    placeholder="Select or type Sensei name"
                    value={form.senseiName}
                    onChange={(e) => setForm({ ...form, senseiName: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                  <datalist id="instructor-names-list">
                    {instructors.map((ins) => (
                      <option key={ins.id} value={ins.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Contact Phone *
                  </label>
                  <input
                    required
                    type="tel"
                    placeholder="e.g. +94771234567"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Address *
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. 123 Galle Road, Piliyandala"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Google Maps Link
                  </label>
                  <input
                    type="url"
                    placeholder="https://maps.app.goo.gl/..."
                    value={form.mapLink}
                    onChange={(e) => setForm({ ...form, mapLink: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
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
                    External System Branch ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="For future Fees & Attendance integration"
                    value={form.external_branch_id}
                    onChange={(e) =>
                      setForm({ ...form, external_branch_id: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono text-xs outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              {/* Weekly Sessions Builder */}
              <div className="space-y-2.5 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">
                    Weekly Training Sessions ({form.sessions.length})
                  </label>
                  <button
                    type="button"
                    onClick={addSessionRow}
                    className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-dojo-green hover:text-green-700 cursor-pointer"
                  >
                    <FaPlus className="text-[9px]" /> Add Session
                  </button>
                </div>

                <div className="space-y-2">
                  {form.sessions.map((session, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-gray-50 p-2.5 sm:p-2 rounded-xl border border-gray-200"
                    >
                      <select
                        value={session.day}
                        onChange={(e) => updateSessionRow(idx, "day", e.target.value)}
                        className="sm:col-span-4 w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none"
                      >
                        {DAYS_OF_WEEK.map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="4:00 PM - 6:00 PM"
                        value={session.time}
                        onChange={(e) => updateSessionRow(idx, "time", e.target.value)}
                        className="sm:col-span-4 w-full p-2 bg-white border border-gray-200 rounded-lg text-xs outline-none"
                      />
                      <div className="flex items-center gap-2 sm:col-span-4">
                        <input
                          type="text"
                          placeholder="Focus (Kata)"
                          value={session.focus}
                          onChange={(e) => updateSessionRow(idx, "focus", e.target.value)}
                          className="flex-1 p-2 bg-white border border-gray-200 rounded-lg text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeSessionRow(idx)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                          title="Remove session"
                        >
                          <FaTimes className="text-xs" />
                        </button>
                      </div>
                    </div>
                  ))}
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
                  {editingId ? "Save Changes" : "Create Dojo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
