"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FaAward,
  FaBuilding,
  FaCalendarAlt,
  FaClock,
  FaExternalLinkAlt,
  FaFileAlt,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaPrint,
  FaShoppingBag,
  FaSignOutAlt,
  FaStore,
  FaUserGraduate,
  FaUserTie,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  getCalendarEvents,
  getDojos,
  getGradingEvents,
  getGradingResults,
  getOrders,
} from "@/lib/adminStore";
import {
  BELT_RANKS,
  CalendarEvent,
  DojoBranch,
  GradingEvent,
  GradingResult,
  Player,
  StoreOrder,
  getBeltBadgeStyle,
  getEventExaminers,
  getNextBelt,
} from "@/lib/types";
import { buildPlayerQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";
import PrintableResultSheet from "@/app/components/PrintableResultSheet";

interface StudentPortalViewProps {
  student: Player;
  onLogout: () => void;
}

export default function StudentPortalView({
  student,
  onLogout,
}: StudentPortalViewProps) {
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [gradingEvents, setGradingEvents] = useState<GradingEvent[]>([]);
  const [gradingResults, setGradingResults] = useState<GradingResult[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [sheetPreviewOpen, setSheetPreviewOpen] = useState(false);

  useEffect(() => {
    const load = () => {
      setDojos(getDojos());
      setGradingEvents(getGradingEvents());
      setGradingResults(getGradingResults());
      setCalendarEvents(getCalendarEvents());
      setOrders(getOrders());
    };
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  const assignedDojo = useMemo(
    () =>
      dojos.find(
        (d) =>
          d.id === student.dojo_id ||
          d.name.toLowerCase() === student.dojo_name.toLowerCase()
      ) ?? null,
    [dojos, student.dojo_id, student.dojo_name]
  );

  const publishedEventMap = useMemo(() => {
    const map = new Map<string, GradingEvent>();
    gradingEvents
      .filter((ev) => ev.is_published)
      .forEach((ev) => map.set(ev.id, ev));
    return map;
  }, [gradingEvents]);

  const studentResults = useMemo(
    () =>
      gradingResults.filter(
        (r) =>
          (r.player_id === student.id ||
            r.reg_no.toUpperCase() === student.reg_no.toUpperCase()) &&
          publishedEventMap.has(r.grading_event_id) &&
          r.result !== "pending"
      ),
    [gradingResults, student.id, student.reg_no, publishedEventMap]
  );

  const studentOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.order_type !== "instructor" &&
          (o.player_id === student.id ||
            (o.player_reg_no &&
              o.player_reg_no.toUpperCase() === student.reg_no.toUpperCase()))
      ),
    [orders, student.id, student.reg_no]
  );

  const upcomingEvents = useMemo(() => {
    const todayIso = new Date().toISOString().split("T")[0];
    return calendarEvents
      .filter(
        (ev) =>
          ev.is_public &&
          (ev.end_date || ev.date) >= todayIso &&
          (ev.dojo_name === "All Dojos" || ev.dojo_name === student.dojo_name)
      )
      .slice(0, 5);
  }, [calendarEvents, student.dojo_name]);

  // Belt journey calculation (10th Kyu White -> 1st Dan Black = 11 steps)
  const currentBeltIndex = Math.max(
    0,
    BELT_RANKS.indexOf(student.current_belt)
  );
  const progressSteps = Math.min(10, currentBeltIndex + 1);
  const nextBelt = getNextBelt(student.current_belt);
  const isBlackBelt = student.current_belt.includes("Black");

  const initials = student.full_name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="admin-modern min-h-screen bg-[#f4f6f8] text-zinc-900 print:bg-white">
      {/* Main Screen Content (Hidden when printing official A4 sheet) */}
      <div className="print:hidden pb-16">
        {/* Top Minimal Sticky Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/" className="relative w-32 sm:w-36 h-10 shrink-0">
                <Image
                  src="/seishinwakai-black.png"
                  alt="Seishinwakai"
                  fill
                  className="object-contain object-left"
                  priority
                />
              </Link>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold bg-[#e3f7ea] text-[#047a32] px-2.5 py-1 rounded-full shrink-0">
                <FaUserGraduate className="text-[10px]" /> Student Portal
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/store"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#f4f6f8] hover:bg-gray-200/80 text-xs font-semibold text-zinc-700 transition-colors"
              >
                <FaStore className="text-dojo-green text-xs" /> Dojo Store
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-red-50 hover:bg-dojo-red text-dojo-red hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <FaSignOutAlt className="text-xs" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
          {/* 1. Hero Student Profile Card */}
          <div
            className="bg-[#0c0f0d] text-white rounded-[28px] p-5 sm:p-7 border border-zinc-800/80 shadow-xl relative overflow-hidden"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 65% 80% at 88% 15%, rgba(5, 156, 64, 0.25) 0%, transparent 65%)",
            }}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <div
                  className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-white/10 border border-white/15 text-white text-lg sm:text-xl font-bold flex items-center justify-center shrink-0"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 30% 30%, rgba(5, 156, 64, 0.75), transparent 78%)",
                  }}
                >
                  {initials}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-emerald-400 bg-dojo-green/20 border border-dojo-green/35 px-2.5 py-0.5 rounded-full">
                      {student.reg_no}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        student.status === "active"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-700 text-zinc-300"
                      }`}
                    >
                      {student.status} Member
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-semibold tracking-tight text-white truncate">
                    {student.full_name}
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <FaBuilding className="text-dojo-green text-[11px]" />
                      {student.dojo_name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FaUserTie className="text-zinc-400 text-[11px]" />
                      {student.sensei_name}
                    </span>
                  </p>
                </div>
              </div>

              {/* Belt Journey Summary Box */}
              <div className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 lg:min-w-[290px] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Current Belt Rank
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getBeltBadgeStyle(
                      student.current_belt
                    )}`}
                  >
                    {student.current_belt}
                  </span>
                </div>

                {/* 10 Segmented Belt Bars */}
                <div className="flex items-center gap-1.5 pt-1">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={`h-2.5 flex-1 rounded-full transition-colors ${
                        i < progressSteps
                          ? isBlackBelt
                            ? "bg-white"
                            : "bg-dojo-green"
                          : "bg-white/15"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Next Target</span>
                  <span className="text-zinc-200 font-semibold">{nextBelt}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Personal Particulars + Official Member QR Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Member Details */}
            <div className="lg:col-span-7 bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-zinc-950">
                  Membership Details
                </h2>
                <span className="text-[11px] font-medium text-zinc-400">
                  Joined {student.joined_date || "—"}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Membership No
                  </span>
                  <span className="font-mono font-bold text-zinc-900 mt-0.5 block">
                    {student.reg_no}
                  </span>
                </div>
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Date of Birth
                  </span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block">
                    {student.dob || "—"}
                  </span>
                </div>
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Gender
                  </span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block">
                    {student.gender}
                  </span>
                </div>
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Contact Phone
                  </span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block">
                    {student.phone || "—"}
                  </span>
                </div>
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Parent / Guardian
                  </span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block truncate">
                    {student.guardian_name || "—"}
                  </span>
                </div>
                <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3">
                  <span className="text-[10px] font-medium text-zinc-400 block">
                    Sensei
                  </span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block truncate">
                    {student.sensei_name}
                  </span>
                </div>
              </div>

              {student.notes && (
                <div className="bg-[#e3f7ea]/70 border border-[#c6edd4] rounded-xl px-4 py-3 text-xs text-zinc-700">
                  <span className="font-semibold text-[#047a32]">
                    Instructor Note:{" "}
                  </span>
                  {student.notes}
                </div>
              )}
            </div>

            {/* Official QR ID Card */}
            <div className="lg:col-span-5 bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-950">
                  Digital Member QR Card
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Show or scan this QR code at the Dojo Store and Grading Examinations.
                </p>
              </div>

              <QrCodeCard
                badgeLabel="Seishinwakai Member ID"
                code={student.reg_no}
                name={student.full_name}
                subtitle={`${student.current_belt} • ${student.dojo_name}`}
                qrPayload={buildPlayerQrValue(student.reg_no)}
                accent="green"
              />
            </div>
          </div>

          {/* 3. Grading Examination History & Printable Result Sheet */}
          <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs shrink-0">
                  <FaAward />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-zinc-950">
                    My Grading Examinations
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Official published Kyu &amp; Dan examination records
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSheetPreviewOpen(true)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  <FaFileAlt className="text-dojo-green" /> Preview Sheet
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-dojo-black hover:bg-black text-white text-xs font-semibold cursor-pointer"
                >
                  <FaPrint /> Print A4 Sheet
                </button>
              </div>
            </div>

            {studentResults.length === 0 ? (
              <div className="text-center py-10 text-xs sm:text-sm text-zinc-400 bg-[#f8f9fb] rounded-2xl border border-gray-100">
                No published grading examination records yet.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto border border-gray-200/80 rounded-2xl">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#f8f9fb] text-[11px] font-semibold uppercase tracking-wider text-zinc-500 border-b border-gray-200/80">
                        <th className="p-3.5">Examination</th>
                        <th className="p-3.5">Previous Belt</th>
                        <th className="p-3.5">Awarded Belt</th>
                        <th className="p-3.5">Certificate No</th>
                        <th className="p-3.5 text-right">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {studentResults.map((res) => {
                        const ev = publishedEventMap.get(res.grading_event_id);
                        const examiners = ev ? getEventExaminers(ev) : [];
                        const isMerit = res.result === "merit";
                        const isPass = res.result === "pass" || isMerit;

                        return (
                          <tr key={res.id} className="hover:bg-[#fafbfa]">
                            <td className="p-3.5">
                              <p className="font-semibold text-zinc-900">
                                {ev?.title || "Grading Examination"}
                              </p>
                              <p className="text-[11px] text-zinc-400 mt-0.5">
                                {ev?.grading_date}
                                {ev?.venue ? ` • ${ev.venue}` : ""}
                              </p>
                              {examiners.length > 0 && (
                                <p className="text-[11px] text-zinc-400 mt-0.5">
                                  Examiner{examiners.length > 1 ? "s" : ""}:{" "}
                                  {examiners.join(", ")}
                                </p>
                              )}
                              {res.remarks && (
                                <p className="text-[11px] text-zinc-600 mt-1">
                                  Remarks: {res.remarks}
                                </p>
                              )}
                            </td>
                            <td className="p-3.5 text-zinc-600">
                              {res.previous_belt}
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block ${getBeltBadgeStyle(
                                  res.awarded_belt
                                )}`}
                              >
                                {res.awarded_belt}
                              </span>
                            </td>
                            <td className="p-3.5 font-mono text-xs font-semibold text-zinc-800">
                              {res.certificate_no || "Pending"}
                            </td>
                            <td className="p-3.5 text-right">
                              <span
                                className={`inline-block text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                                  isMerit
                                    ? "bg-purple-100 text-purple-700"
                                    : isPass
                                    ? "bg-[#e3f7ea] text-[#047a32]"
                                    : "bg-red-100 text-dojo-red"
                                }`}
                              >
                                {isMerit
                                  ? "Merit Pass"
                                  : isPass
                                  ? "Passed"
                                  : res.result}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="sm:hidden space-y-3">
                  {studentResults.map((res) => {
                    const ev = publishedEventMap.get(res.grading_event_id);
                    const examiners = ev ? getEventExaminers(ev) : [];
                    const isMerit = res.result === "merit";
                    const isPass = res.result === "pass" || isMerit;

                    return (
                      <div
                        key={res.id}
                        className="border border-gray-200 rounded-2xl p-4 bg-[#fafbfa] space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 text-sm leading-snug">
                              {ev?.title || "Grading Examination"}
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              {ev?.grading_date}
                              {ev?.venue ? ` • ${ev.venue}` : ""}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shrink-0 ${
                              isMerit
                                ? "bg-purple-100 text-purple-700"
                                : isPass
                                ? "bg-[#e3f7ea] text-[#047a32]"
                                : "bg-red-100 text-dojo-red"
                            }`}
                          >
                            {isMerit
                              ? "Merit Pass"
                              : isPass
                              ? "Passed"
                              : res.result}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 bg-white border border-gray-100 rounded-xl p-3 text-xs">
                          <div>
                            <span className="text-[10px] text-zinc-400 block">
                              Previous Belt
                            </span>
                            <span className="font-medium text-zinc-700">
                              {res.previous_belt}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-400 block">
                              Awarded Belt
                            </span>
                            <span
                              className={`inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${getBeltBadgeStyle(
                                res.awarded_belt
                              )}`}
                            >
                              {res.awarded_belt}
                            </span>
                          </div>
                          <div className="col-span-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                            <span className="text-[10px] text-zinc-400">
                              Certificate No
                            </span>
                            <span className="font-mono text-xs font-semibold text-zinc-800">
                              {res.certificate_no || "Pending"}
                            </span>
                          </div>
                        </div>

                        {examiners.length > 0 && (
                          <p className="text-[11px] text-zinc-500">
                            Examiner{examiners.length > 1 ? "s" : ""}:{" "}
                            {examiners.join(", ")}
                          </p>
                        )}
                        {res.remarks && (
                          <p className="text-[11px] text-zinc-600 bg-white border border-gray-100 px-3 py-2 rounded-lg">
                            Remarks: {res.remarks}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* 4. Dojo Training Schedule + Upcoming Calendar Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* My Dojo Schedule */}
            <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs shrink-0">
                    <FaClock />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-zinc-950">
                      My Dojo Training Schedule
                    </h2>
                    <p className="text-xs text-zinc-500">{student.dojo_name}</p>
                  </div>
                </div>

                {assignedDojo?.mapLink && (
                  <a
                    href={assignedDojo.mapLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-dojo-green hover:underline shrink-0"
                  >
                    Map <FaExternalLinkAlt className="text-[9px]" />
                  </a>
                )}
              </div>

              {assignedDojo ? (
                <>
                  <div className="bg-[#f8f9fb] border border-gray-100 rounded-xl p-3 text-xs text-zinc-600 space-y-1">
                    <p className="flex items-center gap-2">
                      <FaMapMarkerAlt className="text-dojo-red shrink-0" />
                      <span>{assignedDojo.address}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <FaPhoneAlt className="text-zinc-400 shrink-0" />
                      <span>{assignedDojo.phone}</span>
                    </p>
                  </div>

                  <div className="space-y-2">
                    {assignedDojo.sessions.map((s, idx) => (
                      <div
                        key={`${s.day}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#f8f9fb] border border-gray-100 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-950">
                            {s.day}
                          </span>
                          <span className="text-[10px] font-semibold bg-[#e3f7ea] text-[#047a32] px-2 py-0.5 rounded-full">
                            {s.focus}
                          </span>
                        </div>
                        <span className="text-zinc-600 font-medium">
                          {s.time}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-zinc-400 py-6 text-center">
                  Contact your Sensei for weekly class timings.
                </p>
              )}
            </div>

            {/* Upcoming Dojo Calendar Events */}
            <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs shrink-0">
                    <FaCalendarAlt />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-zinc-950">
                      Upcoming Calendar Events
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Gradings, tournaments &amp; camps
                    </p>
                  </div>
                </div>
                <Link
                  href="/calendar"
                  className="text-xs font-semibold text-dojo-green hover:underline shrink-0"
                >
                  Full Year →
                </Link>
              </div>

              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-zinc-400 py-6 text-center">
                  No upcoming events scheduled right now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start gap-3 p-3 rounded-xl bg-[#f8f9fb] border border-gray-100"
                    >
                      <div className="min-w-14 px-2 py-1.5 rounded-xl bg-[#101311] text-white text-center shrink-0">
                        <span className="block text-xs font-bold leading-none">
                          {ev.date.slice(8, 10)}
                        </span>
                        <span className="block text-[9px] uppercase text-emerald-400 mt-1">
                          {ev.date.slice(0, 7)}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-zinc-950 leading-snug">
                          {ev.title}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                          {ev.venue}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 5. My Store Orders */}
          <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-gray-200/70 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs shrink-0">
                  <FaShoppingBag />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-zinc-950">
                    My Dojo Store Orders
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Uniforms &amp; protective gear ordered under {student.reg_no}
                  </p>
                </div>
              </div>

              <Link
                href="/store"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-dojo-green hover:bg-[#048436] text-white text-xs font-semibold transition-colors self-start sm:self-center"
              >
                <FaStore className="text-xs" /> Order New Gear
              </Link>
            </div>

            {studentOrders.length === 0 ? (
              <div className="text-center py-8 text-xs sm:text-sm text-zinc-400 bg-[#f8f9fb] rounded-2xl border border-gray-100">
                You haven&apos;t placed any Dojo Store orders yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {studentOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-gray-200/80 rounded-2xl p-4 bg-[#fafbfa] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-900">
                        {ord.id}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          ord.status === "completed"
                            ? "bg-[#e3f7ea] text-[#047a32]"
                            : ord.status === "cancelled"
                            ? "bg-red-100 text-dojo-red"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {ord.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="text-xs text-zinc-700 flex justify-between gap-2"
                        >
                          <span className="truncate">
                            {item.name}
                            {item.size !== "N/A" ? ` (${item.size})` : ""} ×{" "}
                            {item.qty}
                          </span>
                          <span className="font-semibold shrink-0">
                            Rs. {(item.price * item.qty).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-gray-200/70 flex items-center justify-between text-xs">
                      <span className="text-zinc-400">
                        {new Date(ord.created_at).toLocaleDateString("en-GB")}
                      </span>
                      <span className="font-bold text-zinc-950">
                        Total: Rs. {Number(ord.total_amount).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* On-screen A4 Sheet Preview Modal */}
      {sheetPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 print:hidden">
          <div className="bg-gray-100 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-dojo-black text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-2 shrink-0">
              <p className="text-xs sm:text-sm font-bold truncate">
                Official Examination Result Sheet (A4)
              </p>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 bg-dojo-green hover:bg-green-700 text-white px-3 sm:px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
                >
                  <FaPrint /> Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSheetPreviewOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
                >
                  <IoMdClose className="text-lg" />
                </button>
              </div>
            </div>

            <div className="p-2.5 sm:p-6 overflow-y-auto">
              <PrintableResultSheet
                player={student}
                results={studentResults}
                eventMap={publishedEventMap}
              />
            </div>
          </div>
        </div>
      )}

      {/* Print-Only Official A4 Sheet */}
      <div className="hidden print:block p-0 m-0">
        <PrintableResultSheet
          player={student}
          results={studentResults}
          eventMap={publishedEventMap}
        />
      </div>
    </div>
  );
}
