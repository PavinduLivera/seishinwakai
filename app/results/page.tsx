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
  GradingEvent,
  GradingResult,
  Player,
  getBeltBadgeStyle,
  getEventExaminers,
} from "@/lib/types";

function normalizePhone(val: string): string {
  return val.replace(/[^0-9]/g, "");
}

export default function PublicGradingResultsPage() {
  const [publishedEvents, setPublishedEvents] = useState<GradingEvent[]>([]);
  const [allResults, setAllResults] = useState<GradingResult[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);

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
    setPublishedEvents(getGradingEvents().filter((e) => e.is_published));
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

    timerRef.current = setTimeout(() => {
      setIsLoading(false);
      setSearched(true);

      if (!cleanReg) {
        setErrorMsg("Please enter your Registration Number.");
        return;
      }

      const player = players.find(
        (p) => p.reg_no.trim().toUpperCase() === cleanReg
      );

      if (!player) {
        setErrorMsg(
          "No student record found for this Registration Number. Please check and try again."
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
          player.dob.trim().toLowerCase() === cleanVerify.toLowerCase();
        const matchesPhone =
          Boolean(playerPhone) &&
          Boolean(verifyPhone) &&
          (playerPhone === verifyPhone ||
            playerPhone.endsWith(verifyPhone) ||
            verifyPhone.endsWith(playerPhone));

        if (!matchesDob && !matchesPhone) {
          setErrorMsg(
            "Registration Number and Date of Birth / Phone Number do not match our records."
          );
          return;
        }
      }

      const studentResults = allResults.filter(
        (r) =>
          (r.player_id === player.id ||
            r.reg_no.trim().toUpperCase() === cleanReg) &&
          publishedEventMap.has(r.grading_event_id) &&
          r.result !== "pending"
      );

      setMatchedPlayer(player);
      setMatchedResults(studentResults);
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
              {/* Top Input: Registration No */}
              <div className="px-3.5 pt-2.5 pb-2">
                <label
                  htmlFor="reg-no-input"
                  className="block text-[11px] font-medium text-gray-500"
                >
                  Registration No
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
                  placeholder="e.g. SWK-2026-001"
                  className="w-full pt-0.5 text-sm font-medium text-zinc-900 placeholder-gray-300 outline-none bg-transparent disabled:opacity-60"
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
                    <span className="text-gray-400 block">Registration No</span>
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
                          <th className="p-3.5">Previous Belt</th>
                          <th className="p-3.5">Awarded Belt</th>
                          <th className="p-3.5">Certificate No</th>
                          <th className="p-3.5 text-right">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {matchedResults.map((res) => {
                          const ev = publishedEventMap.get(res.grading_event_id);
                          const examiners = ev ? getEventExaminers(ev) : [];
                          const isMerit = res.result === "merit";
                          const isPass = res.result === "pass" || isMerit;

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
                                {examiners.length > 0 && (
                                  <p className="text-[11px] text-gray-400 mt-0.5">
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
                              <td className="p-3.5 text-gray-600">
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
                                  className={`inline-block text-[11px] font-bold uppercase px-2.5 py-1 rounded-full ${
                                    isMerit
                                      ? "bg-purple-100 text-purple-700"
                                      : isPass
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700"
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
                    {matchedResults.map((res) => {
                      const ev = publishedEventMap.get(res.grading_event_id);
                      const examiners = ev ? getEventExaminers(ev) : [];
                      const isMerit = res.result === "merit";
                      const isPass = res.result === "pass" || isMerit;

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
                            <span
                              className={`inline-block text-[10px] font-bold uppercase px-2.5 py-1 rounded-full shrink-0 ${
                                isMerit
                                  ? "bg-purple-100 text-purple-700"
                                  : isPass
                                  ? "bg-green-100 text-green-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {isMerit
                                ? "Merit Pass"
                                : isPass
                                ? "Passed"
                                : res.result}
                            </span>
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
                            <div className="col-span-2 pt-2 border-t border-gray-200/70 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-gray-400">
                                Certificate No
                              </span>
                              <span className="font-mono text-xs font-semibold text-zinc-800">
                                {res.certificate_no || "Pending"}
                              </span>
                            </div>
                          </div>

                          {examiners.length > 0 && (
                            <p className="text-[11px] text-gray-500">
                              <span className="text-gray-400">
                                Examiner{examiners.length > 1 ? "s" : ""}:{" "}
                              </span>
                              {examiners.join(", ")}
                            </p>
                          )}
                          {res.remarks && (
                            <p className="text-[11px] text-zinc-600 bg-gray-50 px-3 py-2 rounded-lg">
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
