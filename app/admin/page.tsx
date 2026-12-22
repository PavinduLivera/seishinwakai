"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  FaUsers,
  FaUserCheck,
  FaShoppingBag,
  FaCalendarAlt,
  FaPlus,
  FaBuilding,
  FaUserTie,
  FaFileExcel,
  FaQrcode,
  FaPaperPlane,
  FaChartPie,
  FaChartBar,
  FaExternalLinkAlt,
  FaListUl,
  FaGlobe,
  FaEyeSlash,
} from "react-icons/fa";
import {
  DemoAdminUser,
  getApprovalRequests,
  getDemoAdminUser,
  getDojos,
  getInstructors,
  getPlayers,
  getGradingEvents,
  getGradingResults,
  getOrders,
  isChiefInstructor,
  togglePublishGrading,
} from "@/lib/adminStore";
import {
  ApprovalRequest,
  BELT_RANKS,
  DojoBranch,
  InstructorAccount,
  Player,
  GradingEvent,
  GradingResult,
  StoreOrder,
  formatGradingResultLabel,
  getBeltBadgeStyle,
  getGradingResultBadgeStyle,
  isAssociationMember,
  isMemberPlayer,
} from "@/lib/types";
import {
  ResolvedStoreBuyer,
  resolveStoreBuyerIdentity,
} from "@/lib/qrIdentity";
import QrScannerModal from "@/app/components/QrScannerModal";

interface DonutSegment {
  label: string;
  count: number;
  color: string;
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<DemoAdminUser | null>(null);
  const [dojos, setDojos] = useState<DojoBranch[]>([]);
  const [instructors, setInstructors] = useState<InstructorAccount[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [gradings, setGradings] = useState<GradingEvent[]>([]);
  const [results, setResults] = useState<GradingResult[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [tableDojoFilter, setTableDojoFilter] = useState<string>("all");
  const [quickQuery, setQuickQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedBuyer, setScannedBuyer] = useState<ResolvedStoreBuyer | null>(
    null
  );

  const isChief = isChiefInstructor(currentUser);

  // Mouse-tracking 3D spring values for the Glowing Countdown Orb
  const hubCardRef = useRef<HTMLDivElement | null>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 170, damping: 20, mass: 0.6 });
  const springY = useSpring(mouseY, { stiffness: 170, damping: 20, mass: 0.6 });

  const orbX = useTransform(springX, [-1, 1], [-16, 16]);
  const orbY = useTransform(springY, [-1, 1], [-14, 14]);
  const orbRotateY = useTransform(springX, [-1, 1], [-18, 18]);
  const orbRotateX = useTransform(springY, [-1, 1], [18, -18]);
  const auraX = useTransform(springX, [-1, 1], [-26, 26]);
  const auraY = useTransform(springY, [-1, 1], [-22, 22]);
  const glareX = useTransform(springX, [-1, 1], [-22, 22]);
  const glareY = useTransform(springY, [-1, 1], [-22, 22]);

  const handleHubMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = hubCardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(Math.max(-1, Math.min(1, nx)));
    mouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleHubMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  useEffect(() => {
    const user = getDemoAdminUser();
    const chief = isChiefInstructor(user);
    const branch = user?.dojo_name;

    setCurrentUser(user);

    const allDojos = getDojos();
    const allPlayers = getPlayers();
    const allApprovals = getApprovalRequests();
    const allResults = getGradingResults();
    const allOrders = getOrders();

    setDojos(
      chief ? allDojos : branch ? allDojos.filter((d) => d.name === branch) : []
    );
    setInstructors(getInstructors());
    setPlayers(
      chief
        ? allPlayers
        : branch
        ? allPlayers.filter((p) => p.dojo_name === branch)
        : []
    );
    setApprovals(
      chief
        ? allApprovals
        : branch
        ? allApprovals.filter((a) => a.dojo_name === branch)
        : []
    );
    setGradings(getGradingEvents());
    setResults(
      chief
        ? allResults
        : branch
        ? allResults.filter((r) => r.dojo_name === branch)
        : []
    );
    setOrders(
      chief
        ? allOrders
        : allOrders.filter(
            (o) =>
              (branch && o.dojo_branch === branch) ||
              (user?.instructor_id && o.instructor_id === user.instructor_id)
          )
    );
  }, []);

