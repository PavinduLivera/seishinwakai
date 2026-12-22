"use client";

import Link from "next/link";
import {
  FaAward,
  FaBuilding,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationCircle,
  FaExternalLinkAlt,
  FaGraduationCap,
  FaPhoneAlt,
  FaShieldAlt,
  FaUserCheck,
  FaUserTie,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  GradingEvent,
  GradingResult,
  InstructorAccount,
  Player,
  PlayerAchievement,
  calculateAgeFromDob,
  formatGradingResultLabel,
  getActiveMembershipFeeYear,
  getAnnualFeeStatus,
  getBeltBadgeStyle,
  getGradingResultBadgeStyle,
  getMemberDisplayName,
  getMemberInitials,
  hasValidCallingName,
  isAssociationMember,
  isBlackBelt,
  isEligibleForInstructor,
  isMemberPlayer,
} from "@/lib/types";
import {
  addPlayerAchievement,
  deletePlayerAchievement,
} from "@/lib/adminStore";
import { buildPlayerQrValue } from "@/lib/qrIdentity";
import QrCodeCard from "@/app/components/QrCodeCard";
import PlayerAchievementsSection from "./PlayerAchievementsSection";

interface PlayerProfileModalProps {
  player: Player;
  results: GradingResult[];
  events: GradingEvent[];
  linkedInstructor?: InstructorAccount;
  onClose: () => void;
  onEdit?: (player: Player) => void;
  canManageAchievements?: boolean;
  onPlayerUpdated?: (updatedPlayer: Player, allPlayers: Player[]) => void;
}

