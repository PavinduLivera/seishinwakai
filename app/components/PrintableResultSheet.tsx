"use client";

import { useEffect, useState } from "react";
import {
  GRADING_LETTER_SCALE,
  GradingEvent,
  GradingResult,
  Player,
  formatGradingResultLabel,
  formatMarkToGradeLetter,
  getWGradeComponents,
  resolveEffectiveGradingResult,
} from "@/lib/types";
import { buildPlayerQrValue, generateQrDataUrl } from "@/lib/qrIdentity";

interface PrintableResultSheetProps {
  player: Player;
  results: GradingResult[];
  eventMap: Map<string, GradingEvent>;
}

export default function PrintableResultSheet({
  player,
  results,
  eventMap,
}: PrintableResultSheetProps) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    generateQrDataUrl(buildPlayerQrValue(player.reg_no))
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [player.reg_no]);

  const issuedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="print:w-[210mm] print:h-[297mm] mx-auto max-w-[210mm] bg-white text-zinc-900">
      <div
        className="flex flex-col justify-between min-h-0 sm:min-h-[260mm] print:min-h-full print:h-full p-5 sm:p-12 print:px-[16mm] print:py-[15mm]"
        style={{ fontFamily: "var(--font-geist-sans), Inter, Arial, sans-serif" }}
      >
        {/* Top & Main Content */}
        <div className="space-y-6 sm:space-y-9 print:space-y-9">
          {/* Minimal Header */}
          <div className="flex flex-col sm:flex-row print:flex-row items-start justify-between gap-4 sm:gap-6 print:gap-6 pb-5 sm:pb-6 print:pb-6 border-b border-zinc-200">
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/seishinwakai-black.png"
                alt="Japan Karate Seishinwakai"
                className="h-10 sm:h-12 print:h-12 w-auto object-contain"
              />
              <div>
                <p className="text-base sm:text-lg print:text-lg font-semibold tracking-tight text-zinc-950">
                  Statement of Examination Results
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Official Kyu &amp; Dan Grading Record • Issued {issuedDate}
                </p>
              </div>
            </div>

            {qrUrl && (
              <div className="text-left sm:text-right print:text-right shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrUrl}
                  alt={`QR ${player.reg_no}`}
                  className="w-16 h-16 object-contain sm:ml-auto print:ml-auto"
                />
                <p className="font-mono text-[10px] text-zinc-400 mt-1">
                  {player.reg_no}
                </p>
              </div>
            )}
          </div>

          {/* Minimal Candidate Details */}
          <div className="grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-x-4 sm:gap-x-8 print:gap-x-8 gap-y-4 sm:gap-y-5 print:gap-y-5 text-xs pb-6 sm:pb-7 print:pb-7 border-b border-zinc-200">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Student Name
              </span>
              <span className="text-sm font-semibold text-zinc-950 mt-0.5 block">
                {player.full_name}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Membership No
              </span>
              <span className="font-mono text-sm font-semibold text-zinc-950 mt-0.5 block">
                {player.reg_no}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Current Rank
              </span>
              <span className="text-sm font-semibold text-[#059c40] mt-0.5 block">
                {player.current_belt}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Dojo Branch
              </span>
              <span className="font-medium text-zinc-800 mt-0.5 block">
                {player.dojo_name}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Instructor
              </span>
              <span className="font-medium text-zinc-800 mt-0.5 block">
                {player.sensei_name}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block">
                Date of Birth
              </span>
              <span className="font-medium text-zinc-800 mt-0.5 block">
                {player.dob || "—"}
              </span>
            </div>
          </div>

          {/* Minimal Results Table */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 mb-3">
              Examination Record
            </p>

            {results.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6">
                No published examination results found.
              </p>
            ) : (
              <div className="overflow-x-auto print:overflow-visible -mx-1 px-1 print:mx-0 print:px-0">
              <table className="w-full min-w-[560px] sm:min-w-0 print:min-w-0 text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-zinc-900 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    <th className="py-2.5 pr-3">Examination</th>
                    <th className="py-2.5 px-2">Awarded Rank</th>
                    <th className="py-2.5 px-2 text-center">Kihon</th>
                    <th className="py-2.5 px-2 text-center">Shitei Kata</th>
                    <th className="py-2.5 px-2 text-center">Sentei Kata</th>
                    <th className="py-2.5 px-2 text-center">Kumite</th>
                    <th className="py-2.5 pl-2 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {results.map((res) => {
                    const ev = eventMap.get(res.grading_event_id);

                    return (
                      <tr key={res.id}>
                        <td className="py-3.5 pr-3 align-top">
                          <p className="font-semibold text-zinc-950">
                            {ev?.title || "Grading Examination"}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            {ev?.grading_date}
                            {ev?.venue ? ` • ${ev.venue}` : ""}
                          </p>
                          {res.certificate_no && (
                            <p className="font-mono text-[10px] text-zinc-500 mt-0.5">
                              Cert: {res.certificate_no}
                            </p>
                          )}
                          {res.remarks && (
                            <p className="text-[11px] text-zinc-600 italic mt-1">
                              {res.remarks}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-2 align-top">
                          <p className="font-semibold text-zinc-950">
                            {res.awarded_belt}
                          </p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">
                            From: {res.previous_belt}
                          </p>
                        </td>
                        <td className="py-3.5 px-2 align-top text-center font-mono font-bold text-zinc-900">
                          {formatMarkToGradeLetter(res.kihon)}
                        </td>
                        <td className="py-3.5 px-2 align-top text-center">
                          <span className="font-mono font-bold text-zinc-900 block">
                            {formatMarkToGradeLetter(res.shitei_kata)}
                          </span>
                          {res.shitei_kata_name && (
                            <span className="text-[10px] text-zinc-500 block mt-0.5">
                              {res.shitei_kata_name}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-2 align-top text-center">
                          <span className="font-mono font-bold text-zinc-900 block">
                            {formatMarkToGradeLetter(res.sentei_kata)}
                          </span>
                          {res.sentei_kata_name && (
                            <span className="text-[10px] text-zinc-500 block mt-0.5">
                              {res.sentei_kata_name}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-2 align-top text-center font-mono font-bold text-zinc-900">
                          {formatMarkToGradeLetter(res.kumite)}
                        </td>
                        <td className="py-3.5 pl-2 align-top text-right">
                          {(() => {
                            const effectiveStatus =
                              resolveEffectiveGradingResult(res);
                            return (
                              <span
                                className={`font-bold uppercase text-[11px] whitespace-nowrap ${
                                  effectiveStatus === "pass"
                                    ? "text-[#059c40]"
                                    : effectiveStatus === "provisional_pass"
                                    ? "text-blue-700"
                                    : effectiveStatus === "absent"
                                    ? "text-zinc-500"
                                    : "text-[#d22b2b]"
                                }`}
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
            )}

            {/* Grading Scale / Letter Grade Range Legend */}
            <div className="mt-6 border border-zinc-200 rounded-lg px-4 py-3 bg-zinc-50/70 print:bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="font-bold uppercase tracking-[0.14em] text-zinc-500">
                  Grading Scale
                </span>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  {GRADING_LETTER_SCALE.map((item) => (
                    <span
                      key={item.letter}
                      className="inline-flex items-center gap-1.5 font-mono text-zinc-800"
                    >
                      <strong className="font-black text-zinc-950">
                        {item.letter}
                      </strong>
                      <span className="text-zinc-500">: {item.range}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Official Bilingual Notice for Provisional Pass */}
            {results.some(
              (r) => resolveEffectiveGradingResult(r) === "provisional_pass"
            ) && (() => {
              const wSections = Array.from(
                new Set(results.flatMap((r) => getWGradeComponents(r)))
              );
              return (
                <div className="mt-4 border border-blue-200 bg-blue-50/50 rounded-lg px-4 py-3.5 space-y-2.5 text-[11px] leading-relaxed">
                  <div className="space-y-1.5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold uppercase tracking-wider text-blue-900 text-[10px]">
                          PROVISIONAL PASS
                        </p>
                        {wSections.length > 0 && (
                          <span className="text-[10px] font-bold text-red-700">
                            W Grade Section{wSections.length > 1 ? "s" : ""}:{" "}
                            {wSections.join(", ")}
                          </span>
                        )}
                      </div>
                      <p className="text-zinc-700 mt-0.5">
                        Awarded subject to successful completion of the remaining examination requirements within the prescribed period.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-zinc-950 text-[10.5px]">
                        Re-examination &amp; Registration Notice:
                      </p>
                      <p className="text-zinc-700 mt-0.5">
                        To finalize this result, the candidate must appear for and pass the incomplete practical examination component at the next scheduled Black Belt grading examination. A re-grading fee is not required; only the registration fee of LKR 5,000 is payable.
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-blue-200/70 space-y-1.5">
                    <div>
                      <p className="font-bold text-blue-900 text-[11px]">
                        තාවකාලික සමත්භාවය (කොන්දේසි සහිත)
                      </p>
                      <p className="text-zinc-700 mt-0.5">
                        නියමිත කාලසීමාව තුළ ඉතිරි පරීක්ෂණ අවශ්‍යතා සාර්ථකව සම්පූර්ණ කිරීමේ කොන්දේසිය මත ප්‍රදානය කරනු ලැබේ.
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-zinc-950 text-[11px]">
                        නැවත පරීක්ෂණ සහ ලියාපදිංචි දැන්වීම:
                      </p>
                      <p className="text-zinc-700 mt-0.5">
                        මෙම ප්‍රතිඵලය ස්ථිර කර ගැනීම සඳහා, අපේක්ෂකයා මීළඟට පැවැත්වෙන කළු පටි ශ්‍රේණි පරීක්ෂණයට සහභාගී වී සමත් නොවූ ප්‍රායෝගික පරීක්ෂණ කොටසට නැවත මුහුණ දී සමත් විය යුතුය. ඒ සඳහා නැවත ශ්‍රේණි පරීක්ෂණ ගාස්තුවක් අය නොකෙරෙන අතර, ලියාපදිංචි ගාස්තුව වන රු. 5,000 ක මුදල පමණක් ගෙවිය යුතුය.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Minimal Footer Pinned to Bottom of A4 */}
        <div className="pt-5 mt-8 sm:mt-auto print:mt-auto border-t border-zinc-200 flex flex-col sm:flex-row print:flex-row sm:items-end print:items-end justify-between gap-2 sm:gap-4 print:gap-4 text-[10px] text-zinc-500">
          <div className="space-y-0.5">
            <p className="font-medium text-zinc-700">
              This is a computer-generated official statement of examination results. No signature is required.
            </p>
            <p className="text-zinc-400">
              Japan Karate Do Shotokan Ryu Seishinwakai • Sri Lanka • SLKF Reg. No: SLKF/AFF/244
            </p>
          </div>
          <span className="font-mono text-zinc-400 shrink-0">
            {player.reg_no} • {issuedDate}
          </span>
        </div>
      </div>
    </div>
  );
}