  const associationMembers = players.filter((p) => isAssociationMember(p));
  const activePlayers = associationMembers.filter((p) => p.status === "active").length;
  const activePlayerRoleCount = players.filter(
    (p) => p.status === "active" && isMemberPlayer(p)
  ).length;
  const activeInstructorsCount = instructors.filter(
    (i) => i.status === "active"
  ).length;
  const pendingApprovals = approvals.filter((a) => a.status === "pending").length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;

  // Belt Distribution Donut Groups (Seishinwakai Brand Palette)
  const beltSegments: DonutSegment[] = useMemo(() => {
    const beginner = players.filter((p) =>
      ["10th Kyu - White", "9th Kyu - Yellow", "8th Kyu - Yellow", "7th Kyu - Orange"].includes(
        p.current_belt
      )
    ).length;
    const intermediate = players.filter((p) =>
      ["6th Kyu - Green", "5th Kyu - Blue", "4th Kyu - Purple"].includes(
        p.current_belt
      )
    ).length;
    const brown = players.filter((p) =>
      ["3rd Kyu - Brown", "2nd Kyu - Brown", "1st Kyu - Brown"].includes(
        p.current_belt
      )
    ).length;
    const black = players.filter((p) => p.current_belt.includes("Black")).length;

    return [
      { label: "Junior Kyu", count: beginner, color: "#059c40" },
      { label: "Senior Kyu", count: intermediate, color: "#121212" },
      { label: "Brown Belts", count: brown, color: "#d22b2b" },
      { label: "Black Belts", count: black, color: "#7dd3a0" },
    ].filter((seg) => seg.count > 0);
  }, [players]);

  // SVG Donut Geometry
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const totalDonutCount = beltSegments.reduce((s, seg) => s + seg.count, 0) || 1;
  const donutArcs = useMemo(() => {
    let offsetAcc = 0;
    return beltSegments.map((seg) => {
      const length = (seg.count / totalDonutCount) * donutCircumference;
      const arc = {
        ...seg,
        dashArray: `${Math.max(length - 4, 2)} ${donutCircumference}`,
        dashOffset: -offsetAcc,
      };
      offsetAcc += length;
      return arc;
    });
  }, [beltSegments, totalDonutCount, donutCircumference]);

  // Dojo Branch Stats for Striped Analysis Card
  const dojoStats = useMemo(() => {
    const list = dojos.slice(0, 3).map((d) => ({
      id: d.id,
      shortName: d.name.split("-")[0].trim(),
      fullName: d.name,
      count: players.filter((p) => p.dojo_id === d.id).length,
    }));
    const maxCount = Math.max(...list.map((d) => d.count), 1);
    return list.map((d) => ({
      ...d,
      heightPct: Math.max(30, Math.round((d.count / maxCount) * 100)),
    }));
  }, [dojos, players]);

  // Next Upcoming Grading Event & Live Countdown
  const featuredGrading = useMemo(() => {
    if (gradings.length === 0) return null;
    const todayIso = new Date().toISOString().split("T")[0];
    const upcoming = [...gradings]
      .filter((g) => g.grading_date >= todayIso)
      .sort((a, b) => a.grading_date.localeCompare(b.grading_date));
    if (upcoming.length > 0) return upcoming[0];
    return [...gradings].sort((a, b) =>
      b.grading_date.localeCompare(a.grading_date)
    )[0];
  }, [gradings]);