export default function PlayerProfileModal({
  player,
  results,
  events,
  linkedInstructor,
  onClose,
  onEdit,
  canManageAchievements = false,
  onPlayerUpdated,
}: PlayerProfileModalProps) {
  const handleAddAchievement = (achievement: PlayerAchievement) => {
    const updatedPlayers = addPlayerAchievement(player.id, achievement);
    const refreshed = updatedPlayers.find((p) => p.id === player.id);
    if (refreshed) onPlayerUpdated?.(refreshed, updatedPlayers);
  };

  const handleDeleteAchievement = (achievementId: string) => {
    const updatedPlayers = deletePlayerAchievement(player.id, achievementId);
    const refreshed = updatedPlayers.find((p) => p.id === player.id);
    if (refreshed) onPlayerUpdated?.(refreshed, updatedPlayers);
  };
  const isAssocMember = isAssociationMember(player);
  const currentYearStr = getActiveMembershipFeeYear();
  const annualFee = getAnnualFeeStatus(player, currentYearStr);
  const age = calculateAgeFromDob(player.dob);
  const emergencyName = player.emergency_name || player.guardian_name || "";
  const history = results
    .filter(
      (r) =>
        r.player_id === player.id ||
        r.reg_no.toUpperCase() === player.reg_no.toUpperCase()
    )
    .map((r) => ({
      ...r,
      event: events.find((e) => e.id === r.grading_event_id),
    }));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-dojo-black text-white p-5 flex justify-between items-start gap-3 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-14 w-14 rounded-2xl overflow-hidden bg-white/10 border border-white/15 text-white text-base font-black flex items-center justify-center shrink-0">
              {player.profile_photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={player.profile_photo_url}
                  alt={getMemberDisplayName(player)}
                  className="h-full w-full object-cover"
                />
              ) : (
                getMemberInitials(player)
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[11px] font-bold text-dojo-green">
                  {player.reg_no}
                </span>
                {!isAssocMember ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/25 text-purple-200 border border-purple-400/30">
                    Non-Member Player
                  </span>
                ) : (
                  isMemberPlayer(player) && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Player
                    </span>
                  )
                )}
                {linkedInstructor && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Instructor • {linkedInstructor.instructor_code}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black uppercase italic mt-1 truncate">
                {getMemberDisplayName(player)}
              </h2>
              {hasValidCallingName(player.calling_name) &&
                player.calling_name!.trim() !== player.full_name.trim() && (
                  <p className="text-[11px] text-emerald-300 font-medium mt-0.5 truncate">
                    Certificate Name: {player.full_name}
                  </p>
                )}
              <p className="text-xs text-gray-400 mt-0.5">
                {player.dojo_name} • {player.sensei_name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer shrink-0"
          >
            <IoMdClose className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 text-sm">
          {/* Belt, Annual Fee & Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                Current Kyu / Rank
              </span>
              <span
                className={`text-xs font-black px-3 py-1 rounded-full ${getBeltBadgeStyle(
                  player.current_belt
                )}`}
              >
                {player.current_belt}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                {currentYearStr} Annual Fee
              </span>
              {!isAssocMember ? (
                <span className="inline-flex items-center text-xs font-semibold px-3 py-1 rounded-full bg-gray-200/80 text-gray-600">
                  N/A (Non-Member)
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border ${
                    annualFee.paid
                      ? "bg-green-50 text-green-700 border-green-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {annualFee.paid ? (
                    <>
                      <FaCheckCircle className="text-[10px]" /> Paid
                      {annualFee.paid_date ? ` (${annualFee.paid_date})` : ""}
                    </>
                  ) : (
                    <>
                      <FaExclamationCircle className="text-[10px]" /> Unpaid
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1">
                Status
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-black uppercase px-3 py-1 rounded-full ${
                  player.status === "active"
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                <FaUserCheck /> {player.status}
              </span>
            </div>
          </div>

          {/* 2nd Dan+ Instructor Promotion Shortcut (Chief Instructor Only — Association Members only) */}
          {canManageAchievements &&
            isAssocMember &&
            !linkedInstructor &&
            player.status === "active" &&
            isEligibleForInstructor(player.current_belt) && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex items-center gap-2 text-amber-900">
                  <FaUserTie className="text-amber-600 shrink-0" />
                  <span>
                    <strong>Eligible for Instructor</strong> ({player.current_belt})
                  </span>
                </div>
                <Link
                  href={`/admin/instructors?promote=${player.id}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 bg-zinc-950 hover:bg-black text-white px-3 py-1.5 rounded-lg font-bold text-[11px] transition-colors"
                >
                  Promote to Instructor →
                </Link>
              </div>
            )}

          {/* Student Member QR ID Card */}
          <QrCodeCard
            badgeLabel="Student Member QR • Store & Verification"
            code={player.reg_no}
            name={player.full_name}
            subtitle={`${player.current_belt} • ${player.dojo_name}`}
            qrPayload={buildPlayerQrValue(player.reg_no)}
            accent="green"
          />

          {/* Player Bio Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-gray-50/80 border border-gray-100 p-3.5 rounded-xl space-y-1">
              <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1.5">
                <FaCalendarAlt className="text-dojo-green" /> Date of Birth &amp; Age
              </p>
              <p className="font-bold text-zinc-900">
                {player.dob || "—"}{" "}
                {age !== null && (
                  <span className="ml-1 inline-block text-[10px] font-bold bg-[#e3f7ea] text-[#047a32] px-2 py-0.5 rounded-full">
                    {age} yrs
                  </span>
                )}
              </p>
              <p className="text-gray-500">
                Joined: <span className="font-semibold text-zinc-700">{player.joined_date || "—"}</span> • {player.gender} •{" "}
                <span className="font-semibold text-zinc-700">
                  {player.nationality || "Sri Lankan"}
                </span>
              </p>
            </div>

            <div className="bg-gray-50/80 border border-gray-100 p-3.5 rounded-xl space-y-1">
              <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1.5">
                <FaPhoneAlt className="text-dojo-green" /> Contact &amp; School
              </p>
              <p className="font-bold text-zinc-900">{player.phone || "—"}</p>
              {player.attends_school && player.school_name ? (
                <p className="text-zinc-600 flex items-center gap-1.5">
                  <FaGraduationCap className="text-blue-600 shrink-0" />
                  <span className="truncate">{player.school_name}</span>
                </p>
              ) : (
                <p className="text-gray-400">Not attending school</p>
              )}
            </div>

            {/* Parent / Emergency Details */}
            <div className="sm:col-span-2 bg-amber-50/60 border border-amber-200/70 p-3.5 rounded-xl space-y-2">
              <p className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1.5">
                <FaShieldAlt /> Parent / Emergency Contact
              </p>
              {emergencyName ||
              player.emergency_phone_1 ||
              player.emergency_phone_2 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-amber-700/80 block">
                      Name &amp; Relationship
                    </span>
                    <p className="font-bold text-zinc-900">
                      {emergencyName || "—"}
                      {player.emergency_relationship && (
                        <span className="ml-1.5 text-[10px] font-semibold bg-white border border-amber-200 text-amber-800 px-2 py-0.5 rounded-full">
                          {player.emergency_relationship}
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-700/80 block">
                      Emergency Contact Numbers
                    </span>
                    <p className="font-mono font-bold text-zinc-900">
                      {player.emergency_phone_1 || player.phone || "—"}
                      {player.emergency_phone_2 && (
                        <span className="text-zinc-500 font-normal">
                          {" "}
                          / {player.emergency_phone_2}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  No parent or emergency contact recorded.
                </p>
              )}
            </div>

            {player.notes && (
              <div className="sm:col-span-2 bg-gray-50/80 border border-gray-100 p-3.5 rounded-xl">
                <p className="text-[10px] font-bold uppercase text-gray-400 flex items-center gap-1.5">
                  <FaBuilding className="text-dojo-green" /> Instructor Notes
                </p>
                <p className="text-zinc-800 mt-1">{player.notes}</p>
              </div>
            )}
          </div>

          {/* Black Belt (Dan) Certificate Registry */}
          {(() => {
            const directCerts = player.dan_certificates ?? [];
            const seenNos = new Set(
              directCerts.map((c) => c.certificate_no.trim().toUpperCase())
            );
            const gradingDanCerts = history
              .filter(
                (h) =>
                  isBlackBelt(h.awarded_belt) &&
                  (h.result === "pass" || h.result === "provisional_pass") &&
                  Boolean(h.certificate_no?.trim()) &&
                  !seenNos.has(h.certificate_no.trim().toUpperCase())
              )
              .map((h) => ({
                certificate_no: h.certificate_no.trim(),
                dan_rank: h.awarded_belt,
                issued_date: h.event?.grading_date || "",
                examiner: h.event?.examiner,
              }));
            const allDanCerts = [...directCerts, ...gradingDanCerts];
            if (allDanCerts.length === 0) return null;

            return (
              <div className="bg-zinc-950 text-white rounded-xl p-4 border border-zinc-800 space-y-2.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <FaAward /> Official Black Belt Certificate Registration
                </p>
                <div className="space-y-2">
                  {allDanCerts.map((cert, i) => (
                    <div
                      key={`${cert.certificate_no}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black text-amber-300">
                            {cert.certificate_no}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white border border-white/15">
                            {cert.dan_rank}
                          </span>
                        </div>
                        {(cert.issued_date || cert.examiner) && (
                          <p className="text-[10px] text-zinc-400 mt-1">
                            {cert.issued_date ? `Issued: ${cert.issued_date}` : ""}
                            {cert.issued_date && cert.examiner ? " • " : ""}
                            {cert.examiner || ""}
                          </p>
                        )}
                      </div>
                      <Link
                        href={`/verify-certificate?cert=${encodeURIComponent(
                          cert.certificate_no
                        )}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-dojo-green hover:bg-green-700 text-white px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        Verify <FaExternalLinkAlt className="text-[9px]" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Championship Achievements */}
          <PlayerAchievementsSection
            achievements={player.achievements ?? []}
            canEdit={canManageAchievements}
            addedBy="admin"
            compact={true}
            onAdd={handleAddAchievement}
            onDelete={handleDeleteAchievement}
          />

          {/* Grading History */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
              <FaAward className="text-dojo-red" /> Grading History ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-gray-400 bg-gray-50 p-4 rounded-xl text-center">
                No grading records found for this player yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/60 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="font-bold text-zinc-900 text-xs">
                          {h.event?.title || "Grading Examination"}
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {h.previous_belt} →{" "}
                          <span className="font-bold text-zinc-800">
                            {h.awarded_belt}
                          </span>
                        </p>
                        {h.certificate_no && (
                          <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                            Cert: {h.certificate_no}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full self-start sm:self-center whitespace-nowrap ${getGradingResultBadgeStyle(
                          h.result
                        )}`}
                      >
                        {formatGradingResultLabel(h.result)}
                      </span>
                    </div>

                    {(h.kihon || h.shitei_kata || h.sentei_kata || h.kumite) && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-gray-200/70 text-center text-[11px]">
                        <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                          <span className="block text-[9px] text-gray-400 uppercase">
                            Kihon
                          </span>
                          <span className="font-mono font-bold text-zinc-800">
                            {h.kihon || "—"}
                          </span>
                        </div>
                        <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                          <span className="block text-[9px] text-gray-400 uppercase">
                            Shitei Kata
                          </span>
                          <span className="font-mono font-bold text-zinc-800 block">
                            {h.shitei_kata || "—"}
                          </span>
                          {h.shitei_kata_name && (
                            <span className="text-[9px] text-gray-500 block truncate">
                              {h.shitei_kata_name}
                            </span>
                          )}
                        </div>
                        <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                          <span className="block text-[9px] text-gray-400 uppercase">
                            Sentei Kata
                          </span>
                          <span className="font-mono font-bold text-zinc-800 block">
                            {h.sentei_kata || "—"}
                          </span>
                          {h.sentei_kata_name && (
                            <span className="text-[9px] text-gray-500 block truncate">
                              {h.sentei_kata_name}
                            </span>
                          )}
                        </div>
                        <div className="bg-white rounded-lg p-1.5 border border-gray-100">
                          <span className="block text-[9px] text-gray-400 uppercase">
                            Kumite
                          </span>
                          <span className="font-mono font-bold text-zinc-800">
                            {h.kumite || "—"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(player)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              Edit Profile
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
