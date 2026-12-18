"use client";

import { useEffect, useState } from "react";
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
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  deleteInstructor,
  generateNextInstructorCode,
  getDojos,
  getInstructors,
  saveInstructor,
} from "@/lib/adminStore";
import { DojoBranch, InstructorAccount } from "@/lib/types";
import { buildInstructorQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";

const DAN_RANKS = [
  "1st Dan Black Belt",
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

export default function AdminInstructorsPage() {
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [search, setSearch] = useState("");
  const [dojoFilter, setDojoFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<InstructorAccount | null>(null);

  const [form, setForm] = useState<InstructorAccount>({
    id: "",
    instructor_code: "",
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
    setInstructors(getInstructors());
    setDojos(getDojos());
  }, []);

  const filtered = instructors.filter((ins) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      ins.name.toLowerCase().includes(q) ||
      ins.instructor_code.toLowerCase().includes(q) ||
      ins.email.toLowerCase().includes(q) ||
      ins.dojo_name.toLowerCase().includes(q);
    const matchesDojo = dojoFilter === "all" || ins.dojo_name === dojoFilter;
    return matchesSearch && matchesDojo;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      id: `ins-${Date.now()}`,
      instructor_code: generateNextInstructorCode(instructors),
      email: "",
      password: "instructor123",
      name: "",
      rank: "2nd Dan Black Belt",
      role: "Branch Instructor",
      phone: "",
      dojo_name: dojos[0]?.name ?? "Hombo Dojo - Piliyandala",
      status: "active",
    });
    setModalOpen(true);
  };

  const openEditModal = (ins: InstructorAccount) => {
    setEditingId(ins.id);
    setForm({ ...ins });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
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
    setModalOpen(false);
  };

  const handleDelete = (ins: InstructorAccount) => {
    if (confirm(`Remove instructor "${ins.name}" (${ins.instructor_code})?`)) {
      setInstructors(deleteInstructor(ins.id));
    }
  };

  const activeCount = instructors.filter((i) => i.status === "active").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 uppercase italic tracking-tight">
            Dojo <span className="text-dojo-green">Instructors</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage Sensei accounts, Dan ranks, Store Instructor logins, and downloadable QR ID cards.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer shrink-0"
        >
          <FaPlus /> Add Instructor
        </button>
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
            {new Set(instructors.map((i) => i.dojo_name)).size}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold uppercase text-gray-400">
            Store Access
          </p>
          <p className="text-sm font-bold text-zinc-700 mt-2">
            Active accounts can log into <span className="font-mono text-dojo-green">/store</span>
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            placeholder="Search instructor name, ID (SWK-INS-...), email, or dojo..."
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
                    <th className="p-4">Instructor</th>
                    <th className="p-4">Rank &amp; Role</th>
                    <th className="p-4">Branch &amp; Contact</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filtered.map((ins) => (
                    <tr key={ins.id} className="hover:bg-gray-50/70">
                      <td className="p-4">
                        <span className="font-mono text-[11px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          {ins.instructor_code}
                        </span>
                        <div className="font-bold text-zinc-950 mt-1">{ins.name}</div>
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
                        <p className="font-semibold text-zinc-800 flex items-center gap-1.5">
                          <FaBuilding className="text-dojo-green text-[10px]" />
                          {ins.dojo_name}
                        </p>
                        <p className="text-gray-500 flex items-center gap-1.5 mt-1">
                          <FaPhoneAlt className="text-[10px]" /> {ins.phone}
                        </p>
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((ins) => (
              <div
                key={ins.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                        {ins.instructor_code}
                      </span>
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
                    <span className="truncate">{ins.dojo_name}</span>
                  </p>
                  <p className="text-gray-600 flex items-center gap-1.5">
                    <FaPhoneAlt className="text-[10px] shrink-0 text-gray-400" />
                    <span>{ins.phone}</span>
                  </p>
                  <p className="text-gray-500 flex items-center gap-1.5 truncate">
                    <FaEnvelope className="text-[10px] shrink-0 text-gray-400" />
                    <span className="truncate">{ins.email}</span>
                  </p>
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
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Instructor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                <FaUserTie className="text-amber-400" />
                {editingId ? "Edit" : "Add"} Instructor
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
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Instructor ID *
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
                    Full Name *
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
                    Black Belt Rank *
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
                    Assigned Dojo *
                  </label>
                  <select
                    value={form.dojo_name}
                    onChange={(e) => setForm({ ...form, dojo_name: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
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

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Store Login Email *
                  </label>
                  <input
                    required
                    type="email"
                    placeholder="sensei@seishinwakai.lk"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Store Login Password *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono outline-none focus:border-zinc-900"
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
                  {editingId ? "Save Changes" : "Add Instructor"}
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
                badgeLabel="Instructor ID • Store Login"
                code={qrTarget.instructor_code}
                name={qrTarget.name}
                subtitle={`${qrTarget.rank} • ${qrTarget.dojo_name}`}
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