  const countdownInfo = useMemo(() => {
    if (!featuredGrading) {
      return { value: "—", label: "No Exam", isPast: false };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const examDate = new Date(`${featuredGrading.grading_date}T00:00:00`);
    const diffDays = Math.round(
      (examDate.getTime() - today.getTime()) / 86400000
    );
    if (diffDays === 0) return { value: "TODAY", label: "Exam Day", isPast: false };
    if (diffDays === 1) return { value: "1", label: "Day Left", isPast: false };
    if (diffDays > 1)
      return { value: String(diffDays), label: "Days Left", isPast: false };
    return {
      value: `${Math.abs(diffDays)}d`,
      label: "Ago",
      isPast: true,
    };
  }, [featuredGrading]);

  const featuredCandidateCount = useMemo(() => {
    if (!featuredGrading) return 0;
    return results.filter((r) => r.grading_event_id === featuredGrading.id)
      .length;
  }, [featuredGrading, results]);

  const handleQuickTogglePublish = () => {
    if (!featuredGrading || !isChief) return;
    setGradings(togglePublishGrading(featuredGrading.id));
  };

  const handleDashboardQrScan = (decodedText: string) => {
    setScannerOpen(false);
    const { buyer } = resolveStoreBuyerIdentity(
      decodedText,
      players,
      instructors
    );
    if (buyer) {
      setScannedBuyer(buyer);
      setQuickQuery(
        buyer.type === "player"
          ? buyer.player.reg_no
          : buyer.instructor.instructor_code
      );
    } else {
      setQuickQuery(decodedText);
      setScannedBuyer(null);
    }
  };

  // Quick Hub Search Match
  const quickMatch = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return null;
    return (
      players.find(
        (p) =>
          p.reg_no.toLowerCase().includes(q) ||
          p.full_name.toLowerCase().includes(q)
      ) ?? null
    );
  }, [quickQuery, players]);

  // Filtered Table Students
  const tablePlayers = useMemo(() => {
    return players.filter(
      (p) => tableDojoFilter === "all" || p.dojo_name === tableDojoFilter
    );
  }, [players, tableDojoFilter]);

  const getLatestGradingForPlayer = (playerId: string) => {
    return results.find((r) => r.player_id === playerId) ?? null;
  };

  const getBeltStepCount = (belt: string): number => {
    const idx = BELT_RANKS.indexOf(belt as (typeof BELT_RANKS)[number]);
    if (idx === -1) return 1;
    return Math.min(10, Math.max(1, idx + 1));
  };

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Page Title & Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-zinc-950 tracking-tight">
            {isChief ? "Dojo Control Board" : `${currentUser?.dojo_name || "Branch"} Overview`}
          </h1>
          {!isChief && currentUser && (
            <p className="text-xs text-zinc-500 mt-0.5">
              Signed in as {currentUser.name} ({currentUser.instructor_code}) • View-only branch dashboard
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-gray-200/80 shadow-xs px-4 py-2.5 rounded-full text-xs font-semibold text-zinc-700">
            <FaCalendarAlt className="text-dojo-green" />
            <span>{formattedDate}</span>
          </div>

          {isChief ? (
            <Link
              href="/admin/members"
              className="inline-flex items-center gap-1.5 bg-[#101311] hover:bg-black text-white px-4 py-2.5 rounded-full text-xs font-semibold transition-all shadow-sm"
            >
              <FaPlus className="text-[10px] text-dojo-green" /> Add Member
            </Link>
          ) : (
            <Link
              href="/admin/order-gear"
              className="inline-flex items-center gap-1.5 bg-dojo-green hover:bg-[#048436] text-white px-4 py-2.5 rounded-full text-xs font-semibold transition-all shadow-sm"
            >
              <FaShoppingBag className="text-[10px]" /> Order Gear (Instructor Price)
            </Link>
          )}
        </div>
      </div>

      {/* Main Bento Grid: Left 8 Cols + Right 4 Cols Tall Dark Hub */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN (8 Cols) */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* 1. Dark Glowing Hero Metrics Card */}
          <div
            className="bg-[#0c0f0d] text-white rounded-[28px] p-6 sm:p-7 border border-zinc-800/80 shadow-xl relative overflow-hidden"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 75% 55% at 50% 112%, rgba(5, 156, 64, 0.52) 0%, rgba(5, 156, 64, 0.14) 45%, transparent 72%)",
            }}
          >
            <div className="relative z-10 space-y-6">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Seishinwakai Performance
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Live overview across {dojos.length} dojo branches, {instructors.length} instructors, grading results, and store orders.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Inner Stat 1: Active Members */}
                <Link
                  href="/admin/members"
                  className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-2xl p-4 transition-all group"
                >
                  <div className="flex items-center gap-2 text-xs text-zinc-300 font-medium">
                    <span className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center text-dojo-green">
                      <FaUsers className="text-xs" />
                    </span>
                    <span>Active Members</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-semibold tracking-tight text-white">
                      {activePlayers}
                    </span>
                    <span className="text-xs text-emerald-400 font-medium">
                      / {associationMembers.length} total
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 mt-1.5">
                    {activePlayerRoleCount} Players • {activeInstructorsCount} Instructors
                  </p>
                </Link>

                {/* Inner Stat 2: Approval Requests */}
                {isChief ? (
                  <Link
                    href="/admin/approvals"
                    className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-2xl p-4 transition-all group"
                  >
                    <div className="flex items-center gap-2 text-xs text-zinc-300 font-medium">
                      <span className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center text-amber-400">
                        <FaUserCheck className="text-xs" />
                      </span>
                      <span>Approval Requests</span>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight text-white">
                        {pendingApprovals}
                      </span>
                      <span className="text-xs text-amber-400 font-medium">
                        pending review
                      </span>
                    </div>
                  </Link>
                ) : (
                  <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
                    <div className="flex items-center gap-2 text-xs text-zinc-300 font-medium">
                      <span className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center text-amber-400">
                        <FaUserCheck className="text-xs" />
                      </span>
                      <span>Approval Requests</span>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight text-white">
                        {pendingApprovals}
                      </span>
                      <span className="text-xs text-amber-400 font-medium">
                        for your branch
                      </span>
                    </div>
                  </div>
                )}

                {/* Inner Stat 3: Pending Orders */}
                <Link
                  href="/admin/orders"
                  className="bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-2xl p-4 transition-all group"
                >
                  <div className="flex items-center gap-2 text-xs text-zinc-300 font-medium">
                    <span className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center text-dojo-red">
                      <FaShoppingBag className="text-xs" />
                    </span>
                    <span>Pending Orders</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-3xl font-semibold tracking-tight text-white">
                      {pendingOrders}
                    </span>
                    <span className="text-xs text-red-400 font-medium">
                      of {orders.length} orders
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* 2. Middle 2-Col Analytics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1">
            {/* Belt Distribution Donut Card */}
            <div className="bg-white rounded-[28px] p-5 sm:p-6 border border-gray-200/60 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs">
                    <FaChartPie />
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Belt Distribution
                  </h3>
                </div>
                <Link
                  href="/admin/players"
                  className="text-[11px] font-semibold text-zinc-500 bg-[#f4f6f8] hover:bg-gray-200/70 px-3 py-1 rounded-full transition-colors"
                >
                  All Ranks
                </Link>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-4 my-2">
                {/* Pure SVG Donut */}
                <div className="relative h-36 w-36 shrink-0">
                  <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r={donutRadius}
                      fill="none"
                      stroke="#f1f5f3"
                      strokeWidth="15"
                    />
                    {donutArcs.map((arc) => (
                      <circle
                        key={arc.label}
                        cx="72"
                        cy="72"
                        r={donutRadius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="15"
                        strokeLinecap="round"
                        strokeDasharray={arc.dashArray}
                        strokeDashoffset={arc.dashOffset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold text-zinc-950 leading-none">
                      {players.length}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-medium mt-1">
                      Students
                    </span>
                  </div>
                </div>

                {/* Legend */}
                <div className="w-full sm:flex-1 space-y-2.5">
                  {beltSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 text-zinc-600 font-medium">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className="font-bold text-zinc-950">{seg.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-zinc-400 pt-3 border-t border-gray-100 mt-2">
                Calculated from active Kyu &amp; Dan profiles across all dojos
              </p>
            </div>

            {/* Dojo Distribution Soft Mint Card (Signature Striped Bars!) */}
            <div className="bg-[#e3f7ea] rounded-[28px] p-5 sm:p-6 border border-[#c6edd4] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 rounded-full bg-white text-dojo-green flex items-center justify-center text-xs shadow-xs">
                    <FaChartBar />
                  </span>
                  <h3 className="text-sm font-semibold text-zinc-950">
                    Dojo Branches
                  </h3>
                </div>
                <Link
                  href="/admin/dojos"
                  className="text-[11px] font-semibold text-zinc-700 bg-white/80 hover:bg-white px-3 py-1 rounded-full transition-colors"
                >
                  {dojos.length} Active
                </Link>
              </div>

              {/* 3 Signature Visual Columns */}
              <div className="grid grid-cols-3 gap-3 items-end h-44 pt-4">
                {dojoStats.map((branch, idx) => {
                  const barStyle =
                    idx === 0
                      ? "dojo-stripes border border-dojo-green/30"
                      : idx === 1
                      ? "bg-[#121212] shadow-lg"
                      : "bg-gradient-to-b from-white to-white/40 border border-white";

                  return (
                    <Link
                      key={branch.id}
                      href="/admin/dojos"
                      className="flex flex-col items-center justify-end h-full gap-2 group"
                    >
                      <span className="bg-white text-zinc-900 text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-xs truncate max-w-full">
                        {branch.shortName}{" "}
                        <strong className="text-dojo-green">{branch.count}</strong>
                      </span>
                      <div
                        className={`w-full rounded-2xl transition-transform duration-300 group-hover:-translate-y-1 ${barStyle}`}
                        style={{ height: `${branch.heightPct}%` }}
                      />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 Cols) — Next Grading Countdown & Mouse-Tracking 3D Orb Hub */}
        <div
          ref={hubCardRef}
          onMouseMove={handleHubMouseMove}
          onMouseLeave={handleHubMouseLeave}
          className="xl:col-span-4 bg-[#0c0f0d] text-white rounded-[28px] p-6 border border-zinc-800/80 shadow-xl flex flex-col justify-between gap-5 relative overflow-hidden"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 34%, rgba(5, 156, 64, 0.22) 0%, transparent 58%)",
          }}
        >
          {/* Top Header */}
          <div className="flex items-center justify-between relative z-10">
            <Link
              href="/results"
              target="_blank"
              title="Open Public Results Portal"
              className="h-9 w-9 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/10 flex items-center justify-center text-xs text-zinc-300 transition-colors"
            >
              <FaExternalLinkAlt />
            </Link>
            <span className="text-sm font-semibold tracking-tight text-white">
              Next Grading Hub
            </span>
            {isChief ? (
              <Link
                href="/admin/gradings"
                title="Manage Grading Events"
                className="h-9 w-9 rounded-full bg-white/[0.06] hover:bg-dojo-green border border-white/10 flex items-center justify-center text-xs text-white transition-colors"
              >
                <FaPlus />
              </Link>
            ) : (
              <span className="h-9 w-9" />
            )}
          </div>

          {/* Interactive Mouse-Tracking 3D Countdown Orb */}
          <div
            className="flex flex-col items-center text-center py-1 relative z-10"
            style={{ perspective: "750px" }}
          >
            <div className="relative h-40 w-40 flex items-center justify-center mb-4">
              {/* Mouse-tracking Outer Emerald & Crimson Aura */}
              <motion.div
                style={{ x: auraX, y: auraY }}
                animate={{ scale: [1, 1.07, 1] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full blur-2xl opacity-75 pointer-events-none"
              >
                <div
                  className="w-full h-full rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 35% 35%, #22c55e, #059c40 55%, rgba(210,43,43,0.5) 100%)",
                  }}
                />
              </motion.div>

              {/* Glossy 3D Tracking Sphere */}
              <motion.div
                style={{
                  x: orbX,
                  y: orbY,
                  rotateX: orbRotateX,
                  rotateY: orbRotateY,
                  transformStyle: "preserve-3d",
                  background:
                    "radial-gradient(circle at 30% 28%, #bbf7d0 0%, #22c55e 28%, #059c40 62%, #07190e 95%)",
                  boxShadow:
                    "inset -10px -12px 24px rgba(0,0,0,0.65), inset 8px 8px 20px rgba(255,255,255,0.42), 0 18px 36px rgba(5,156,64,0.28)",
                }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                className="relative h-32 w-32 rounded-full border border-white/30 flex flex-col items-center justify-center overflow-hidden select-none cursor-default"
              >
                {/* Dynamic Specular Light Glare following mouse */}
                <motion.div
                  style={{ x: glareX, y: glareY }}
                  className="pointer-events-none absolute -top-6 -left-6 h-24 w-24 rounded-full bg-white/40 blur-xl"
                />

                <span className="relative z-10 text-3xl font-black text-white drop-shadow leading-none tracking-tight">
                  {countdownInfo.value}
                </span>
                <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.2em] text-white/95 mt-1">
                  {countdownInfo.label}
                </span>
              </motion.div>
            </div>

            <p className="text-sm font-semibold text-white line-clamp-1 px-2">
              {featuredGrading ? featuredGrading.title : "No Grading Scheduled"}
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              {featuredGrading
                ? `${featuredGrading.grading_date} • ${featuredCandidateCount} candidate${
                    featuredCandidateCount === 1 ? "" : "s"
                  }`
                : "Create a grading event to start countdown"}
            </p>
          </div>

          {/* 2 Glass Quick Action Tiles: Publish Status + Gradings */}
          <div className="grid grid-cols-2 gap-3 relative z-10">
            <button
              type="button"
              disabled={!featuredGrading || !isChief}
              onClick={handleQuickTogglePublish}
              title={
                isChief
                  ? "Toggle public results visibility"
                  : "Only Chief Instructor can publish results"
              }
              className={`border rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-center transition-all ${
                isChief ? "cursor-pointer" : "cursor-default"
              } disabled:opacity-60 ${
                featuredGrading?.is_published
                  ? "bg-dojo-green/15 hover:bg-dojo-green/25 border-dojo-green/40"
                  : "bg-white/[0.04] hover:bg-white/[0.09] border-white/10"
              }`}
            >
              <span
                className={`h-9 w-9 rounded-xl flex items-center justify-center text-sm ${
                  featuredGrading?.is_published
                    ? "bg-dojo-green text-white"
                    : "bg-amber-400/20 text-amber-300"
                }`}
              >
                {featuredGrading?.is_published ? <FaGlobe /> : <FaEyeSlash />}
              </span>
              <span className="text-xs font-semibold text-zinc-100">
                {featuredGrading?.is_published
                  ? "Published Live"
                  : isChief
                  ? "Publish Results"
                  : "Draft Status"}
              </span>
            </button>

            <Link
              href="/admin/gradings"
              className="bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 text-center transition-all"
            >
              <span className="h-9 w-9 rounded-xl bg-dojo-green/20 text-emerald-400 flex items-center justify-center text-sm">
                <FaFileExcel />
              </span>
              <span className="text-xs font-semibold text-zinc-100">
                {isChief ? "Excel & Sheet" : "View Gradings"}
              </span>
            </Link>
          </div>

          {/* Quick Student Lookup + QR Scan Bar */}
          <div className="space-y-2 relative z-10">
            {scannedBuyer ? (
              <Link
                href={
                  scannedBuyer.type === "instructor"
                    ? "/admin/instructors"
                    : "/admin/players"
                }
                className="flex items-center justify-between gap-2 bg-dojo-green/15 border border-dojo-green/40 rounded-xl px-3.5 py-2 text-xs hover:bg-dojo-green/25 transition-colors"
              >
                <span className="truncate font-semibold text-emerald-200">
                  {scannedBuyer.type === "instructor"
                    ? `${scannedBuyer.instructor.name} (${scannedBuyer.instructor.instructor_code})`
                    : `${scannedBuyer.player.full_name} (${scannedBuyer.player.reg_no})`}
                </span>
                <span className="text-[10px] font-bold text-white shrink-0">
                  {scannedBuyer.type === "instructor"
                    ? "Sensei →"
                    : `${scannedBuyer.player.current_belt.split("-")[0]} →`}
                </span>
              </Link>
            ) : (
              quickMatch && (
                <Link
                  href="/admin/players"
                  className="flex items-center justify-between gap-2 bg-dojo-green/15 border border-dojo-green/40 rounded-xl px-3.5 py-2 text-xs hover:bg-dojo-green/25 transition-colors"
                >
                  <span className="truncate font-semibold text-emerald-200">
                    {quickMatch.full_name} ({quickMatch.reg_no})
                  </span>
                  <span className="text-[10px] font-bold text-white shrink-0">
                    {quickMatch.current_belt.split("-")[0]} →
                  </span>
                </Link>
              )
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                router.push("/admin/players");
              }}
              className="flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-full pl-4 pr-1.5 py-1.5 focus-within:border-dojo-green transition-colors"
            >
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  if (scannedBuyer) setScannedBuyer(null);
                }}
                placeholder="Lookup Membership No or scan QR..."
                className="flex-1 bg-transparent text-xs text-white placeholder-zinc-500 outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                title="Scan Student or Instructor QR"
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 flex items-center justify-center text-xs transition-colors cursor-pointer shrink-0"
              >
                <FaQrcode />
              </button>
              <button
                type="submit"
                aria-label="Go to players"
                className="h-8 w-8 rounded-full bg-dojo-green hover:bg-emerald-500 text-white flex items-center justify-center text-xs transition-colors cursor-pointer shrink-0"
              >
                <FaPaperPlane className="text-[11px]" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Modern Table Card (Segmented Belt Progress Bars!) */}
      <div className="bg-white rounded-[28px] p-5 sm:p-6 border border-gray-200/60 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-full bg-[#e3f7ea] text-dojo-green flex items-center justify-center text-xs">
              <FaListUl />
            </span>
            <h2 className="text-base font-semibold text-zinc-950">
              Students &amp; Belt Progression
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tableDojoFilter}
              onChange={(e) => setTableDojoFilter(e.target.value)}
              className="flex-1 sm:flex-initial text-xs font-semibold text-zinc-700 bg-[#f4f6f8] border border-gray-200/80 rounded-full px-3.5 py-2 outline-none cursor-pointer"
            >
              <option value="all">All Dojos</option>
              {dojos.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
            <Link
              href="/admin/players"
              className="text-xs font-semibold text-dojo-green hover:underline px-2 shrink-0"
            >
              View All
            </Link>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[11px] font-medium text-zinc-400 border-b border-gray-100">
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 px-4">Dojo Branch</th>
                <th className="py-3 px-4">Current Rank</th>
                <th className="py-3 px-4">Belt Journey</th>
                <th className="py-3 px-4">Latest Exam</th>
                <th className="py-3 pl-4 text-right">Membership No</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/80 text-sm">
              {tablePlayers.slice(0, 6).map((player) => {
                const filledBars = getBeltStepCount(player.current_belt);
                const latestExam = getLatestGradingForPlayer(player.id);
                const isBlackBelt = player.current_belt.includes("Black");
                const initials = player.full_name
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <tr
                    key={player.id}
                    className="hover:bg-[#f8faf9] transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-9 w-9 rounded-full bg-[#101311] text-white text-xs font-bold flex items-center justify-center shrink-0"
                          style={{
                            backgroundImage:
                              "radial-gradient(circle at 30% 30%, rgba(5, 156, 64, 0.7), transparent 75%)",
                          }}
                        >
                          {initials}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900 leading-tight">
                            {player.full_name}
                          </p>
                          <p className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5">
                            <FaUserTie className="text-[9px]" />{" "}
                            {player.sensei_name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-medium text-zinc-600">
                      <span className="inline-flex items-center gap-1.5">
                        <FaBuilding className="text-dojo-green text-[10px]" />
                        {player.dojo_name}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${getBeltBadgeStyle(
                          player.current_belt
                        )}`}
                      >
                        {player.current_belt}
                      </span>
                    </td>

                    {/* Signature Segmented Vertical Progress Bars */}
                    <td className="py-3.5 px-4">
                      <div
                        className="flex items-center gap-1"
                        title={`Rank level ${filledBars} / 10`}
                      >
                        {Array.from({ length: 10 }, (_, i) => (
                          <span
                            key={i}
                            className={`h-4 w-1.5 rounded-full transition-colors ${
                              i < filledBars
                                ? isBlackBelt
                                  ? "bg-[#121212]"
                                  : "bg-dojo-green"
                                : "bg-gray-200"
                            }`}
                          />
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {latestExam ? (
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full whitespace-nowrap ${getGradingResultBadgeStyle(
                            latestExam.result
                          )}`}
                        >
                          {formatGradingResultLabel(latestExam.result)}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>

                    <td className="py-3.5 pl-4 text-right font-mono text-xs font-bold text-zinc-700">
                      {player.reg_no}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {tablePlayers.slice(0, 6).map((player) => {
            const filledBars = getBeltStepCount(player.current_belt);
            const latestExam = getLatestGradingForPlayer(player.id);
            const isBlackBelt = player.current_belt.includes("Black");
            const initials = player.full_name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <Link
                key={player.id}
                href="/admin/players"
                className="block rounded-2xl border border-gray-100 bg-[#f8faf9] p-3.5 space-y-3 hover:border-gray-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="h-9 w-9 rounded-full bg-[#101311] text-white text-xs font-bold flex items-center justify-center shrink-0"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle at 30% 30%, rgba(5, 156, 64, 0.7), transparent 75%)",
                      }}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 text-sm truncate">
                        {player.full_name}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono">
                        {player.reg_no}
                      </p>
                    </div>
                  </div>
                  {latestExam && (
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${getGradingResultBadgeStyle(
                        latestExam.result
                      )}`}
                    >
                      {formatGradingResultLabel(latestExam.result)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <FaBuilding className="text-dojo-green text-[10px] shrink-0" />
                    <span className="truncate">{player.dojo_name}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <FaUserTie className="text-[9px] shrink-0" />
                    <span className="truncate">{player.sensei_name}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-200/70">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${getBeltBadgeStyle(
                      player.current_belt
                    )}`}
                  >
                    {player.current_belt}
                  </span>
                  <div
                    className="flex items-center gap-1"
                    title={`Rank level ${filledBars} / 10`}
                  >
                    {Array.from({ length: 10 }, (_, i) => (
                      <span
                        key={i}
                        className={`h-3.5 w-1.5 rounded-full ${
                          i < filledBars
                            ? isBlackBelt
                              ? "bg-[#121212]"
                              : "bg-dojo-green"
                            : "bg-gray-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
      {/* QR Scanner Modal for Dashboard Quick Lookup */}
      {scannerOpen && (
        <QrScannerModal
          title="Scan Student or Instructor QR"
          subtitle="Scan a Seishinwakai QR ID card to instantly identify the member."
          onScanSuccess={handleDashboardQrScan}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
