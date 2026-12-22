"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaPlus,
  FaAward,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaUserTie,
  FaGlobe,
  FaEyeSlash,
  FaEdit,
  FaTrash,
  FaUserPlus,
  FaCheck,
  FaStar,
  FaTimes,
  FaSearch,
  FaExternalLinkAlt,
  FaFileExcel,
  FaUsers,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import ImportCandidatesModal from "../components/ImportCandidatesModal";
import BulkAddCandidatesModal from "../components/BulkAddCandidatesModal";
import PlayerProfileModal from "../components/PlayerProfileModal";
import {
  DemoAdminUser,
  getDemoAdminUser,
  getGradingEvents,
  saveGradingEvent,
  deleteGradingEvent,
  togglePublishGrading,
  getGradingResults,
  saveGradingResult,
  saveGradingResultsBatch,
  deleteGradingResult,
  getPlayers,
  savePlayersBatch,
  getInstructors,
  isChiefInstructor,
} from "@/lib/adminStore";
import {
  BELT_RANKS,
  BeltRank,
  GradingEvent,
  GradingResult,
  GradingResultStatus,
  InstructorAccount,
  Player,
  SHOTOKAN_KATAS,
  formatGradingResultLabel,
  formatMarkToGradeLetter,
  getBeltBadgeStyle,
  getEventExaminers,
  getGradeLetterBadgeStyle,
  getGradingResultBadgeStyle,
  getNextBelt,
  getWGradeComponents,
  hasAnyWGrade,
  isBlackBelt,
  resolveEffectiveGradingResult,
} from "@/lib/types";

