"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FaCalendarAlt,
  FaPlus,
  FaEdit,
  FaTrash,
  FaFileExcel,
  FaDownload,
  FaUpload,
  FaEye,
  FaEyeSlash,
  FaMapMarkerAlt,
  FaBuilding,
  FaExternalLinkAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaSyncAlt,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  DemoAdminUser,
  deleteCalendarEvent,
  getCalendarEvents,
  getDemoAdminUser,
  getDojos,
  isChiefInstructor,
  saveCalendarEvent,
  saveCalendarEventsBatch,
  toggleCalendarEventPublic,
} from "@/lib/adminStore";
import {
  CalendarEvent,
  CalendarEventCategory,
  DojoBranch,
} from "@/lib/types";
import {
  RawCalendarRow,
  buildCalendarImportPreview,
  downloadCalendarTemplate,
  exportCalendarToExcel,
  parseCalendarExcelFile,
} from "@/lib/excelCalendar";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const CATEGORY_META: Record<
  CalendarEventCategory,
  { label: string; badge: string }
> = {
  grading: { label: "Grading", badge: "bg-[#e3f7ea] text-[#047a32]" },
  tournament: { label: "Tournament", badge: "bg-red-50 text-dojo-red" },
  camp: { label: "Training Camp", badge: "bg-blue-50 text-blue-700" },
  holiday: { label: "Holiday", badge: "bg-amber-50 text-amber-700" },
  meeting: { label: "Meeting", badge: "bg-purple-50 text-purple-700" },
  other: { label: "Event", badge: "bg-gray-100 text-zinc-700" },
};

