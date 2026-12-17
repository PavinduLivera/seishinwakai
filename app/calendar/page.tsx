"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaBuilding,
  FaClock,
} from "react-icons/fa";
import PageHeader from "../components/PageHeader";
import { INITIAL_CALENDAR_EVENTS, getCalendarEvents } from "@/lib/adminStore";
import { CalendarEvent, CalendarEventCategory } from "@/lib/types";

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

const CATEGORY_STYLES: Record<
  CalendarEventCategory,
  { label: string; pill: string; dot: string }
> = {
  grading: {
    label: "Grading",
    pill: "bg-[#e3f7ea] text-[#047a32]",
    dot: "bg-dojo-green",
  },
  tournament: {
    label: "Tournament",
    pill: "bg-red-50 text-dojo-red",
    dot: "bg-dojo-red",
  },
  camp: {
    label: "Training Camp",
    pill: "bg-blue-50 text-blue-700",
    dot: "bg-blue-600",
  },
  holiday: {
    label: "Holiday",
    pill: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  meeting: {
    label: "Meeting",
    pill: "bg-purple-50 text-purple-700",
    dot: "bg-purple-600",
  },
  other: {
    label: "Event",
    pill: "bg-gray-100 text-zinc-700",
    dot: "bg-zinc-600",
  },
};

export default function PublicYearCalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>(
    INITIAL_CALENDAR_EVENTS.filter((e) => e.is_public)
  );
  const [selectedYear, setSelectedYear] = useState<string>("2027");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  useEffect(() => {
    const sync = () => {
      const publicEvents = getCalendarEvents().filter((e) => e.is_public);
      setEvents(publicEvents);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => {
      const y = e.date.slice(0, 4);
      if (y) set.add(y);
    });
    if (set.size === 0) set.add(String(new Date().getFullYear()));
    return Array.from(set).sort();
  }, [events]);

  const todayIso = new Date().toISOString().split("T")[0];

  const nextUpcomingEvent = useMemo(() => {
    return events.find((e) => (e.end_date || e.date) >= todayIso) ?? null;
  }, [events, todayIso]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesYear = ev.date.startsWith(`${selectedYear}-`);
      const matchesCat =
        categoryFilter === "all" || ev.category === categoryFilter;
      return matchesYear && matchesCat;
    });
  }, [events, selectedYear, categoryFilter]);

  const eventsByMonth = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const m = Number(ev.date.split("-")[1]) - 1;
      if (m >= 0 && m <= 11) {
        const list = map.get(m) ?? [];
        list.push(ev);
        map.set(m, list);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredEvents]);

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-24">
      <PageHeader
        title="Annual"
        highlight="Calendar"
        subtitle="Gradings • Tournaments • Training Camps"
        bgImage="/Hero-Image.jpg"
        mediaSlot="resultsBannerImage"
        opacity="opacity-20"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-8">
        {/* Next Upcoming Highlight Banner */}
        {nextUpcomingEvent && (
          <div className="bg-dojo-black text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                <FaClock /> Next Upcoming Event
              </span>
              <h2
                style={{
                  textTransform: "none",
                  fontFamily: "var(--font-geist-sans), Inter, sans-serif",
                }}
                className="text-lg sm:text-xl font-bold text-white"
              >
                {nextUpcomingEvent.title}
              </h2>
              <p className="text-xs text-zinc-400">
                {nextUpcomingEvent.date}
                {nextUpcomingEvent.end_date
                  ? ` to ${nextUpcomingEvent.end_date}`
                  : ""}{" "}
                • {nextUpcomingEvent.venue}
              </p>
            </div>
            <span className="inline-block text-xs font-bold bg-dojo-green text-white px-4 py-2 rounded-full shrink-0 self-start sm:self-center">
              {nextUpcomingEvent.dojo_name}
            </span>
          </div>
        )}

        {/* Year & Category Controls */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {availableYears.map((yr) => (
              <button
                key={yr}
                onClick={() => setSelectedYear(yr)}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedYear === yr
                    ? "bg-dojo-green text-white"
                    : "bg-gray-100 text-zinc-700 hover:bg-gray-200"
                }`}
              >
                {yr} Calendar
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setCategoryFilter("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                categoryFilter === "all"
                  ? "bg-dojo-black text-white"
                  : "bg-gray-100 text-zinc-600 hover:bg-gray-200"
              }`}
            >
              All
            </button>
            {(Object.keys(CATEGORY_STYLES) as CalendarEventCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? "bg-dojo-black text-white"
                      : "bg-gray-100 text-zinc-600 hover:bg-gray-200"
                  }`}
                >
                  {CATEGORY_STYLES[cat].label}
                </button>
              )
            )}
          </div>
        </div>

        {/* Annual Month Cards */}
        {eventsByMonth.length === 0 ? (
          <div className="bg-white border border-gray-200/80 rounded-2xl p-14 text-center text-sm text-zinc-400">
            No scheduled public events found for {selectedYear}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {eventsByMonth.map(([monthIdx, monthEvents]) => (
              <div
                key={monthIdx}
                className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-xs flex flex-col"
              >
                <div className="px-5 py-3.5 bg-[#f8f9fb] border-b border-gray-200/70 flex items-center justify-between">
                  <h3
                    style={{
                      textTransform: "none",
                      fontFamily: "var(--font-geist-sans), Inter, sans-serif",
                    }}
                    className="text-base font-bold text-zinc-900 flex items-center gap-2"
                  >
                    <FaCalendarAlt className="text-dojo-green text-xs" />
                    {MONTH_NAMES[monthIdx]} {selectedYear}
                  </h3>
                  <span className="text-[11px] font-semibold text-zinc-400">
                    {monthEvents.length} event{monthEvents.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="divide-y divide-gray-100 flex-1">
                  {monthEvents.map((ev) => {
                    const startDay = ev.date.split("-")[2];
                    const endDay = ev.end_date ? ev.end_date.split("-")[2] : null;
                    const style =
                      CATEGORY_STYLES[ev.category] ?? CATEGORY_STYLES.other;

                    return (
                      <div key={ev.id} className="p-5 flex gap-4 items-start">
                        <div className="min-w-12 px-2 py-2 rounded-xl bg-[#f4f6f8] border border-gray-200 text-center shrink-0">
                          <span className="block text-sm font-black text-zinc-950 leading-none">
                            {endDay ? `${startDay}–${endDay}` : startDay}
                          </span>
                          <span className="block text-[9px] font-bold uppercase text-dojo-green mt-1">
                            {MONTH_NAMES[monthIdx].slice(0, 3)}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${style.pill}`}
                            >
                              {style.label}
                            </span>
                            <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                              <FaBuilding className="text-[9px]" /> {ev.dojo_name}
                            </span>
                          </div>

                          <h4
                            style={{
                              textTransform: "none",
                              fontFamily: "var(--font-geist-sans), Inter, sans-serif",
                            }}
                            className="text-sm font-bold text-zinc-950 leading-snug"
                          >
                            {ev.title}
                          </h4>

                          <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <FaMapMarkerAlt className="text-dojo-red text-[10px] shrink-0" />
                            <span>{ev.venue}</span>
                          </p>

                          {ev.description && (
                            <p className="text-xs text-zinc-500 leading-relaxed pt-0.5">
                              {ev.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