export default function AdminGradingsPage() {
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [events, setEvents] = useState<GradingEvent[]>([]);
  const [results, setResults] = useState<GradingResult[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const isChief = isChiefInstructor(currentUser);

  // Filters inside selected event
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");

  // Event Modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GradingEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title: "",
    grading_date: new Date().toISOString().split("T")[0],
    venue: "Hombo Dojo, Piliyandala",
    examiners: ["Shihan S C Herath (5th Dan)"],
    is_published: false,
  });

  // Candidate / Result Modal
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [bulkAddModalOpen, setBulkAddModalOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string>("");
  const [editingResult, setEditingResult] = useState<GradingResult | null>(null);
  const [viewingCandidate, setViewingCandidate] = useState<Player | null>(null);
  const [autoPromote, setAutoPromote] = useState(true);
  const [resultForm, setResultForm] = useState<{
    player_id: string;
    previous_belt: BeltRank;
    applied_belt: BeltRank;
    kihon: string;
    shitei_kata_name: string;
    shitei_kata: string;
    sentei_kata_name: string;
    sentei_kata: string;
    kumite: string;
    result: GradingResultStatus;
    awarded_belt: BeltRank;
    certificate_no: string;
    remarks: string;
  }>({
    player_id: "",
    previous_belt: "10th Kyu - White",
    applied_belt: "9th Kyu - Yellow",
    kihon: "",
    shitei_kata_name: "",
    shitei_kata: "",
    sentei_kata_name: "",
    sentei_kata: "",
    kumite: "",
    result: "pending",
    awarded_belt: "9th Kyu - Yellow",
    certificate_no: "",
    remarks: "",
  });

  useEffect(() => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;
    setCurrentUser(user);

    const evs = getGradingEvents();
    const allResults = getGradingResults();
    const allPlayers = getPlayers();

    setEvents(evs);
    setResults(
      chief
        ? allResults
        : branch
        ? allResults.filter((r) => r.dojo_name === branch)
        : []
    );
    setPlayers(
      chief
        ? allPlayers
        : branch
        ? allPlayers.filter((p) => p.dojo_name === branch)
        : []
    );
    setInstructors(getInstructors());
    if (evs.length > 0) {
      setSelectedEventId(evs[0].id);
    }
  }, []);

  const presetExaminers = instructors
    .filter((ins) => ins.status === "active")
    .map((ins) => {
      const shortRank = ins.rank.replace(/\s*Black Belt$/i, "").trim();
      return `${ins.name} (${shortRank})`;
    });

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;
  const eventResults = results.filter((r) => r.grading_event_id === selectedEventId);

  const filteredResults = eventResults.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.player_name.toLowerCase().includes(q) ||
      r.reg_no.toLowerCase().includes(q) ||
      r.dojo_name.toLowerCase().includes(q);
    const matchesStatus = resultFilter === "all" || r.result === resultFilter;
    return matchesSearch && matchesStatus;
  });

  // --- Event CRUD ---
  const openCreateEvent = () => {
    setEditingEvent(null);
    setEventForm({
      title: "",
      grading_date: new Date().toISOString().split("T")[0],
      venue: "Hombo Dojo, Piliyandala",
      examiners: ["Shihan S C Herath (5th Dan)"],
      is_published: false,
    });
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: GradingEvent) => {
    const existingExaminers = getEventExaminers(ev);
    setEditingEvent(ev);
    setEventForm({
      title: ev.title,
      grading_date: ev.grading_date,
      venue: ev.venue,
      examiners: existingExaminers.length > 0 ? existingExaminers : [""],
      is_published: ev.is_published,
    });
    setEventModalOpen(true);
  };

  const updateExaminerAt = (index: number, value: string) => {
    setEventForm((prev) => ({
      ...prev,
      examiners: prev.examiners.map((ex, i) => (i === index ? value : ex)),
    }));
  };

  const addExaminerField = () => {
    setEventForm((prev) => ({
      ...prev,
      examiners: [...prev.examiners, ""],
    }));
  };

  const removeExaminerAt = (index: number) => {
    setEventForm((prev) => {
      if (prev.examiners.length <= 1) return prev;
      return {
        ...prev,
        examiners: prev.examiners.filter((_, i) => i !== index),
      };
    });
  };

  const quickAddExaminer = (label: string) => {
    setEventForm((prev) => {
      const normalized = label.trim().toLowerCase();
      if (prev.examiners.some((ex) => ex.trim().toLowerCase() === normalized)) {
        return prev;
      }
      const emptyIdx = prev.examiners.findIndex((ex) => ex.trim() === "");
      if (emptyIdx !== -1) {
        return {
          ...prev,
          examiners: prev.examiners.map((ex, i) => (i === emptyIdx ? label : ex)),
        };
      }
      return {
        ...prev,
        examiners: [...prev.examiners, label],
      };
    });
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedExaminers = eventForm.examiners
      .map((ex) => ex.trim())
      .filter(Boolean);
    if (cleanedExaminers.length === 0) {
      alert("Please add at least one examiner.");
      return;
    }

    const payload: GradingEvent = {
      id: editingEvent ? editingEvent.id : `gr-${Date.now()}`,
      title: eventForm.title.trim(),
      grading_date: eventForm.grading_date,
      venue: eventForm.venue.trim(),
      examiner: cleanedExaminers.join(", "),
      examiners: cleanedExaminers,
      is_published: eventForm.is_published,
      created_at: editingEvent ? editingEvent.created_at : new Date().toISOString(),
    };
    const updated = saveGradingEvent(payload);
    setEvents(updated);
    setSelectedEventId(payload.id);
    setEventModalOpen(false);
  };

  const handleDeleteEvent = (ev: GradingEvent) => {
    if (
      confirm(
        `Delete grading event "${ev.title}" and all its candidate results?`
      )
    ) {
      const updated = deleteGradingEvent(ev.id);
      setEvents(updated);
      setResults(getGradingResults());
      if (selectedEventId === ev.id) {
        setSelectedEventId(updated[0]?.id ?? "");
      }
    }
  };

  const handleTogglePublish = (evId: string) => {
    const updated = togglePublishGrading(evId);
    setEvents(updated);
  };

  // --- Candidate / Result CRUD ---
  const existingPlayerIds = new Set(eventResults.map((r) => r.player_id));
  const availablePlayers = players.filter(
    (p) => p.status === "active" && !existingPlayerIds.has(p.id)
  );

  const generateCertNo = (belt?: BeltRank) => {
    if (belt && isBlackBelt(belt)) return "";
    if (!selectedEvent) return "";
    const parts = selectedEvent.grading_date.split("-");
    const ym = parts.length >= 2 ? `${parts[0]}-${parts[1]}` : "2026-01";
    const nextNum = eventResults.length + 1;
    return `SWK-${ym}-${String(nextNum).padStart(3, "0")}`;
  };

  const openAddCandidate = () => {
    if (availablePlayers.length === 0) {
      alert("All active players are already added to this grading event!");
      return;
    }
    const first = availablePlayers[0];
    const nextBelt = getNextBelt(first.current_belt);
    setEditingResult(null);
    setAutoPromote(true);
    setResultForm({
      player_id: first.id,
      previous_belt: first.current_belt,
      applied_belt: nextBelt,
      kihon: "",
      shitei_kata_name: "",
      shitei_kata: "",
      sentei_kata_name: "",
      sentei_kata: "",
      kumite: "",
      result: "pending",
      awarded_belt: nextBelt,
      certificate_no: "",
      remarks: "",
    });
    setResultModalOpen(true);
  };

  const openEditResult = (res: GradingResult) => {
    setEditingResult(res);
    setAutoPromote(true);
    setResultForm({
      player_id: res.player_id,
      previous_belt: res.previous_belt,
      applied_belt: res.applied_belt,
      kihon: res.kihon || "",
      shitei_kata_name: res.shitei_kata_name || "",
      shitei_kata: res.shitei_kata || "",
      sentei_kata_name: res.sentei_kata_name || "",
      sentei_kata: res.sentei_kata || "",
      kumite: res.kumite || "",
      result: res.result,
      awarded_belt: res.awarded_belt,
      certificate_no: res.certificate_no,
      remarks: res.remarks || "",
    });
    setResultModalOpen(true);
  };

  const handlePlayerSelectionChange = (playerId: string) => {
    const p = players.find((pl) => pl.id === playerId);
    if (!p) return;
    const next = getNextBelt(p.current_belt);
    setResultForm((prev) => ({
      ...prev,
      player_id: p.id,
      previous_belt: p.current_belt,
      applied_belt: next,
      awarded_belt: next,
    }));
  };

  const handleResultStatusFormChange = (newStatus: GradingResultStatus) => {
    setResultForm((prev) => {
      const effectiveStatus: GradingResultStatus =
        newStatus === "pass" && hasAnyWGrade(prev)
          ? "provisional_pass"
          : newStatus;
      const isPassing =
        effectiveStatus === "pass" || effectiveStatus === "provisional_pass";
      return {
        ...prev,
        result: effectiveStatus,
        awarded_belt: isPassing ? prev.applied_belt : prev.previous_belt,
        certificate_no:
          isPassing && !prev.certificate_no
            ? generateCertNo(prev.applied_belt)
            : prev.certificate_no,
      };
    });
  };

  const updateScoreField = (
    field: "kihon" | "kumite" | "shitei_kata" | "sentei_kata",
    value: string
  ) => {
    setResultForm((prev) => {
      const next = { ...prev, [field]: value };
      if (next.result === "pass" && hasAnyWGrade(next)) {
        next.result = "provisional_pass";
      }
      return next;
    });
  };

  const handleSaveResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    const player = players.find((p) => p.id === resultForm.player_id);
    if (!player) return;

    const effectiveResult = resolveEffectiveGradingResult({
      result: resultForm.result,
      kihon: resultForm.kihon.trim() || undefined,
      shitei_kata: resultForm.shitei_kata.trim() || undefined,
      sentei_kata: resultForm.sentei_kata.trim() || undefined,
      kumite: resultForm.kumite.trim() || undefined,
    });

    const payload: GradingResult = {
      id: editingResult ? editingResult.id : `res-${Date.now()}`,
      grading_event_id: selectedEvent.id,
      player_id: player.id,
      reg_no: player.reg_no,
      player_name: player.full_name,
      dojo_name: player.dojo_name,
      previous_belt: resultForm.previous_belt,
      applied_belt: resultForm.applied_belt,
      kihon: resultForm.kihon.trim() || undefined,
      shitei_kata_name: resultForm.shitei_kata_name.trim() || undefined,
      shitei_kata: resultForm.shitei_kata.trim() || undefined,
      sentei_kata_name: resultForm.sentei_kata_name.trim() || undefined,
      sentei_kata: resultForm.sentei_kata.trim() || undefined,
      kumite: resultForm.kumite.trim() || undefined,
      result: effectiveResult,
      awarded_belt:
        effectiveResult === "pass" || effectiveResult === "provisional_pass"
          ? resultForm.awarded_belt
          : resultForm.previous_belt,
      certificate_no: resultForm.certificate_no.trim(),
      remarks: resultForm.remarks.trim() || undefined,
    };

    const updated = saveGradingResult(payload, autoPromote);
    setResults(updated);
    setPlayers(getPlayers()); // Reflect auto-promoted belt
    setResultModalOpen(false);
  };

  const quickMarkResult = (res: GradingResult, status: GradingResultStatus) => {
    const effectiveStatus: GradingResultStatus =
      status === "pass" && hasAnyWGrade(res) ? "provisional_pass" : status;
    const isPassing =
      effectiveStatus === "pass" || effectiveStatus === "provisional_pass";
    const updated = saveGradingResult(
      {
        ...res,
        result: effectiveStatus,
        awarded_belt: isPassing ? res.applied_belt : res.previous_belt,
        certificate_no:
          isPassing && !res.certificate_no
            ? generateCertNo(res.applied_belt)
            : res.certificate_no,
      },
      true
    );
    setResults(updated);
    setPlayers(getPlayers());
  };

  const handleDeleteResult = (res: GradingResult) => {
    if (confirm(`Remove ${res.player_name} from this grading event?`)) {
      const updated = deleteGradingResult(res.id);
      setResults(updated);
    }
  };

  const handleOpenCandidateProfile = (res: GradingResult) => {
    const allPlayers = getPlayers();
    const matched =
      allPlayers.find((p) => p.id === res.player_id) ??
      allPlayers.find(
        (p) => p.reg_no.toUpperCase() === res.reg_no.toUpperCase()
      );
    if (matched) {
      setViewingCandidate(matched);
      return;
    }
    setViewingCandidate({
      id: res.player_id,
      reg_no: res.reg_no,
      full_name: res.player_name,
      dob: "",
      gender: "Male",
      phone: "",
      dojo_id: 1,
      dojo_name: res.dojo_name,
      sensei_name: "—",
      current_belt: res.awarded_belt || res.previous_belt,
      joined_date: "",
      status: "active",
    });
  };

  const handleExcelImportConfirm = ({
    newPlayers,
    resultsToSave,
    autoPromote: shouldAutoPromote,
  }: {
    newPlayers: Player[];
    resultsToSave: GradingResult[];
    autoPromote: boolean;
  }) => {
    if (newPlayers.length > 0) {
      savePlayersBatch(newPlayers);
    }
    const updatedResults = saveGradingResultsBatch(resultsToSave, shouldAutoPromote);
    setResults(updatedResults);
    setPlayers(getPlayers());
    setImportModalOpen(false);
    setImportNotice(
      `Imported ${resultsToSave.length} candidate${
        resultsToSave.length === 1 ? "" : "s"
      }${
        newPlayers.length > 0
          ? ` (${newPlayers.length} new player${
              newPlayers.length === 1 ? "" : "s"
            } registered)`
          : ""
      }.`
    );
  };

  const handleBulkAddCandidatesConfirm = (resultsToSave: GradingResult[]) => {
    if (resultsToSave.length === 0) return;
    const updatedResults = saveGradingResultsBatch(resultsToSave, false);
    setResults(updatedResults);
    setBulkAddModalOpen(false);
    setImportNotice(
      `Added ${resultsToSave.length} candidate${
        resultsToSave.length === 1 ? "" : "s"
      } from Members list and synced to database.`
    );
  };

  // Summary counts for selected event
  const passedCount = eventResults.filter((r) => r.result === "pass").length;
  const provisionalCount = eventResults.filter(
    (r) => r.result === "provisional_pass"
  ).length;
  const pendingCount = eventResults.filter((r) => r.result === "pending").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-zinc-950 uppercase italic tracking-tight">
            Grading Events & <span className="text-dojo-red">Results</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Create belt examinations, grade candidates, auto-promote belts, and publish results.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/results"
            target="_blank"
            className="inline-flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-zinc-800 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Public Portal <FaExternalLinkAlt className="text-[10px]" />
          </Link>
          {isChief && (
            <button
              onClick={openCreateEvent}
              className="inline-flex items-center gap-2 bg-dojo-red hover:bg-red-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
            >
              <FaPlus /> New Grading Event
            </button>
          )}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Grading Events List */}
        <div className="lg:col-span-4 space-y-3">
          <h2 className="text-xs font-black uppercase tracking-widest text-gray-400 px-1">
            Examinations ({events.length})
          </h2>

          {events.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-gray-100 text-center text-sm text-gray-400">
              No grading events yet. Create your first one!
            </div>
          ) : (
            events.map((ev) => {
              const isSelected = ev.id === selectedEventId;
              const count = results.filter((r) => r.grading_event_id === ev.id).length;
              return (
                <div
                  key={ev.id}
                  onClick={() => {
                    setSelectedEventId(ev.id);
                    setImportNotice("");
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-dojo-black text-white border-dojo-black shadow-lg"
                      : "bg-white text-zinc-900 border-gray-100 hover:border-gray-300 shadow-sm"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-black text-sm leading-snug">{ev.title}</h3>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        ev.is_published
                          ? "bg-dojo-green text-white"
                          : isSelected
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {ev.is_published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <div
                    className={`mt-2.5 space-y-1 text-[11px] ${
                      isSelected ? "text-zinc-300" : "text-gray-500"
                    }`}
                  >
                    <p className="flex items-center gap-1.5">
                      <FaCalendarAlt className="text-dojo-green text-[10px]" />
                      {ev.grading_date} • {count} candidates
                    </p>
                    <p className="flex items-center gap-1.5 truncate">
                      <FaMapMarkerAlt className="text-dojo-red text-[10px]" />
                      {ev.venue}
                    </p>
                  </div>

                  {isChief && (
                    <div
                      className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => handleTogglePublish(ev.id)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                          ev.is_published
                            ? isSelected
                              ? "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            : "bg-dojo-green text-white hover:bg-green-700"
                        }`}
                      >
                        {ev.is_published ? (
                          <>
                            <FaEyeSlash /> Unpublish
                          </>
                        ) : (
                          <>
                            <FaGlobe /> Publish Live
                          </>
                        )}
                      </button>

                      <div className="flex gap-1">
                        <button
                          onClick={() => openEditEvent(ev)}
                          title="Edit Event"
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isSelected
                              ? "bg-zinc-800 text-zinc-300 hover:text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          <FaEdit className="text-xs" />
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(ev)}
                          title="Delete Event"
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isSelected
                              ? "bg-zinc-800 text-red-400 hover:bg-red-600 hover:text-white"
                              : "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"
                          }`}
                        >
                          <FaTrash className="text-xs" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected Grading Sheet */}
        <div className="lg:col-span-8 space-y-4">
          {!selectedEvent ? (
            <div className="bg-white p-16 rounded-2xl border border-gray-100 text-center text-gray-400 font-medium">
              Select or create a grading event to manage candidate results.
            </div>
          ) : (
            <>
              {/* Selected Event Banner */}
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-black text-zinc-950 uppercase italic">
                        {selectedEvent.title}
                      </h2>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                          selectedEvent.is_published
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {selectedEvent.is_published
                          ? "Visible on Public Portal"
                          : "Draft (Hidden from Public)"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mt-1.5">
                      <span className="flex items-center gap-1">
                        <FaCalendarAlt className="text-dojo-green" />{" "}
                        {selectedEvent.grading_date}
                      </span>
                      <span className="flex items-center gap-1">
                        <FaMapMarkerAlt className="text-dojo-red" />{" "}
                        {selectedEvent.venue}
                      </span>
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <FaUserTie className="text-zinc-700 shrink-0" />
                        {getEventExaminers(selectedEvent).map((ex, idx) => (
                          <span
                            key={`${ex}-${idx}`}
                            className="bg-gray-100 text-zinc-700 px-2 py-0.5 rounded-md font-semibold text-[11px]"
                          >
                            {idx === 0 && getEventExaminers(selectedEvent).length > 1
                              ? `Chief: ${ex}`
                              : ex}
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>

                  {isChief && (
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                      <button
                        onClick={() => {
                          setImportNotice("");
                          setBulkAddModalOpen(true);
                        }}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-[#047a32] border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        <FaUsers /> Bulk Add Members
                      </button>
                      <button
                        onClick={() => {
                          setImportNotice("");
                          setImportModalOpen(true);
                        }}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        <FaFileExcel className="text-dojo-green" /> Import Excel
                      </button>
                      <button
                        onClick={openAddCandidate}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        <FaUserPlus /> Add Candidate
                      </button>
                    </div>
                  )}
                </div>

                {importNotice && (
                  <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-bold">
                    <span>{importNotice}</span>
                    <button
                      onClick={() => setImportNotice("")}
                      className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
                    >
                      <IoMdClose className="text-base" />
                    </button>
                  </div>
                )}

                {/* Mini Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-100">
                  <div className="bg-gray-50 p-3 rounded-xl">
                    <p className="text-[10px] font-bold uppercase text-gray-400">
                      Candidates
                    </p>
                    <p className="text-xl font-black text-zinc-950">
                      {eventResults.length}
                    </p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-xl">
                    <p className="text-[10px] font-bold uppercase text-green-600">
                      Passed
                    </p>
                    <p className="text-xl font-black text-green-700">
                      {passedCount}
                    </p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-xl">
                    <p className="text-[10px] font-bold uppercase text-blue-600">
                      Provisional Pass
                    </p>
                    <p className="text-xl font-black text-blue-700">
                      {provisionalCount}
                    </p>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl">
                    <p className="text-[10px] font-bold uppercase text-amber-600">
                      Pending
                    </p>
                    <p className="text-xl font-black text-amber-700">
                      {pendingCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3 bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm">
                <div className="relative flex-1">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                  <input
                    type="text"
                    placeholder="Search candidate name, Membership No, or dojo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:border-zinc-900"
                  />
                </div>
                <select
                  value={resultFilter}
                  onChange={(e) => setResultFilter(e.target.value)}
                  className="p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-zinc-900"
                >
                  <option value="all">All Results</option>
                  <option value="pass">Pass</option>
                  <option value="provisional_pass">Provisional Pass</option>
                  <option value="fail">Fail</option>
                  <option value="absent">Absent</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              {/* Candidates Results Table / Mobile Cards */}
              {filteredResults.length === 0 ? (
                <div className="bg-white p-14 rounded-2xl border border-gray-100 text-center text-gray-400 text-sm font-medium">
                  {isChief
                    ? 'No candidates found. Click "Add Candidate" or "Import Excel" to enroll players.'
                    : `No candidates from ${currentUser?.dojo_name || "your branch"} found in this grading event.`}
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500 border-b border-gray-100">
                            <th className="p-3.5">Name</th>
                            <th className="p-3.5 text-center">Kihon</th>
                            <th className="p-3.5 text-center">Shitei Kata</th>
                            <th className="p-3.5 text-center">Sentei Kata</th>
                            <th className="p-3.5 text-center">Kumite</th>
                            <th className="p-3.5">Result</th>
                            {isChief && (
                              <th className="p-3.5 text-center">Actions</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm">
                          {filteredResults.map((res) => (
                            <tr
                              key={res.id}
                              onClick={() => handleOpenCandidateProfile(res)}
                              className="hover:bg-gray-50/90 cursor-pointer transition-colors"
                            >
                              <td className="p-3.5">
                                <div className="font-bold text-zinc-900 hover:text-dojo-green hover:underline">
                                  {res.player_name}
                                </div>
                                <div className="text-[11px] text-gray-500 font-mono">
                                  {res.reg_no} •{" "}
                                  <span className="font-sans">{res.dojo_name}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="text-[10px] text-gray-400">
                                    {res.previous_belt} →
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getBeltBadgeStyle(
                                      res.applied_belt
                                    )}`}
                                  >
                                    {res.applied_belt}
                                  </span>
                                </div>
                                {res.certificate_no && (
                                  <div className="text-[10px] font-mono text-dojo-green font-bold mt-0.5">
                                    Cert: {res.certificate_no}
                                  </div>
                                )}
                              </td>

                              <td className="p-3.5 text-center font-mono text-xs font-bold text-zinc-800">
                                {res.kihon ? (
                                  <span className="inline-flex items-center gap-1">
                                    <span>{res.kihon}</span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black ${getGradeLetterBadgeStyle(
                                        formatMarkToGradeLetter(res.kihon)
                                      )}`}
                                    >
                                      {formatMarkToGradeLetter(res.kihon)}
                                    </span>
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>
                              <td className="p-3.5 text-center">
                                {res.shitei_kata ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-zinc-800">
                                    <span>{res.shitei_kata}</span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black ${getGradeLetterBadgeStyle(
                                        formatMarkToGradeLetter(res.shitei_kata)
                                      )}`}
                                    >
                                      {formatMarkToGradeLetter(res.shitei_kata)}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="font-mono text-xs font-bold text-zinc-800 block">
                                    —
                                  </span>
                                )}
                                {res.shitei_kata_name && (
                                  <span className="text-[10px] text-gray-500 font-medium block mt-0.5">
                                    {res.shitei_kata_name}
                                  </span>
                                )}
                              </td>
                              <td className="p-3.5 text-center">
                                {res.sentei_kata ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-zinc-800">
                                    <span>{res.sentei_kata}</span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black ${getGradeLetterBadgeStyle(
                                        formatMarkToGradeLetter(res.sentei_kata)
                                      )}`}
                                    >
                                      {formatMarkToGradeLetter(res.sentei_kata)}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="font-mono text-xs font-bold text-zinc-800 block">
                                    —
                                  </span>
                                )}
                                {res.sentei_kata_name && (
                                  <span className="text-[10px] text-gray-500 font-medium block mt-0.5">
                                    {res.sentei_kata_name}
                                  </span>
                                )}
                              </td>
                              <td className="p-3.5 text-center font-mono text-xs font-bold text-zinc-800">
                                {res.kumite ? (
                                  <span className="inline-flex items-center gap-1">
                                    <span>{res.kumite}</span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black ${getGradeLetterBadgeStyle(
                                        formatMarkToGradeLetter(res.kumite)
                                      )}`}
                                    >
                                      {formatMarkToGradeLetter(res.kumite)}
                                    </span>
                                  </span>
                                ) : (
                                  "—"
                                )}
                              </td>

                              <td className="p-3.5">
                                <span
                                  className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full whitespace-nowrap ${getGradingResultBadgeStyle(
                                    res.result
                                  )}`}
                                >
                                  {formatGradingResultLabel(res.result)}
                                </span>
                              </td>

                              {isChief && (
                                <td
                                  className="p-3.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      onClick={() => quickMarkResult(res, "pass")}
                                      title="Mark Pass (Auto-promote belt)"
                                      className="p-2 bg-green-50 text-green-600 hover:bg-green-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <FaCheck className="text-xs" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        quickMarkResult(res, "provisional_pass")
                                      }
                                      title="Mark Provisional Pass"
                                      className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <FaStar className="text-xs" />
                                    </button>
                                    <button
                                      onClick={() => quickMarkResult(res, "fail")}
                                      title="Mark Fail"
                                      className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <FaTimes className="text-xs" />
                                    </button>
                                    <button
                                      onClick={() => openEditResult(res)}
                                      title="Edit Scores, Result & Certificate"
                                      className="p-2 bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <FaEdit className="text-xs" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteResult(res)}
                                      title="Remove Candidate"
                                      className="p-2 bg-gray-50 text-gray-400 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                    >
                                      <FaTrash className="text-xs" />
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredResults.map((res) => (
                      <div
                        key={res.id}
                        onClick={() => handleOpenCandidateProfile(res)}
                        className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3 cursor-pointer active:scale-[0.99] transition-transform"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-900 text-sm hover:text-dojo-green">
                              {res.player_name}
                            </p>
                            <p className="text-[11px] text-gray-500 font-mono">
                              {res.reg_no} •{" "}
                              <span className="font-sans">{res.dojo_name}</span>
                            </p>
                            {res.certificate_no && (
                              <p className="text-[10px] font-mono text-dojo-green font-bold mt-0.5">
                                Cert: {res.certificate_no}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 ${getGradingResultBadgeStyle(
                              res.result
                            )}`}
                          >
                            {formatGradingResultLabel(res.result)}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-gray-500">
                            From: <strong className="text-zinc-700">{res.previous_belt}</strong>
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getBeltBadgeStyle(
                              res.applied_belt
                            )}`}
                          >
                            Target: {res.applied_belt}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#f8f9fb] border border-gray-100 rounded-xl p-2 text-center">
                          <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                            <span className="block text-[9px] font-bold uppercase text-gray-400">
                              Kihon
                            </span>
                            <span className="font-mono text-xs font-bold text-zinc-900">
                              {res.kihon || "—"}
                            </span>
                          </div>
                          <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                            <span className="block text-[9px] font-bold uppercase text-gray-400">
                              Shitei Kata
                            </span>
                            <span className="font-mono text-xs font-bold text-zinc-900 block">
                              {res.shitei_kata || "—"}
                            </span>
                            {res.shitei_kata_name && (
                              <span className="text-[9px] text-gray-500 block truncate">
                                {res.shitei_kata_name}
                              </span>
                            )}
                          </div>
                          <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                            <span className="block text-[9px] font-bold uppercase text-gray-400">
                              Sentei Kata
                            </span>
                            <span className="font-mono text-xs font-bold text-zinc-900 block">
                              {res.sentei_kata || "—"}
                            </span>
                            {res.sentei_kata_name && (
                              <span className="text-[9px] text-gray-500 block truncate">
                                {res.sentei_kata_name}
                              </span>
                            )}
                          </div>
                          <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                            <span className="block text-[9px] font-bold uppercase text-gray-400">
                              Kumite
                            </span>
                            <span className="font-mono text-xs font-bold text-zinc-900">
                              {res.kumite || "—"}
                            </span>
                          </div>
                        </div>

                        {isChief && (
                          <div
                            className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => quickMarkResult(res, "pass")}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <FaCheck className="text-[10px]" /> Pass
                            </button>
                            <button
                              onClick={() =>
                                quickMarkResult(res, "provisional_pass")
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <FaStar className="text-[10px]" /> Prov. Pass
                            </button>
                            <button
                              onClick={() => quickMarkResult(res, "fail")}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                            >
                              <FaTimes className="text-[10px]" /> Fail
                            </button>
                            <button
                              onClick={() => openEditResult(res)}
                              title="Edit Remarks & Certificate"
                              className="p-2.5 bg-gray-100 text-gray-700 hover:bg-zinc-900 hover:text-white rounded-xl transition-colors cursor-pointer"
                            >
                              <FaEdit className="text-xs" />
                            </button>
                            <button
                              onClick={() => handleDeleteResult(res)}
                              title="Remove Candidate"
                              className="p-2.5 bg-gray-50 text-gray-400 hover:bg-red-600 hover:text-white rounded-xl transition-colors cursor-pointer"
                            >
                              <FaTrash className="text-xs" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* CREATE / EDIT GRADING EVENT MODAL          */}
      {/* ========================================== */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center shrink-0">
              <h2 className="text-lg font-black uppercase italic flex items-center gap-2">
                <FaAward className="text-dojo-red" />
                {editingEvent ? "Edit" : "Create"} Grading Event
              </h2>
              <button
                onClick={() => setEventModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEvent}
              className="p-6 space-y-4 text-sm overflow-y-auto"
            >
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Event Title *
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 2026 December Kyu & Dan Grading"
                  value={eventForm.title}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, title: e.target.value })
                  }
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Examination Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={eventForm.grading_date}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, grading_date: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Venue *
                  </label>
                  <input
                    required
                    type="text"
                    value={eventForm.venue}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, venue: e.target.value })
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              {/* Examiners Panel (Supports 1 or more examiners) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase">
                    Examiners Panel ({eventForm.examiners.length}) *
                  </label>
                  <button
                    type="button"
                    onClick={addExaminerField}
                    className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-dojo-green hover:text-green-700 cursor-pointer"
                  >
                    <FaPlus className="text-[9px]" /> Add Examiner
                  </button>
                </div>

                <div className="space-y-2">
                  {eventForm.examiners.map((examinerName, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase text-gray-400 w-12 shrink-0">
                        {idx === 0 ? "Chief" : `#${idx + 1}`}
                      </span>
                      <input
                        required={idx === 0}
                        type="text"
                        placeholder={
                          idx === 0
                            ? "e.g. Shihan S C Herath (5th Dan)"
                            : "Additional examiner name & rank"
                        }
                        value={examinerName}
                        onChange={(e) => updateExaminerAt(idx, e.target.value)}
                        className="flex-1 p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                      />
                      {eventForm.examiners.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeExaminerAt(idx)}
                          title="Remove Examiner"
                          className="p-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                          <FaTimes className="text-xs" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Quick-add dojo senseis */}
                <div className="pt-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Quick Add Instructor:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {presetExaminers.map((preset) => {
                      const alreadyAdded = eventForm.examiners.some(
                        (ex) => ex.trim().toLowerCase() === preset.toLowerCase()
                      );
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => quickAddExaminer(preset)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                            alreadyAdded
                              ? "bg-green-50 border-green-200 text-green-700 cursor-default"
                              : "bg-white border-gray-200 text-zinc-700 hover:border-zinc-900 hover:bg-gray-50 cursor-pointer"
                          }`}
                        >
                          {alreadyAdded ? "✓ " : "+ "}
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 bg-gray-50 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={eventForm.is_published}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, is_published: e.target.checked })
                  }
                  className="h-4 w-4 accent-dojo-green"
                />
                <span className="text-xs font-bold text-zinc-700">
                  Publish results publicly on `/results` immediately
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-red hover:bg-red-700 cursor-pointer"
                >
                  {editingEvent ? "Save Changes" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* ADD / EDIT CANDIDATE RESULT MODAL          */}
      {/* ========================================== */}
      {resultModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-dojo-black text-white p-5 flex justify-between items-center">
              <h2 className="text-lg font-black uppercase italic">
                {editingResult ? "Update Candidate" : "Add Candidate"}{" "}
                <span className="text-dojo-green">Result</span>
              </h2>
              <button
                onClick={() => setResultModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
              >
                <IoMdClose className="text-xl" />
              </button>
            </div>

            <form
              onSubmit={handleSaveResult}
              className="p-6 space-y-4 overflow-y-auto text-sm"
            >
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Player *
                </label>
                {editingResult ? (
                  <div className="p-3 bg-gray-100 rounded-xl font-bold text-zinc-900">
                    {editingResult.player_name}{" "}
                    <span className="font-mono text-xs text-gray-500">
                      ({editingResult.reg_no})
                    </span>
                  </div>
                ) : (
                  <select
                    required
                    value={resultForm.player_id}
                    onChange={(e) => handlePlayerSelectionChange(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900"
                  >
                    {availablePlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.reg_no} — {p.full_name} ({p.current_belt})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Previous Belt
                  </label>
                  <select
                    value={resultForm.previous_belt}
                    onChange={(e) =>
                      setResultForm({
                        ...resultForm,
                        previous_belt: e.target.value as BeltRank,
                      })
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
                    Applied Belt *
                  </label>
                  <select
                    value={resultForm.applied_belt}
                    onChange={(e) =>
                      setResultForm({
                        ...resultForm,
                        applied_belt: e.target.value as BeltRank,
                        awarded_belt: e.target.value as BeltRank,
                      })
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
                    Examination Result *
                  </label>
                  <select
                    value={resultForm.result}
                    onChange={(e) =>
                      handleResultStatusFormChange(
                        e.target.value as GradingResultStatus
                      )
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold outline-none focus:border-zinc-900"
                  >
                    <option value="pass">Pass</option>
                    <option value="provisional_pass">Provisional Pass</option>
                    <option value="fail">Fail</option>
                    <option value="absent">Absent</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    Awarded Belt
                  </label>
                  <select
                    value={resultForm.awarded_belt}
                    onChange={(e) =>
                      setResultForm({
                        ...resultForm,
                        awarded_belt: e.target.value as BeltRank,
                      })
                    }
                    disabled={
                      resultForm.result === "fail" ||
                      resultForm.result === "absent"
                    }
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-semibold outline-none focus:border-zinc-900 disabled:opacity-50"
                  >
                    {BELT_RANKS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Grading Evaluation Scores & Shotokan Kata Selection */}
              <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3.5 space-y-3">
                <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Grading Assessment (Kihon • Kata • Kumite)
                </p>

                {/* Kihon & Kumite */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Kihon Score / Result
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 85 / Pass"
                      value={resultForm.kihon}
                      onChange={(e) =>
                        updateScoreField("kihon", e.target.value)
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-bold outline-none focus:border-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Kumite Score / Result
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 86 / Pass"
                      value={resultForm.kumite}
                      onChange={(e) =>
                        updateScoreField("kumite", e.target.value)
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-bold outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                {/* Shitei Kata: Kata Select + Score */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-gray-200/70">
                  <div className="sm:col-span-7">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Shitei Kata (Shotokan Kata)
                    </label>
                    <select
                      value={resultForm.shitei_kata_name}
                      onChange={(e) =>
                        setResultForm({
                          ...resultForm,
                          shitei_kata_name: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none focus:border-zinc-900"
                    >
                      <option value="">— Select Shitei Kata —</option>
                      {SHOTOKAN_KATAS.map((kata) => (
                        <option key={kata} value={kata}>
                          {kata}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Shitei Result / Marks
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 88 / Pass"
                      value={resultForm.shitei_kata}
                      onChange={(e) =>
                        updateScoreField("shitei_kata", e.target.value)
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-bold outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                {/* Sentei Kata: Kata Select + Score */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-gray-200/70">
                  <div className="sm:col-span-7">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Sentei Kata (Shotokan Kata)
                    </label>
                    <select
                      value={resultForm.sentei_kata_name}
                      onChange={(e) =>
                        setResultForm({
                          ...resultForm,
                          sentei_kata_name: e.target.value,
                        })
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold outline-none focus:border-zinc-900"
                    >
                      <option value="">— Select Sentei Kata / N/A —</option>
                      {SHOTOKAN_KATAS.map((kata) => (
                        <option key={kata} value={kata}>
                          {kata}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                      Sentei Result / Marks
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 84 / —"
                      value={resultForm.sentei_kata}
                      onChange={(e) =>
                        updateScoreField("sentei_kata", e.target.value)
                      }
                      className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono text-xs font-bold outline-none focus:border-zinc-900"
                    />
                  </div>
                </div>

                {getWGradeComponents(resultForm).length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-[11px] text-blue-900 font-semibold">
                    <strong>W Grade Detected</strong> (
                    {getWGradeComponents(resultForm).join(", ")}) — Result is
                    automatically set to <strong>PROVISIONAL PASS</strong>{" "}
                    (candidate must re-sit the grading next year).
                  </div>
                )}
              </div>

              <div
                className={
                  isBlackBelt(resultForm.applied_belt) ||
                  isBlackBelt(resultForm.awarded_belt)
                    ? "bg-zinc-950 text-white p-3.5 rounded-xl border border-zinc-800 space-y-1.5"
                    : ""
                }
              >
                <label
                  className={`block text-[11px] font-bold uppercase mb-1 ${
                    isBlackBelt(resultForm.applied_belt) ||
                    isBlackBelt(resultForm.awarded_belt)
                      ? "text-amber-400"
                      : "text-gray-500"
                  }`}
                >
                  {isBlackBelt(resultForm.applied_belt) ||
                  isBlackBelt(resultForm.awarded_belt)
                    ? "Black Belt Certificate Registration Number *"
                    : "Certificate Number"}
                </label>
                <input
                  type="text"
                  placeholder={
                    isBlackBelt(resultForm.applied_belt) ||
                    isBlackBelt(resultForm.awarded_belt)
                      ? "e.g. JKS-DAN-0001"
                      : "e.g. SWK-2026-08-005"
                  }
                  value={resultForm.certificate_no}
                  onChange={(e) =>
                    setResultForm({ ...resultForm, certificate_no: e.target.value })
                  }
                  className={`w-full p-2.5 rounded-xl font-mono font-bold outline-none ${
                    isBlackBelt(resultForm.applied_belt) ||
                    isBlackBelt(resultForm.awarded_belt)
                      ? "bg-zinc-900 border border-zinc-700 text-amber-300 placeholder:text-zinc-500 focus:border-amber-400"
                      : "bg-gray-50 border border-gray-200 focus:border-zinc-900"
                  }`}
                />
                {(isBlackBelt(resultForm.applied_belt) ||
                  isBlackBelt(resultForm.awarded_belt)) && (
                  <p className="text-[10px] text-zinc-400">
                    Automatically registered on the member&apos;s profile and publicly verifiable via the website&apos;s Certificate Verify page.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                  Examiner Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Feedback on Kata, Kihon, Kumite..."
                  value={resultForm.remarks}
                  onChange={(e) =>
                    setResultForm({ ...resultForm, remarks: e.target.value })
                  }
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium outline-none focus:border-zinc-900"
                />
              </div>

              {(resultForm.result === "pass" ||
                resultForm.result === "provisional_pass") && (
                <label className="flex items-center gap-2.5 p-3 bg-green-50 border border-green-100 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPromote}
                    onChange={(e) => setAutoPromote(e.target.checked)}
                    className="h-4 w-4 accent-dojo-green"
                  />
                  <span className="text-xs font-bold text-green-800">
                    Automatically update player&apos;s current belt to{" "}
                    <span className="underline">{resultForm.awarded_belt}</span>
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setResultModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 cursor-pointer"
                >
                  Save Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ========================================== */}
      {/* CANDIDATE FULL PROFILE MODAL               */}
      {/* ========================================== */}
      {viewingCandidate && (
        <PlayerProfileModal
          player={viewingCandidate}
          results={results}
          events={events}
          linkedInstructor={instructors.find(
            (ins) =>
              (ins.player_id && ins.player_id === viewingCandidate.id) ||
              (ins.member_reg_no &&
                ins.member_reg_no.toUpperCase() ===
                  viewingCandidate.reg_no.toUpperCase())
          )}
          onClose={() => setViewingCandidate(null)}
        />
      )}

      {/* ========================================== */}
      {/* BULK ADD CANDIDATES FROM MEMBERS MODAL     */}
      {/* ========================================== */}
      {bulkAddModalOpen && selectedEvent && (
        <BulkAddCandidatesModal
          selectedEvent={selectedEvent}
          players={players}
          eventResults={eventResults}
          onClose={() => setBulkAddModalOpen(false)}
          onConfirm={handleBulkAddCandidatesConfirm}
        />
      )}

      {/* ========================================== */}
      {/* IMPORT CANDIDATES FROM EXCEL MODAL         */}
      {/* ========================================== */}
      {importModalOpen && selectedEvent && (
        <ImportCandidatesModal
          selectedEvent={selectedEvent}
          players={players}
          eventResults={eventResults}
          onClose={() => setImportModalOpen(false)}
          onImportConfirm={handleExcelImportConfirm}
        />
      )}
    </div>
  );
}