export default function AdminCalendarPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>("2027");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [notice, setNotice] = useState<string>("");
  const isChief = isChiefInstructor(currentUser);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CalendarEvent>({
    id: "",
    title: "",
    date: "2027-01-15",
    end_date: "",
    category: "grading",
    venue: "Hombo Dojo - Piliyandala",
    dojo_name: "All Dojos",
    description: "",
    is_public: true,
  });

  // Excel Import Modal
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [rawRows, setRawRows] = useState<RawCalendarRow[] | null>(null);
  const [parseError, setParseError] = useState("");
  const [updateMatching, setUpdateMatching] = useState(true);
  const [replaceSelectedYear, setReplaceSelectedYear] = useState(false);

  useEffect(() => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    setCurrentUser(user);

    const loaded = getCalendarEvents();
    setEvents(
      chief || !branch
        ? loaded
        : loaded.filter(
            (e) => e.dojo_name === "All Dojos" || e.dojo_name === branch
          )
    );
    setDojos(getDojos());
  }, []);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>(["2026", "2027"]);
    events.forEach((e) => {
      const y = e.date.slice(0, 4);
      if (y) yrs.add(y);
    });
    return Array.from(yrs).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesYear =
        selectedYear === "all" || ev.date.startsWith(`${selectedYear}-`);
      const matchesCat =
        categoryFilter === "all" || ev.category === categoryFilter;
      return matchesYear && matchesCat;
    });
  }, [events, selectedYear, categoryFilter]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const [y, m] = ev.date.split("-");
      const monthIdx = Math.max(0, Math.min(11, Number(m) - 1));
      const key =
        selectedYear === "all"
          ? `${MONTH_NAMES[monthIdx]} ${y}`
          : MONTH_NAMES[monthIdx];
      const existing = map.get(key) ?? [];
      existing.push(ev);
      map.set(key, existing);
    }
    return Array.from(map.entries());
  }, [filteredEvents, selectedYear]);

  const importPreview = useMemo(() => {
    if (!rawRows) return null;
    return buildCalendarImportPreview({
      rawRows,
      existingEvents: events,
      updateMatching,
    });
  }, [rawRows, events, updateMatching]);

  // --- CRUD Handlers ---
  const openAddModal = () => {
    const defaultYear = selectedYear === "all" ? "2027" : selectedYear;
    setEditingId(null);
    setForm({
      id: `cal-${Date.now()}`,
      title: "",
      date: `${defaultYear}-01-15`,
      end_date: "",
      category: "grading",
      venue: "Hombo Dojo - Piliyandala",
      dojo_name: "All Dojos",
      description: "",
      is_public: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setForm({
      ...ev,
      end_date: ev.end_date || "",
      description: ev.description || "",
    });
    setModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CalendarEvent = {
      ...form,
      title: form.title.trim(),
      venue: form.venue.trim(),
      dojo_name: form.dojo_name.trim() || "All Dojos",
      end_date: form.end_date?.trim() || undefined,
      description: form.description?.trim() || undefined,
    };
    setEvents(saveCalendarEvent(payload));
    setModalOpen(false);
    setNotice(editingId ? "Calendar event updated!" : "New event added to year calendar!");
  };

  const handleDelete = (ev: CalendarEvent) => {
    if (confirm(`Delete "${ev.title}" (${ev.date}) from the calendar?`)) {
      setEvents(deleteCalendarEvent(ev.id));
    }
  };

  // --- Excel Import Handlers ---
  const handleExcelFile = async (file: File | undefined) => {
    if (!file) return;
    setParseError("");
    try {
      const parsed = await parseCalendarExcelFile(file);
      if (parsed.length === 0) {
        setParseError("No calendar rows found in the first sheet.");
        setRawRows(null);
        setImportFileName("");
        return;
      }
      setImportFileName(file.name);
      setRawRows(parsed);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to parse Excel file."
      );
      setRawRows(null);
    }
  };

  const handleConfirmExcelImport = () => {
    if (!importPreview || importPreview.validCount === 0) return;
    const validEvents = importPreview.rows
      .filter((r) => r.action !== "error" && r.event)
      .map((r) => r.event as CalendarEvent);

    const yearToReplace =
      replaceSelectedYear && selectedYear !== "all"
        ? Number(selectedYear)
        : undefined;

    const updated = saveCalendarEventsBatch(validEvents, yearToReplace);
    setEvents(updated);
    setImportOpen(false);
    setRawRows(null);
    setImportFileName("");
    setNotice(
      `Calendar updated from Excel (${validEvents.length} event${
        validEvents.length === 1 ? "" : "s"
      } imported${yearToReplace ? ` for ${yearToReplace}` : ""}).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-gray-200/70 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            Year Calendar
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Manage annual gradings, tournaments, training camps, and dojo holidays. Updates reflect live on the public calendar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/calendar"
            target="_blank"
            className="inline-flex items-center gap-1.5 bg-[#f4f6f8] hover:bg-gray-200/80 text-zinc-700 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-colors"
          >
            Public Calendar <FaExternalLinkAlt className="text-[10px]" />
          </Link>
          <button
            onClick={() =>
              exportCalendarToExcel(
                filteredEvents,
                selectedYear === "all" ? "All" : selectedYear
              )
            }
            className="inline-flex items-center gap-1.5 bg-[#f4f6f8] hover:bg-gray-200/80 text-zinc-700 px-3.5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
          >
            <FaDownload className="text-[10px]" /> Export Excel
          </button>
          {isChief && (
            <>
              <button
                onClick={() => {
                  setParseError("");
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 bg-[#101311] hover:bg-black text-white px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
              >
                <FaFileExcel className="text-dojo-green" /> Import Excel
              </button>
              <button
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 bg-dojo-green hover:bg-[#048436] text-white px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-colors"
              >
                <FaPlus className="text-[10px]" /> Add Event
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 bg-[#e3f7ea] border border-[#b9e8ca] text-[#047a32] px-5 py-3 rounded-2xl text-xs font-semibold">
          <span className="flex items-center gap-2">
            <FaCheckCircle /> {notice}
          </span>
          <button
            onClick={() => setNotice("")}
            className="hover:text-zinc-950 cursor-pointer"
          >
            <IoMdClose className="text-base" />
          </button>
        </div>
      )}

      {/* Year & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-200/70 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {availableYears.map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                selectedYear === yr
                  ? "bg-[#101311] text-white"
                  : "bg-[#f4f6f8] text-zinc-600 hover:bg-gray-200/70"
              }`}
            >
              {yr}
            </button>
          ))}
          <button
            onClick={() => setSelectedYear("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              selectedYear === "all"
                ? "bg-[#101311] text-white"
                : "bg-[#f4f6f8] text-zinc-600 hover:bg-gray-200/70"
            }`}
          >
            All Years
          </button>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 rounded-full bg-[#f4f6f8] border border-gray-200 text-xs font-semibold text-zinc-700 outline-none cursor-pointer"
        >
          <option value="all">All Categories ({filteredEvents.length})</option>
          {Object.entries(CATEGORY_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      {/* Month-by-Month Schedule */}
      {groupedByMonth.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/70 p-14 text-center text-sm text-zinc-400">
          No events scheduled for this filter. Click &ldquo;Add Event&rdquo; or &ldquo;Import Excel&rdquo; to build the calendar.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByMonth.map(([monthLabel, monthEvents]) => (
            <div
              key={monthLabel}
              className="bg-white rounded-3xl border border-gray-200/70 shadow-xs overflow-hidden"
            >
              <div className="px-6 py-3.5 bg-[#f8f9fb] border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-950 flex items-center gap-2">
                  <FaCalendarAlt className="text-dojo-green text-xs" />
                  {monthLabel}
                </h2>
                <span className="text-[11px] font-semibold text-zinc-400">
                  {monthEvents.length} event{monthEvents.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="divide-y divide-gray-100">
                {monthEvents.map((ev) => {
                  const dayNum = ev.date.split("-")[2];
                  const endDayNum = ev.end_date ? ev.end_date.split("-")[2] : null;
                  const meta = CATEGORY_META[ev.category] ?? CATEGORY_META.other;

                  return (
                    <div
                      key={ev.id}
                      className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#fafbfa] transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="h-12 min-w-12 px-2 rounded-2xl bg-[#101311] text-white flex flex-col items-center justify-center shrink-0">
                          <span className="text-sm font-bold leading-none">
                            {endDayNum ? `${dayNum}–${endDayNum}` : dayNum}
                          </span>
                          <span className="text-[9px] uppercase text-emerald-400 font-semibold mt-0.5">
                            {monthLabel.slice(0, 3)}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-zinc-950">
                              {ev.title}
                            </h3>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${meta.badge}`}
                            >
                              {meta.label}
                            </span>
                            {!ev.is_public && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-zinc-500">
                                Internal Only
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 mt-1">
                            <span className="flex items-center gap-1">
                              <FaMapMarkerAlt className="text-dojo-red text-[10px]" />
                              {ev.venue}
                            </span>
                            <span className="flex items-center gap-1">
                              <FaBuilding className="text-dojo-green text-[10px]" />
                              {ev.dojo_name}
                            </span>
                          </div>

                          {ev.description && (
                            <p className="text-xs text-zinc-400 mt-1">
                              {ev.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {isChief && (
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                          <button
                            onClick={() =>
                              setEvents(toggleCalendarEventPublic(ev.id))
                            }
                            title={
                              ev.is_public
                                ? "Visible on public calendar (click to hide)"
                                : "Hidden from public (click to publish)"
                            }
                            className={`p-2 rounded-xl transition-colors cursor-pointer ${
                              ev.is_public
                                ? "bg-[#e3f7ea] text-[#047a32]"
                                : "bg-gray-100 text-zinc-400"
                            }`}
                          >
                            {ev.is_public ? (
                              <FaEye className="text-xs" />
                            ) : (
                              <FaEyeSlash className="text-xs" />
                            )}
                          </button>
                          <button
                            onClick={() => openEditModal(ev)}
                            className="p-2 rounded-xl bg-gray-100 hover:bg-zinc-900 text-zinc-700 hover:text-white transition-colors cursor-pointer"
                            title="Edit Event"
                          >
                            <FaEdit className="text-xs" />
                          </button>
                          <button
                            onClick={() => handleDelete(ev)}
                            className="p-2 rounded-xl bg-red-50 hover:bg-dojo-red text-dojo-red hover:text-white transition-colors cursor-pointer"
                            title="Delete Event"
                          >
                            <FaTrash className="text-xs" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================== */}
      {/* ADD / EDIT CALENDAR EVENT MODAL            */}
      {/* ========================================== */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#101311] text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <FaCalendarAlt className="text-dojo-green" />
                {editingId ? "Edit Calendar Event" : "Add Calendar Event"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-lg" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEvent}
              className="p-6 space-y-4 overflow-y-auto text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Event Title *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. April Kyu Grading Examination"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Start Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={form.end_date || ""}
                    onChange={(e) =>
                      setForm({ ...form, end_date: e.target.value })
                    }
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as CalendarEventCategory,
                      })
                    }
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  >
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Target Dojo *
                  </label>
                  <select
                    value={form.dojo_name}
                    onChange={(e) =>
                      setForm({ ...form, dojo_name: e.target.value })
                    }
                    className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                  >
                    <option value="All Dojos">All Dojos</option>
                    {dojos.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Venue *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Hombo Dojo - Piliyandala"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Short event details for students & parents..."
                  value={form.description || ""}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full p-2.5 bg-[#f4f6f8] border border-gray-200 rounded-xl font-medium outline-none focus:border-dojo-green focus:bg-white"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 bg-[#f4f6f8] rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_public}
                  onChange={(e) =>
                    setForm({ ...form, is_public: e.target.checked })
                  }
                  className="h-4 w-4 accent-dojo-green"
                />
                <span className="text-xs font-semibold text-zinc-700">
                  Display publicly on `/calendar`
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-dojo-green hover:bg-[#048436] cursor-pointer"
                >
                  {editingId ? "Save Changes" : "Add Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* IMPORT / UPDATE CALENDAR FROM EXCEL MODAL  */}
      {/* ========================================== */}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#101311] text-white p-5 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <FaFileExcel className="text-dojo-green" /> Import / Update Year Calendar (Excel)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Upload a .xlsx, .xls, or .csv sheet to bulk add or update dojo calendar events.
                </p>
              </div>
              <button
                onClick={() => setImportOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-lg" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-sm">
              {/* Template Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#e3f7ea] border border-[#b9e8ca] rounded-2xl p-4">
                <div className="text-xs text-[#045c26]">
                  <p className="font-bold">Download Calendar Excel Template</p>
                  <p className="mt-0.5 opacity-85">
                    Columns: <strong>Title</strong>, <strong>Date</strong> (YYYY-MM-DD),{" "}
                    <strong>End Date</strong>, <strong>Category</strong>, <strong>Venue</strong>,{" "}
                    <strong>Dojo</strong>, <strong>Description</strong>, <strong>Public</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCalendarTemplate(
                      selectedYear === "all" ? 2027 : Number(selectedYear)
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 bg-[#047a32] hover:bg-[#036027] text-white px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                >
                  <FaDownload /> Template (.xlsx)
                </button>
              </div>

              {/* File Upload */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-dojo-green bg-[#f8f9fb] rounded-2xl p-6 text-center cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void handleExcelFile(f);
                  }}
                  className="hidden"
                />
                <FaUpload className="text-xl text-dojo-green mx-auto mb-2" />
                <p className="text-xs font-semibold text-zinc-900">
                  {importFileName
                    ? `Loaded: ${importFileName} (click to choose another)`
                    : "Click to upload Year Calendar Excel (.xlsx, .xls, .csv)"}
                </p>
              </div>

              {parseError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-dojo-red flex items-center gap-2">
                  <FaExclamationTriangle /> {parseError}
                </div>
              )}

              {/* Import Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-start gap-2.5 p-3 bg-[#f4f6f8] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={updateMatching}
                    onChange={(e) => setUpdateMatching(e.target.checked)}
                    className="h-4 w-4 accent-dojo-green mt-0.5"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-zinc-800">
                      Update matching events
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Overwrite existing event if same Date &amp; Title
                    </span>
                  </div>
                </label>

                {selectedYear !== "all" && (
                  <label className="flex items-start gap-2.5 p-3 bg-[#f4f6f8] rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={replaceSelectedYear}
                      onChange={(e) => setReplaceSelectedYear(e.target.checked)}
                      className="h-4 w-4 accent-dojo-red mt-0.5"
                    />
                    <div>
                      <span className="block text-xs font-semibold text-zinc-800">
                        Replace entire {selectedYear} calendar
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        Clears old {selectedYear} events before importing
                      </span>
                    </div>
                  </label>
                )}
              </div>

              {/* Preview Table */}
              {importPreview && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-center text-xs">
                    <div className="bg-[#e3f7ea] p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold uppercase text-[#047a32] block">
                        New Events
                      </span>
                      <strong className="text-lg text-[#047a32]">
                        {importPreview.createCount}
                      </strong>
                    </div>
                    <div className="bg-purple-50 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold uppercase text-purple-700 block">
                        Updates
                      </span>
                      <strong className="text-lg text-purple-700">
                        {importPreview.updateCount}
                      </strong>
                    </div>
                    <div className="bg-red-50 p-2.5 rounded-xl">
                      <span className="text-[10px] font-bold uppercase text-dojo-red block">
                        Errors
                      </span>
                      <strong className="text-lg text-dojo-red">
                        {importPreview.errorCount}
                      </strong>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-gray-50 sticky top-0 text-[10px] font-bold uppercase text-zinc-500 border-b border-gray-200">
                        <tr>
                          <th className="p-2.5">Row</th>
                          <th className="p-2.5">Date</th>
                          <th className="p-2.5">Title</th>
                          <th className="p-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {importPreview.rows.map((r) => (
                          <tr key={r.rowNumber}>
                            <td className="p-2.5 font-mono text-zinc-400">
                              #{r.rowNumber}
                            </td>
                            <td className="p-2.5 font-mono text-zinc-700">
                              {r.rawDate}
                            </td>
                            <td className="p-2.5 font-semibold text-zinc-900">
                              {r.rawTitle}
                            </td>
                            <td className="p-2.5">
                              {r.action === "create" && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e3f7ea] text-[#047a32]">
                                  <FaCheckCircle /> Ready
                                </span>
                              )}
                              {r.action === "update" && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                                  <FaSyncAlt /> Update
                                </span>
                              )}
                              {r.action === "error" && (
                                <span className="text-[10px] font-bold text-dojo-red">
                                  {r.error}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 bg-white border border-gray-200 hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!importPreview || importPreview.validCount === 0}
                onClick={handleConfirmExcelImport}
                className="px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-dojo-green hover:bg-[#048436] disabled:opacity-40 cursor-pointer"
              >
                Import {importPreview ? importPreview.validCount : 0} Event
                {importPreview && importPreview.validCount === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
