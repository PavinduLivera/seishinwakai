"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FaPrint, FaFileAlt, FaSpinner } from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import PageHeader from "../components/PageHeader";
import PrintableResultSheet from "../components/PrintableResultSheet";
import {
  getGradingEvents,
  getGradingResults,
  getPlayers,
} from "@/lib/adminStore";
import {
  GRADING_LETTER_SCALE,
  GradingEvent,
  GradingResult,
  Player,
  formatGradingResultLabel,
  formatMarkToGradeLetter,
  getBeltBadgeStyle,
  getGradeLetterBadgeStyle,
  getGradingResultBadgeStyle,
  getWGradeComponents,
  resolveEffectiveGradingResult,
} from "@/lib/types";

function normalizePhone(val: string): string {
  return val.replace(/[^0-9]/g, "");
}

function normalizeDobInput(val: string): string {
  const trimmed = val.trim();
  const ymd = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
  }
  const dmy = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  return trimmed.toLowerCase();
}

export default function PublicGradingResultsPage() {
  const [publishedEvents, setPublishedEvents] = useState<GradingEvent[]>([]);
  const [allResults, setAllResults] = useState<GradingResult[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);

  const [selectedEventId, setSelectedEventId] = useState("");
  const [regNo, setRegNo] = useState("");
  const [verificationInput, setVerificationInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [matchedPlayer, setMatchedPlayer] = useState<Player | null>(null);
  const [matchedResults, setMatchedResults] = useState<GradingResult[]>([]);
  const [sheetPreviewOpen, setSheetPreviewOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const pub = getGradingEvents()
      .filter((e) => e.is_published)
      .sort((a, b) => b.grading_date.localeCompare(a.grading_date));
    setPublishedEvents(pub);
    if (pub.length > 0) {
      setSelectedEventId((prev) =>
        prev && pub.some((e) => e.id === prev) ? prev : pub[0].id
      );
    }
    setAllResults(getGradingResults());
    setPlayers(getPlayers());
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const publishedEventMap = new Map(publishedEvents.map((e) => [e.id, e]));

  const handleCheckResults = (e: React.FormEvent) => {
    e.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);

    setErrorMsg("");
    setMatchedPlayer(null);
    setMatchedResults([]);
    setSearched(false);
    setIsLoading(true);

    const cleanReg = regNo.trim().toUpperCase();
    const cleanVerify = verificationInput.trim();
    const selectedEvent = publishedEventMap.get(selectedEventId);

    timerRef.current = setTimeout(() => {
      setIsLoading(false);
      setSearched(true);

      if (!selectedEvent) {
        setErrorMsg("Please select an Examination.");
        return;
      }

      if (!cleanReg) {
        setErrorMsg("Please enter your Membership Number.");
        return;
      }

      const player = players.find(
        (p) => p.reg_no.trim().toUpperCase() === cleanReg
      );

      if (!player) {
        setErrorMsg(
          "No student record found for this Membership Number. Please check and try again."
        );
        return;
      }

      // Verify using Date of Birth OR Phone Number (if the player has DOB or phone stored)
      const hasSecurityInfo = Boolean(player.dob || player.phone);
      if (hasSecurityInfo) {
        if (!cleanVerify) {
          setErrorMsg(
            "Please enter your Date of Birth or Registered Phone Number."
          );
          return;
        }

        const verifyPhone = normalizePhone(cleanVerify);
        const playerPhone = normalizePhone(player.phone || "");
        const matchesDob =
          Boolean(player.dob) &&
          normalizeDobInput(player.dob) === normalizeDobInput(cleanVerify);
        const matchesPhone =
          Boolean(playerPhone) &&
          Boolean(verifyPhone) &&
          (playerPhone === verifyPhone ||
            playerPhone.endsWith(verifyPhone) ||
            verifyPhone.endsWith(playerPhone));

        if (!matchesDob && !matchesPhone) {
          setErrorMsg(
            "Membership Number and Date of Birth / Phone Number do not match our records."
          );
          return;
        }
      }

      const examResults = allResults.filter(
        (r) =>
          r.grading_event_id === selectedEvent.id &&
          (r.player_id === player.id ||
            r.reg_no.trim().toUpperCase() === cleanReg) &&
          r.result !== "pending"
      );

      if (examResults.length === 0) {
        setErrorMsg(
          `No candidate with Membership Number ${player.reg_no} was found for "${selectedEvent.title}". Please verify the selected examination.`
        );
        return;
      }

      setMatchedPlayer(player);
      setMatchedResults(examResults);
    }, 950);
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-20 print:bg-white print:pb-0">
      <div className="print:hidden">
        <PageHeader
          title="Grading"
          highlight="Results"
          subtitle="Official Kyu & Dan Examinations"
          bgImage="/Hero-Image.jpg"
          mediaSlot="resultsBannerImage"
          opacity="opacity-20"
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8 sm:mt-10">
          {/* Clean Official Card Container */}
        <div className="bg-white border border-gray-200/90 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.03)] px-4 py-8 sm:px-12 sm:py-14">
          {/* Centered Logo & Title */}
          <div className="text-center max-w-2xl mx-auto">
            <div className="relative w-40 sm:w-44 h-14 sm:h-16 mx-auto mb-4 sm:mb-5">
              <Image
                src="/seishinwakai-black.png"
                alt="Japan Karate Seishinwakai"
                fill
                className="object-contain"
                priority
              />
            </div>

            <h2
              style={{ textTransform: "none", fontFamily: "var(--font-geist-sans), Inter, sans-serif" }}
              className="tracking-tight text-xl sm:text-[26px] font-semibold text-[#47505a] leading-snug"
            >
              Student Record of Examinations - Japan Karate Seishinwakai
            </h2>
          </div>

          {/* Stacked Verification Form */}
          <form
            onSubmit={handleCheckResults}
            className="max-w-sm mx-auto mt-9 print:hidden"
          >
            <div className="rounded-lg border border-gray-300 bg-white overflow-hidden divide-y divide-gray-200 focus-within:border-dojo-green transition-colors">
              {/* Row 1: Grading Examination Selector */}
              <div className="px-3.5 pt-2.5 pb-2">
                <label
                  htmlFor="exam-select"
                  className="block text-[11px] font-medium text-gray-500"
                >
                  Examination
                </label>
                <select
                  id="exam-select"
                  required
                  disabled={isLoading || publishedEvents.length === 0}
                  value={selectedEventId}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  className="w-full pt-0.5 text-sm font-medium text-zinc-900 outline-none bg-transparent disabled:opacity-60 cursor-pointer"
                >
                  {publishedEvents.length === 0 ? (
                    <option value="">No published examinations yet</option>
                  ) : (
                    publishedEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title} ({ev.grading_date})
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Row 2: Membership Number */}
              <div className="px-3.5 pt-2.5 pb-2">
                <label
                  htmlFor="reg-no-input"
                  className="block text-[11px] font-medium text-gray-500"
                >
                  Membership Number
                </label>
                <input
                  id="reg-no-input"
                  required
                  disabled={isLoading}
                  type="text"
                  value={regNo}
                  onChange={(e) => {
                    setRegNo(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="e.g. JKS0001"
                  className="w-full pt-0.5 text-sm font-medium text-zinc-900 placeholder-gray-300 outline-none bg-transparent disabled:opacity-60 uppercase"
                />
              </div>

              {/* Bottom Input: Date of Birth or Phone */}
              <div className="px-3.5 pt-2.5 pb-2">
                <label
                  htmlFor="verify-input"
                  className="block text-[11px] font-medium text-gray-500"
                >
                  Date of Birth / Phone No
                </label>
                <input
                  id="verify-input"
                  required
                  disabled={isLoading}
                  type="text"
                  value={verificationInput}
                  onChange={(e) => {
                    setVerificationInput(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="YYYY-MM-DD or 0771234567"
                  className="w-full pt-0.5 text-sm font-medium text-zinc-900 placeholder-gray-300 outline-none bg-transparent disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-3.5 w-full bg-dojo-green hover:bg-[#048436] disabled:bg-dojo-green/80 text-white font-medium text-sm py-3 rounded-lg transition-colors cursor-pointer disabled:cursor-wait shadow-xs flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <FaSpinner className="animate-spin text-sm" />
                  Checking Examination Records...
                </>
              ) : (
                "Check Results"
              )}
            </button>

            {errorMsg && (
              <p className="mt-3 text-center text-xs font-medium text-dojo-red bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
                {errorMsg}
              </p>
            )}
          </form>

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="mt-10 pt-8 border-t border-gray-200 max-w-4xl mx-auto space-y-5 animate-pulse print:hidden">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-dojo-green">
                <FaSpinner className="animate-spin" />
                <span>Verifying student details &amp; retrieving examination record...</span>
              </div>

              <div className="bg-[#f8f9fb] border border-gray-200/80 rounded-lg p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="h-2.5 w-20 bg-gray-200 rounded" />
                  <div className="h-4 w-32 bg-gray-300 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-2.5 w-20 bg-gray-200 rounded" />
                  <div className="h-4 w-28 bg-gray-300 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-2.5 w-16 bg-gray-200 rounded" />
                  <div className="h-4 w-36 bg-gray-200 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-2.5 w-20 bg-gray-200 rounded" />
                  <div className="h-5 w-24 bg-green-100 rounded-full" />
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="h-10 bg-[#f8f9fb] border-b border-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-4 w-full bg-gray-100 rounded" />
                  <div className="h-4 w-5/6 bg-gray-100 rounded" />
                  <div className="h-4 w-2/3 bg-gray-100 rounded" />
                </div>
              </div>
            </div>
          )}

          {/* Official Student Examination Record Output */}
          {searched && !errorMsg && matchedPlayer && (
            <div className="mt-10 pt-8 border-t border-gray-200 max-w-4xl mx-auto space-y-6">
              {/* Student Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#f8f9fb] border border-gray-200/80 rounded-lg p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs">
                  <div>
                    <span className="text-gray-400 block">Student Name</span>
                    <span className="text-sm font-semibold text-zinc-900">
                      {matchedPlayer.full_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Membership No</span>
                    <span className="font-mono text-sm font-semibold text-zinc-900">
                      {matchedPlayer.reg_no}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Dojo Branch</span>
                    <span className="font-medium text-zinc-700">
                      {matchedPlayer.dojo_name}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Current Belt Rank</span>
                    <span
                      className={`inline-block mt-0.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getBeltBadgeStyle(
                        matchedPlayer.current_belt
                      )}`}
                    >
                      {matchedPlayer.current_belt}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 w-full sm:w-auto shrink-0 print:hidden">
                  <button
                    type="button"
                    onClick={() => setSheetPreviewOpen(true)}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-zinc-700 cursor-pointer"
                  >
                    <FaFileAlt className="text-dojo-green" /> Preview Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-dojo-black hover:bg-black text-white text-xs font-semibold cursor-pointer"
                  >
                    <FaPrint /> Print Result Sheet
                  </button>
                </div>
              </div>

              {/* Examination Records Table / Mobile Cards */}
              {matchedResults.length === 0 ? (
                <div className="text-center py-8 text-sm text-gray-500 border border-gray-200 rounded-lg">
                  No published grading examination results found for this student yet.
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden sm:block overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#f8f9fb] text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-200">
                          <th className="p-3.5">Examination</th>
                          <th className="p-3.5">Awarded Belt</th>
                          <th className="p-3.5 text-center">Kihon</th>
                          <th className="p-3.5 text-center">Shitei Kata</th>
                          <th className="p-3.5 text-center">Sentei Kata</th>
                          <th className="p-3.5 text-center">Kumite</th>
                          <th className="p-3.5 text-right">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {matchedResults.map((res) => {
                          const ev = publishedEventMap.get(res.grading_event_id);

                          return (
                            <tr key={res.id} className="hover:bg-gray-50/70">
                              <td className="p-3.5">
                                <p className="font-semibold text-zinc-900">
                                  {ev?.title || "Grading Examination"}
                                </p>
                                <p className="text-[11px] text-gray-400 mt-0.5">
                                  {ev?.grading_date}
                                  {ev?.venue ? ` • ${ev.venue}` : ""}
                                </p>
                                {res.certificate_no && (
                                  <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                                    Cert: {res.certificate_no}
                                  </p>
                                )}
                                {res.remarks && (
                                  <p className="text-[11px] text-zinc-600 mt-1">
                                    Remarks: {res.remarks}
                                  </p>
                                )}
                              </td>
                              <td className="p-3.5">
                                <span className="block text-[10px] text-gray-400 mb-1">
                                  From: {res.previous_belt}
                                </span>
                                <span
                                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block ${getBeltBadgeStyle(
                                    res.awarded_belt
                                  )}`}
                                >
                                  {res.awarded_belt}
                                </span>
                              </td>
                              <td className="p-3.5 text-center">
                                {(() => {
                                  const g = formatMarkToGradeLetter(res.kihon);
                                  return (
                                    <span
                                      className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                        g
                                      )}`}
                                    >
                                      {g}
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="p-3.5 text-center">
                                {(() => {
                                  const g = formatMarkToGradeLetter(res.shitei_kata);
                                  return (
                                    <span
                                      className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                        g
                                      )}`}
                                    >
                                      {g}
                                    </span>
                                  );
                                })()}
                                {res.shitei_kata_name && (
                                  <span className="text-[10px] text-gray-500 font-medium block mt-1">
                                    {res.shitei_kata_name}
                                  </span>
                                )}
                              </td>
                              <td className="p-3.5 text-center">
                                {(() => {
                                  const g = formatMarkToGradeLetter(res.sentei_kata);
                                  return (
                                    <span
                                      className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                        g
                                      )}`}
                                    >
                                      {g}
                                    </span>
                                  );
                                })()}
                                {res.sentei_kata_name && (
                                  <span className="text-[10px] text-gray-500 font-medium block mt-1">
                                    {res.sentei_kata_name}
                                  </span>
                                )}
                              </td>
                              <td className="p-3.5 text-center">
                                {(() => {
                                  const g = formatMarkToGradeLetter(res.kumite);
                                  return (
                                    <span
                                      className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                        g
                                      )}`}
                                    >
                                      {g}
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="p-3.5 text-right">
                                {(() => {
                                  const effectiveStatus =
                                    resolveEffectiveGradingResult(res);
                                  return (
                                    <span
                                      className={`inline-block text-[11px] font-bold uppercase px-2.5 py-1 rounded-full whitespace-nowrap ${getGradingResultBadgeStyle(
                                        effectiveStatus
                                      )}`}
                                    >
                                      {formatGradingResultLabel(effectiveStatus)}
                                    </span>
                                  );
                                })()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="sm:hidden space-y-3">
                    {matchedResults.map((res) => {
                      const ev = publishedEventMap.get(res.grading_event_id);

                      return (
                        <div
                          key={res.id}
                          className="border border-gray-200 rounded-xl p-4 bg-white space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-zinc-900 text-sm leading-snug">
                                {ev?.title || "Grading Examination"}
                              </p>
                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {ev?.grading_date}
                                {ev?.venue ? ` • ${ev.venue}` : ""}
                              </p>
                            </div>
                            {(() => {
                              const effectiveStatus =
                                resolveEffectiveGradingResult(res);
                              return (
                                <span
                                  className={`inline-block text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shrink-0 ${getGradingResultBadgeStyle(
                                    effectiveStatus
                                  )}`}
                                >
                                  {formatGradingResultLabel(effectiveStatus)}
                                </span>
                              );
                            })()}
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 bg-[#f8f9fb] rounded-lg p-3 text-xs">
                            <div>
                              <span className="text-[10px] text-gray-400 block">
                                Previous Belt
                              </span>
                              <span className="font-medium text-zinc-700">
                                {res.previous_belt}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 block">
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
                            <div className="col-span-2 pt-2 border-t border-gray-200/70 grid grid-cols-2 gap-1.5 text-center">
                              <div className="bg-white rounded-md py-1.5 px-1.5 border border-gray-100">
                                <span className="text-[9px] text-gray-400 uppercase block">
                                  Kihon
                                </span>
                                <span
                                  className={`inline-block mt-0.5 px-2 py-0.5 rounded font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                    formatMarkToGradeLetter(res.kihon)
                                  )}`}
                                >
                                  {formatMarkToGradeLetter(res.kihon)}
                                </span>
                              </div>
                              <div className="bg-white rounded-md py-1.5 px-1.5 border border-gray-100">
                                <span className="text-[9px] text-gray-400 uppercase block">
                                  Kumite
                                </span>
                                <span
                                  className={`inline-block mt-0.5 px-2 py-0.5 rounded font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                    formatMarkToGradeLetter(res.kumite)
                                  )}`}
                                >
                                  {formatMarkToGradeLetter(res.kumite)}
                                </span>
                              </div>
                              <div className="bg-white rounded-md py-1.5 px-1.5 border border-gray-100">
                                <span className="text-[9px] text-gray-400 uppercase block">
                                  Shitei Kata
                                </span>
                                <span
                                  className={`inline-block mt-0.5 px-2 py-0.5 rounded font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                    formatMarkToGradeLetter(res.shitei_kata)
                                  )}`}
                                >
                                  {formatMarkToGradeLetter(res.shitei_kata)}
                                </span>
                                {res.shitei_kata_name && (
                                  <span className="text-[10px] text-gray-500 block truncate mt-0.5">
                                    {res.shitei_kata_name}
                                  </span>
                                )}
                              </div>
                              <div className="bg-white rounded-md py-1.5 px-1.5 border border-gray-100">
                                <span className="text-[9px] text-gray-400 uppercase block">
                                  Sentei Kata
                                </span>
                                <span
                                  className={`inline-block mt-0.5 px-2 py-0.5 rounded font-mono text-xs font-black ${getGradeLetterBadgeStyle(
                                    formatMarkToGradeLetter(res.sentei_kata)
                                  )}`}
                                >
                                  {formatMarkToGradeLetter(res.sentei_kata)}
                                </span>
                                {res.sentei_kata_name && (
                                  <span className="text-[10px] text-gray-500 block truncate mt-0.5">
                                    {res.sentei_kata_name}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-gray-200/70 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-gray-400">
                                Certificate No
                              </span>
                              <span className="font-mono text-xs font-semibold text-zinc-800">
                                {res.certificate_no || "Pending"}
                              </span>
                            </div>
                          </div>

                          {res.remarks && (
                            <p className="text-[11px] text-zinc-600 bg-gray-50 px-3 py-2 rounded-lg">
                              Remarks: {res.remarks}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Grading Scale Legend */}
                  <div className="bg-[#f8f9fb] border border-gray-200 rounded-xl p-3.5 sm:p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">
                      Grading Key (Grade Ranges)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {GRADING_LETTER_SCALE.map((item) => (
                        <div
                          key={item.letter}
                          className="flex items-center justify-between bg-white border border-gray-200/80 rounded-lg px-3 py-1.5 text-xs"
                        >
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-mono font-black text-xs ${getGradeLetterBadgeStyle(
                              item.letter
                            )}`}
                          >
                            {item.letter}
                          </span>
                          <span className="font-mono font-semibold text-zinc-700">
                            {item.range}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Official Bilingual Notice for Provisional Pass */}
                  {matchedResults.some(
                    (r) =>
                      resolveEffectiveGradingResult(r) === "provisional_pass"
                  ) && (() => {
                    const wSections = Array.from(
                      new Set(
                        matchedResults.flatMap((r) => getWGradeComponents(r))
                      )
                    );
                    return (
                      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 sm:p-5 space-y-3 text-left">
                        <div className="space-y-2">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                                PROVISIONAL PASS
                              </p>
                              {wSections.length > 0 && (
                                <span className="text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
                                  W Grade: {wSections.join(", ")}
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-zinc-700 mt-1 leading-relaxed">
                              Awarded subject to successful completion of the remaining examination requirements within the prescribed period.
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-blue-950">
                              Re-examination &amp; Registration Notice:
                            </p>
                            <p className="text-xs sm:text-sm text-zinc-700 mt-0.5 leading-relaxed">
                              To finalize this result, the candidate must appear for and pass the incomplete practical examination component at the next scheduled Black Belt grading examination. A re-grading fee is not required; only the registration fee of LKR 5,000 is payable.
                            </p>
                          </div>
                        </div>
                        <div className="pt-2.5 border-t border-blue-200/70 space-y-2">
                          <div>
                            <p className="text-xs font-bold text-blue-800">
                              තාවකාලික සමත්භාවය (කොන්දේසි සහිත)
                            </p>
                            <p className="text-xs sm:text-sm text-zinc-700 mt-1 leading-relaxed">
                              නියමිත කාලසීමාව තුළ ඉතිරි පරීක්ෂණ අවශ්‍යතා සාර්ථකව සම්පූර්ණ කිරීමේ කොන්දේසිය මත ප්‍රදානය කරනු ලැබේ.
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-blue-950">
                              නැවත පරීක්ෂණ සහ ලියාපදිංචි දැන්වීම:
                            </p>
                            <p className="text-xs sm:text-sm text-zinc-700 mt-0.5 leading-relaxed">
                              මෙම ප්‍රතිඵලය ස්ථිර කර ගැනීම සඳහා, අපේක්ෂකයා මීළඟට පැවැත්වෙන කළු පටි ශ්‍රේණි පරීක්ෂණයට සහභාගී වී සමත් නොවූ ප්‍රායෝගික පරීක්ෂණ කොටසට නැවත මුහුණ දී සමත් විය යුතුය. ඒ සඳහා නැවත ශ්‍රේණි පරීක්ෂණ ගාස්තුවක් අය නොකෙරෙන අතර, ලියාපදිංචි ගාස්තුව වන රු. 5,000 ක මුදල පමණක් ගෙවිය යුතුය.
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      </div>

      {/* On-screen Sheet Preview Modal (Hidden when printing) */}
      {sheetPreviewOpen && matchedPlayer && (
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
                  <FaPrint /> <span className="hidden xs:inline sm:inline">Print / PDF</span>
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
                player={matchedPlayer}
                results={matchedResults}
                eventMap={publishedEventMap}
              />
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Print-Only Official A4 Sheet (ONLY this prints!) */}
      {matchedPlayer && (
        <div className="hidden print:block p-0 m-0">
          <PrintableResultSheet
            player={matchedPlayer}
            results={matchedResults}
            eventMap={publishedEventMap}
          />
        </div>
      )}
    </div>
  );
}
