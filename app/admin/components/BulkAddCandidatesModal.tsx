"use client";

import { useMemo, useState } from "react";
import {
  FaCheck,
  FaCheckSquare,
  FaSearch,
  FaSquare,
  FaUsers,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  BELT_RANKS,
  BeltRank,
  GradingEvent,
  GradingResult,
  Player,
  getBeltBadgeStyle,
  getMemberDisplayName,
  getMemberInitials,
  getNextBelt,
  hasValidCallingName,
} from "@/lib/types";

interface BulkAddCandidatesModalProps {
  selectedEvent: GradingEvent;
  players: Player[];
  eventResults: GradingResult[];
  onClose: () => void;
  onConfirm: (resultsToSave: GradingResult[]) => void;
}

export default function BulkAddCandidatesModal({
  selectedEvent,
  players,
  eventResults,
  onClose,
  onConfirm,
}: BulkAddCandidatesModalProps) {
  const [search, setSearch] = useState("");
  const [dojoFilter, setDojoFilter] = useState("all");
  const [beltFilter, setBeltFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "all">("active");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [appliedOverrides, setAppliedOverrides] = useState<
    Record<string, BeltRank>
  >({});

  const existingPlayerIds = useMemo(
    () => new Set(eventResults.map((r) => r.player_id)),
    [eventResults]
  );

  const existingRegNos = useMemo(
    () => new Set(eventResults.map((r) => r.reg_no.trim().toUpperCase())),
    [eventResults]
  );

  const isAlreadyInEvent = (p: Player) =>
    existingPlayerIds.has(p.id) ||
    existingRegNos.has(p.reg_no.trim().toUpperCase());

  const dojoOptions = useMemo(() => {
    const names = Array.from(
      new Set(players.map((p) => p.dojo_name).filter(Boolean))
    ).sort();
    return names;
  }, [players]);

  const eligibleMembers = useMemo(
    () =>
      players.filter(
        (p) =>
          !isAlreadyInEvent(p) &&
          (statusFilter === "all" || p.status === "active")
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [players, existingPlayerIds, existingRegNos, statusFilter]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eligibleMembers.filter((m) => {
      const matchesSearch =
        !q ||
        m.full_name.toLowerCase().includes(q) ||
        (m.calling_name && m.calling_name.toLowerCase().includes(q)) ||
        m.reg_no.toLowerCase().includes(q) ||
        m.dojo_name.toLowerCase().includes(q) ||
        (m.school_name && m.school_name.toLowerCase().includes(q)) ||
        (m.phone && m.phone.toLowerCase().includes(q));
      const matchesDojo = dojoFilter === "all" || m.dojo_name === dojoFilter;
      const matchesBelt = beltFilter === "all" || m.current_belt === beltFilter;
      return matchesSearch && matchesDojo && matchesBelt;
    });
  }, [eligibleMembers, search, dojoFilter, beltFilter]);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedIds.has(m.id));

  const handleToggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredMembers.forEach((m) => next.delete(m.id));
      } else {
        filteredMembers.forEach((m) => next.add(m.id));
      }
      return next;
    });
  };

  const handleBulkOverrideAppliedBelt = (belt: BeltRank) => {
    if (selectedIds.size === 0) return;
    setAppliedOverrides((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        next[id] = belt;
      });
      return next;
    });
  };

  const handleConfirmAdd = () => {
    const chosen = players.filter((p) => selectedIds.has(p.id));
    if (chosen.length === 0) return;

    const stamp = Date.now();
    const resultsToSave: GradingResult[] = chosen.map((member, idx) => {
      const appliedBelt =
        appliedOverrides[member.id] ?? getNextBelt(member.current_belt);
      return {
        id: `res-${stamp}-${idx}`,
        grading_event_id: selectedEvent.id,
        player_id: member.id,
        reg_no: member.reg_no,
        player_name: member.full_name,
        dojo_name: member.dojo_name,
        previous_belt: member.current_belt,
        applied_belt: appliedBelt,
        result: "pending",
        awarded_belt: appliedBelt,
        certificate_no: "",
      };
    });

    onConfirm(resultsToSave);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-dojo-black text-white px-5 py-4 flex items-center justify-between gap-3 border-b-2 border-dojo-green shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black uppercase italic flex items-center gap-2">
              <FaUsers className="text-dojo-green shrink-0" />
              Bulk Add Candidates from Members
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Event: <strong className="text-white">{selectedEvent.title}</strong>{" "}
              ({selectedEvent.grading_date}) • Already in event:{" "}
              {eventResults.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer shrink-0"
          >
            <IoMdClose className="text-xl" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="p-4 bg-gray-50 border-b border-gray-200 space-y-3 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5 relative">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, Membership No (JKS...), school..."
                className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                value={dojoFilter}
                onChange={(e) => setDojoFilter(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold outline-none focus:border-zinc-900"
              >
                <option value="all">All Dojo Branches</option>
                {dojoOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                value={beltFilter}
                onChange={(e) => setBeltFilter(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold outline-none focus:border-zinc-900"
              >
                <option value="all">All Current Belts</option>
                {BELT_RANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "active" | "all")
                }
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold outline-none focus:border-zinc-900"
              >
                <option value="active">Active Only</option>
                <option value="all">All Statuses</option>
              </select>
            </div>
          </div>

          {/* Selection Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSelectAllFiltered}
                disabled={filteredMembers.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-gray-100 border border-gray-200 text-xs font-bold text-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                {allFilteredSelected ? (
                  <>
                    <FaCheckSquare className="text-dojo-green" /> Deselect Shown
                    ({filteredMembers.length})
                  </>
                ) : (
                  <>
                    <FaSquare className="text-gray-300" /> Select All Shown (
                    {filteredMembers.length})
                  </>
                )}
              </button>

              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-red-600 cursor-pointer"
                >
                  Clear ({selectedIds.size})
                </button>
              )}

              <span className="text-[11px] text-gray-500">
                Showing <strong>{filteredMembers.length}</strong> available member
                {filteredMembers.length === 1 ? "" : "s"}
              </span>
            </div>

            {/* Optional: Override Applied Belt for all selected at once */}
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-gray-500">
                  Set Applied Belt (all {selectedIds.size}):
                </span>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleBulkOverrideAppliedBelt(e.target.value as BeltRank);
                      e.target.value = "";
                    }
                  }}
                  className="px-2.5 py-1 bg-white border border-gray-300 rounded-lg text-[11px] font-bold outline-none focus:border-dojo-green"
                >
                  <option value="">Auto Next Belt</option>
                  {BELT_RANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Members List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {filteredMembers.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-bold text-zinc-700">
                {eligibleMembers.length === 0
                  ? "All active members are already added to this grading event!"
                  : "No available members match your current filter."}
              </p>
              <p className="text-xs text-gray-400">
                {eligibleMembers.length === 0
                  ? "Switch filter to 'All Statuses' or register new members under the Members tab."
                  : "Try clearing the search box or choosing 'All Dojo Branches / All Current Belts'."}
              </p>
            </div>
          ) : (
            filteredMembers.map((member) => {
              const isSelected = selectedIds.has(member.id);
              const appliedBelt =
                appliedOverrides[member.id] ?? getNextBelt(member.current_belt);

              return (
                <div
                  key={member.id}
                  onClick={() => toggleMember(member.id)}
                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-emerald-50/70 hover:bg-emerald-50"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-dojo-green border-dojo-green text-white"
                          : "bg-white border-gray-300"
                      }`}
                    >
                      {isSelected && <FaCheck className="text-[10px]" />}
                    </div>

                    <div className="h-9 w-9 rounded-xl overflow-hidden bg-zinc-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 border border-gray-200">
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
                        <span className="font-mono text-[11px] font-black text-zinc-600">
                          {member.reg_no}
                        </span>
                        <span className="font-bold text-sm text-zinc-950 truncate">
                          {getMemberDisplayName(member)}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 truncate">
                        {hasValidCallingName(member.calling_name) &&
                        member.calling_name!.trim() !== member.full_name.trim()
                          ? `${member.full_name} • `
                          : ""}
                        {member.dojo_name}
                      </p>
                    </div>
                  </div>

                  {/* Current Belt -> Applied Belt */}
                  <div
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2 pl-8 sm:pl-0 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${getBeltBadgeStyle(
                        member.current_belt
                      )}`}
                    >
                      {member.current_belt}
                    </span>
                    <span className="text-gray-400 text-xs font-bold">→</span>
                    <select
                      value={appliedBelt}
                      onChange={(e) => {
                        const nextBelt = e.target.value as BeltRank;
                        setAppliedOverrides((prev) => ({
                          ...prev,
                          [member.id]: nextBelt,
                        }));
                        if (!selectedIds.has(member.id)) {
                          toggleMember(member.id);
                        }
                      }}
                      title="Applied Belt for this grading"
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border outline-none ${
                        isSelected
                          ? "bg-white border-dojo-green text-zinc-900"
                          : "bg-gray-50 border-gray-200 text-zinc-600"
                      }`}
                    >
                      {BELT_RANKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-gray-600">
            {selectedIds.size > 0 ? (
              <span>
                Ready to add{" "}
                <strong className="text-dojo-green font-black">
                  {selectedIds.size}
                </strong>{" "}
                candidate{selectedIds.size === 1 ? "" : "s"} as{" "}
                <span className="font-semibold">Pending</span> (auto-synced to
                database).
              </span>
            ) : (
              <span>Select one or more members above to bulk-add them.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleConfirmAdd}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-dojo-green hover:bg-green-700 disabled:opacity-40 transition-colors shadow-sm cursor-pointer"
            >
              <FaUsers />
              Add {selectedIds.size || ""} Candidate
              {selectedIds.size === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
