"use client";

import { useState } from "react";
import {
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaMedal,
  FaPlus,
  FaTrash,
  FaTrophy,
  FaWeight,
} from "react-icons/fa";
import {
  ACHIEVEMENT_EVENT_TYPES,
  ACHIEVEMENT_PLACEMENTS,
  AchievementEventType,
  AchievementPlacement,
  CHAMPIONSHIP_LEVELS,
  ChampionshipLevel,
  KUMITE_WEIGHT_CLASSES,
  PlayerAchievement,
} from "@/lib/types";

interface PlayerAchievementsSectionProps {
  achievements: PlayerAchievement[];
  canEdit: boolean;
  addedBy: "player" | "admin";
  compact?: boolean;
  onAdd?: (achievement: PlayerAchievement) => void;
  onDelete?: (achievementId: string) => void;
}

function getLevelBadgeClass(level: ChampionshipLevel): string {
  switch (level) {
    case "National":
      return "bg-red-50 text-dojo-red border-red-200";
    case "Provincial":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Club":
    default:
      return "bg-emerald-50 text-[#047a32] border-emerald-200";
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

export default function PlayerAchievementsSection({
  achievements,
  canEdit,
  addedBy,
  compact = false,
  onAdd,
  onDelete,
}: PlayerAchievementsSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [levelFilter, setLevelFilter] = useState<"all" | ChampionshipLevel>("all");

  const [level, setLevel] = useState<ChampionshipLevel>("Club");
  const [championshipName, setChampionshipName] = useState("");
  const [eventType, setEventType] = useState<AchievementEventType>("Kata");
  const [weightClass, setWeightClass] = useState("");
  const [ageCategory, setAgeCategory] = useState("");
  const [placement, setPlacement] = useState<AchievementPlacement>("Gold (1st Place)");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [venue, setVenue] = useState("");

  const filtered =
    levelFilter === "all"
      ? achievements
      : achievements.filter((a) => a.championship_level === levelFilter);

  const goldCount = achievements.filter((a) =>
    a.placement.startsWith("Gold")
  ).length;
  const silverCount = achievements.filter((a) =>
    a.placement.startsWith("Silver")
  ).length;
  const bronzeCount = achievements.filter((a) =>
    a.placement.startsWith("Bronze")
  ).length;

  const resetForm = () => {
    setLevel("Club");
    setChampionshipName("");
    setEventType("Kata");
    setWeightClass("");
    setAgeCategory("");
    setPlacement("Gold (1st Place)");
    setDate(new Date().toISOString().split("T")[0]);
    setVenue("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdd || !championshipName.trim()) return;
    if (eventType === "Kumite" && !weightClass.trim()) return;

    const newItem: PlayerAchievement = {
      id: `ach-${Date.now()}`,
      championship_level: level,
      championship_name: championshipName.trim(),
      event_type: eventType,
      weight_class: eventType === "Kumite" ? weightClass.trim() : undefined,
      age_category: ageCategory.trim() || undefined,
      placement,
      date,
      venue: venue.trim() || undefined,
      added_by: addedBy,
    };

    onAdd(newItem);
    resetForm();
    setFormOpen(false);
  };

  return (
    <div className="space-y-3.5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span
            className={`${
              compact ? "h-7 w-7 text-xs" : "h-8 w-8 text-xs"
            } rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0`}
          >
            <FaTrophy />
          </span>
          <div>
            <h3
              className={`${
                compact
                  ? "text-xs font-black uppercase tracking-wider text-gray-500"
                  : "text-base font-semibold text-zinc-950"
              }`}
            >
              {compact
                ? `Achievements (${achievements.length})`
                : "Championship Achievements"}
            </h3>
            {!compact && (
              <p className="text-xs text-zinc-500">
                Club, Provincial &amp; National Kata / Kumite tournament medals
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {achievements.length > 0 && (
            <div className="flex items-center gap-1 text-[10px] font-bold">
              {goldCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  {goldCount}G
                </span>
              )}
              {silverCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                  {silverCount}S
                </span>
              )}
              {bronzeCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-300">
                  {bronzeCount}B
                </span>
              )}
            </div>
          )}

          {canEdit && onAdd && (
            <button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-dojo-green hover:bg-[#048436] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <FaPlus className="text-[10px]" />
              {formOpen ? "Close Form" : "Add Achievement"}
            </button>
          )}
        </div>
      </div>

      {/* Add Achievement Form */}
      {formOpen && canEdit && onAdd && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#f8f9fb] border border-gray-200 rounded-2xl p-4 space-y-3.5 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Championship Level (Club / Provincial / National) */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1.5">
                Championship Level *
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {CHAMPIONSHIP_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`py-2 px-2 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
                      level === lvl
                        ? "bg-zinc-950 text-white border-zinc-950 shadow-xs"
                        : "bg-white text-zinc-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Event Type (Kata / Kumite) */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1.5">
                Event *
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {ACHIEVEMENT_EVENT_TYPES.map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => {
                      setEventType(ev);
                      if (ev === "Kata") setWeightClass("");
                    }}
                    className={`py-2 px-2.5 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
                      eventType === ev
                        ? "bg-dojo-green text-white border-dojo-green shadow-xs"
                        : "bg-white text-zinc-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    {ev}
                  </button>
                ))}
              </div>
            </div>

            {/* Championship Name */}
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Championship / Tournament Name *
              </label>
              <input
                required
                type="text"
                placeholder={`e.g. ${
                  level === "National"
                    ? "All-Island National Karate Championship 2026"
                    : level === "Provincial"
                    ? "Western Province Karate Championship 2026"
                    : "Seishinwakai Annual Club Championship 2026"
                }`}
                value={championshipName}
                onChange={(e) => setChampionshipName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-semibold text-zinc-900 outline-none focus:border-zinc-900"
              />
            </div>

            {/* Weight Class — Shown ONLY when Event === Kumite */}
            {eventType === "Kumite" && (
              <div className="sm:col-span-2 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                <label className="block text-[10px] font-bold uppercase text-emerald-900 mb-1 flex items-center gap-1.5">
                  <FaWeight className="text-dojo-green" /> Kumite Weight Class *
                </label>
                <input
                  required
                  type="text"
                  list="kumite-weight-classes"
                  placeholder="Select or type weight class (e.g. -55kg, -60kg, +84kg)"
                  value={weightClass}
                  onChange={(e) => setWeightClass(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-xl font-semibold text-zinc-900 outline-none focus:border-zinc-900"
                />
                <datalist id="kumite-weight-classes">
                  {KUMITE_WEIGHT_CLASSES.map((wc) => (
                    <option key={wc} value={wc} />
                  ))}
                </datalist>
              </div>
            )}

            {/* Placement / Medal */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Placement / Medal *
              </label>
              <select
                value={placement}
                onChange={(e) =>
                  setPlacement(e.target.value as AchievementPlacement)
                }
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-semibold text-zinc-900 outline-none focus:border-zinc-900"
              >
                {ACHIEVEMENT_PLACEMENTS.map((pl) => (
                  <option key={pl} value={pl}>
                    {pl}
                  </option>
                ))}
              </select>
            </div>

            {/* Event Date */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Date *
              </label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-medium text-zinc-900 outline-none focus:border-zinc-900"
              />
            </div>

            {/* Age / Division (Optional) */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Age / Division (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Under 14, Cadet, Junior, Senior"
                value={ageCategory}
                onChange={(e) => setAgeCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-medium text-zinc-900 outline-none focus:border-zinc-900"
              />
            </div>

            {/* Venue (Optional) */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Venue (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Sugathadasa Indoor Stadium"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl font-medium text-zinc-900 outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-200/80">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-gray-200/80 hover:bg-gray-200 text-zinc-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-dojo-green hover:bg-[#048436] text-white font-bold cursor-pointer"
            >
              Save Achievement
            </button>
          </div>
        </form>
      )}

      {/* Level Filter Pills */}
      {achievements.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", ...CHAMPIONSHIP_LEVELS] as const).map((lvl) => {
            const count =
              lvl === "all"
                ? achievements.length
                : achievements.filter((a) => a.championship_level === lvl).length;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  levelFilter === lvl
                    ? "bg-zinc-950 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {lvl === "all" ? "All" : lvl} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Achievements List */}
      {filtered.length === 0 ? (
        <div className="text-center py-7 text-xs text-gray-400 bg-[#f8f9fb] rounded-2xl border border-gray-100">
          {achievements.length === 0
            ? "No championship achievements added yet."
            : `No ${levelFilter} championship achievements recorded.`}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((ach) => (
            <div
              key={ach.id}
              className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${getLevelBadgeClass(
                      ach.championship_level
                    )}`}
                  >
                    {ach.championship_level}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-zinc-900 text-white">
                    {ach.event_type}
                    {ach.event_type === "Kumite" && ach.weight_class
                      ? ` • ${ach.weight_class}`
                      : ""}
                  </span>
                  {ach.age_category && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-zinc-600">
                      {ach.age_category}
                    </span>
                  )}
                </div>

                <p className="font-bold text-zinc-900 text-xs sm:text-sm leading-snug">
                  {ach.championship_name}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
                  {ach.date && (
                    <span className="inline-flex items-center gap-1">
                      <FaCalendarAlt className="text-[9px] text-gray-400" />
                      {ach.date}
                    </span>
                  )}
                  {ach.venue && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <FaMapMarkerAlt className="text-[9px] text-gray-400" />
                      {ach.venue}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${getPlacementBadgeClass(
                    ach.placement
                  )}`}
                >
                  <FaMedal className="text-[10px]" /> {ach.placement}
                </span>

                {canEdit && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(ach.id)}
                    title="Delete Achievement"
                    className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    <FaTrash className="text-[11px]" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
