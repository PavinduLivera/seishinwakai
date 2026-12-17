"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  FaTachometerAlt,
  FaUsers,
  FaAward,
  FaShoppingBag,
  FaSignOutAlt,
  FaLock,
  FaBars,
  FaTimes,
  FaExternalLinkAlt,
  FaUndo,
  FaClipboardCheck,
  FaBuilding,
  FaUserTie,
  FaBoxOpen,
  FaSearch,
  FaBell,
  FaStore,
  FaUserCheck,
  FaImages,
  FaCalendarAlt,
  FaChevronRight,
  FaShieldAlt,
  FaEye,
  FaShoppingCart,
} from "react-icons/fa";
import {
  DemoAdminUser,
  authenticateAdminPortal,
  getApprovalRequests,
  getCalendarEvents,
  getDemoAdminUser,
  getDojos,
  getGradingEvents,
  getOrders,
  getPlayers,
  isChiefInstructor,
  setDemoAdminUser,
  setLoggedInInstructor,
  resetAllDemoData,
} from "@/lib/adminStore";

interface AdminNotificationItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  category: "approval" | "order" | "grading" | "calendar";
  badge: string;
}

const MAIN_NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: FaTachometerAlt, chiefOnly: false },
  { label: "Approvals", href: "/admin/approvals", icon: FaUserCheck, chiefOnly: true },
  { label: "Dojos", href: "/admin/dojos", icon: FaBuilding, chiefOnly: true },
  { label: "Instructors", href: "/admin/instructors", icon: FaUserTie, chiefOnly: true },
  { label: "Players", href: "/admin/players", icon: FaUsers, chiefOnly: false },
  { label: "Gradings", href: "/admin/gradings", icon: FaAward, chiefOnly: false },
  { label: "Year Calendar", href: "/admin/calendar", icon: FaCalendarAlt, chiefOnly: false },
  { label: "Order Gear", href: "/admin/order-gear", icon: FaShoppingCart, chiefOnly: false },
  { label: "Store Products", href: "/admin/products", icon: FaBoxOpen, chiefOnly: true },
  { label: "Store Orders", href: "/admin/orders", icon: FaShoppingBag, chiefOnly: false },
  { label: "Website & Reviews", href: "/admin/website", icon: FaImages, chiefOnly: true },
];

const PUBLIC_NAV_ITEMS = [
  { label: "Results Portal", href: "/results", icon: FaClipboardCheck },
  { label: "Year Calendar", href: "/calendar", icon: FaCalendarAlt },
  { label: "Dojo Store", href: "/store", icon: FaStore },
  { label: "Public Website", href: "/", icon: FaExternalLinkAlt },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<DemoAdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  // Login form state
  const [identifier, setIdentifier] = useState("admin@seishinwakai.lk");
  const [password, setPassword] = useState("admin123");
  const [loginError, setLoginError] = useState("");

  const isChief = isChiefInstructor(user);

  const visibleNavItems = useMemo(
    () =>
      MAIN_NAV_ITEMS.filter((item) => isChief || !item.chiefOnly).map((item) =>
        !isChief && item.href === "/admin/players"
          ? { ...item, label: "My Players" }
          : item
      ),
    [isChief]
  );

  // Check if current route is restricted to Chief Instructor only
  const isRestrictedRoute = useMemo(() => {
    if (!user || isChief) return false;
    return MAIN_NAV_ITEMS.some(
      (item) => item.chiefOnly && pathname?.startsWith(item.href)
    );
  }, [user, isChief, pathname]);

  useEffect(() => {
    const currentUser = getDemoAdminUser();
    setUser(currentUser);
    setAuthChecked(true);

    const refreshNotifications = () => {
      const activeUser = getDemoAdminUser();
      const chief = isChiefInstructor(activeUser);
      const branch = activeUser?.dojo_name;

      const allPendingOrders = getOrders().filter((o) => o.status === "pending");
      const scopedPendingOrders = chief
        ? allPendingOrders
        : allPendingOrders.filter(
            (o) =>
              (branch && o.dojo_branch === branch) ||
              (activeUser?.instructor_id &&
                o.instructor_id === activeUser.instructor_id)
          );

      const pendingApprovals = chief
        ? getApprovalRequests().filter((a) => a.status === "pending")
        : [];

      const draftGradings = chief
        ? getGradingEvents().filter((g) => !g.is_published)
        : [];

      const now = new Date();
      const todayIso = now.toISOString().split("T")[0];
      const next14 = new Date(now.getTime() + 14 * 86400000)
        .toISOString()
        .split("T")[0];
      const upcomingEvents = getCalendarEvents().filter((ev) => {
        if (ev.date < todayIso || ev.date > next14) return false;
        if (chief) return true;
        return ev.dojo_name === "All Dojos" || (branch && ev.dojo_name === branch);
      });

      setPendingOrdersCount(scopedPendingOrders.length);
      setPendingApprovalsCount(pendingApprovals.length);

      const items: AdminNotificationItem[] = [
        ...pendingApprovals.map((req) => ({
          id: `app-${req.id}`,
          title: `Approval Request: ${req.full_name}`,
          subtitle: `${req.dojo_name} • Pending membership review`,
          href: "/admin/approvals",
          category: "approval" as const,
          badge: "Approval",
        })),
        ...scopedPendingOrders.map((ord) => ({
          id: `ord-${ord.id}`,
          title: `${
            ord.order_type === "instructor" ? "Instructor" : "Player"
          } Order ${ord.id}`,
          subtitle: `${ord.player_name} • Rs. ${Number(
            ord.total_amount
          ).toLocaleString()}`,
          href: "/admin/orders",
          category: "order" as const,
          badge: "Order",
        })),
        ...draftGradings.map((ev) => ({
          id: `gr-${ev.id}`,
          title: `Unpublished Grading: ${ev.title}`,
          subtitle: `${ev.grading_date} • Draft (not live on /results)`,
          href: "/admin/gradings",
          category: "grading" as const,
          badge: "Draft",
        })),
        ...upcomingEvents.map((ev) => ({
          id: `cal-${ev.id}`,
          title: `Upcoming: ${ev.title}`,
          subtitle: `${ev.date} • ${ev.venue}`,
          href: "/admin/calendar",
          category: "calendar" as const,
          badge: "Calendar",
        })),
      ];

      setNotifications(items);
    };

    refreshNotifications();
    window.addEventListener("storage", refreshNotifications);
    return () => window.removeEventListener("storage", refreshNotifications);
  }, [pathname, user?.email, user?.role]);

  // Keyboard shortcut Cmd/Ctrl + K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close notification popup when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [notifOpen]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || !user) return [];
    const items: { label: string; sub: string; href: string; badge: string }[] = [];

    visibleNavItems.forEach((nav) => {
      if (nav.label.toLowerCase().includes(q)) {
        items.push({
          label: nav.label,
          sub: "Portal Section",
          href: nav.href,
          badge: "Page",
        });
      }
    });

    if (typeof window !== "undefined") {
      getPlayers()
        .filter((p) => {
          if (!isChief && user.dojo_name && p.dojo_name !== user.dojo_name) {
            return false;
          }
          return (
            p.full_name.toLowerCase().includes(q) ||
            p.reg_no.toLowerCase().includes(q)
          );
        })
        .slice(0, 4)
        .forEach((p) => {
          items.push({
            label: p.full_name,
            sub: `${p.reg_no} • ${p.current_belt}`,
            href: "/admin/players",
            badge: "Player",
          });
        });

      if (isChief) {
        getDojos()
          .filter((d) => d.name.toLowerCase().includes(q))
          .slice(0, 2)
          .forEach((d) => {
            items.push({
              label: d.name,
              sub: d.senseiName,
              href: "/admin/dojos",
              badge: "Dojo",
            });
          });
      }
    }

    return items.slice(0, 6);
  }, [globalSearch, user, isChief, visibleNavItems]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = authenticateAdminPortal(identifier, password);
    if (res.error || !res.user) {
      setLoginError(res.error || "Invalid credentials.");
      return;
    }
    setUser(res.user);
    if (!isChiefInstructor(res.user)) {
      router.push("/admin");
    }
  };

  const handleQuickLogin = (id: string, pass: string) => {
    setLoginError("");
    const res = authenticateAdminPortal(id, pass);
    if (res.user) {
      setUser(res.user);
      router.push("/admin");
    }
  };

  const handleLogout = () => {
    setDemoAdminUser(null);
    setLoggedInInstructor(null);
    setUser(null);
    setNotifOpen(false);
  };

  const handleResetDemo = () => {
    if (
      confirm("Reset all demo data back to initial Seishinwakai sample records?")
    ) {
      resetAllDemoData();
      window.location.reload();
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#f4f6f8] flex items-center justify-center font-semibold text-sm text-zinc-500">
        Loading Seishinwakai Portal...
      </div>
    );
  }

  // --- LOGIN GATE (Clean Minimal White Design) ---
  if (!user) {
    return (
      <div className="admin-modern min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[390px] space-y-8">
          {/* Logo & Title */}
          <div className="text-center space-y-3">
            <div className="relative w-44 h-12 mx-auto">
              <Image
                src="/seishinwakai-black.png"
                alt="Seishinwakai"
                fill
                className="object-contain"
                priority
              />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-zinc-950 tracking-tight">
                Sign in to Dojo Portal
              </h1>
              <p className="text-xs text-zinc-500 mt-1">
                Chief Instructor &amp; Branch Instructor Access
              </p>
            </div>
          </div>

          {/* Clean Bordered Form Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                  Email or Instructor ID
                </label>
                <input
                  required
                  type="text"
                  placeholder="admin@seishinwakai.lk or SWK-INS-003"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl outline-none focus:border-dojo-green focus:ring-2 focus:ring-dojo-green/15 transition-all text-sm text-zinc-900 placeholder-gray-400"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (loginError) setLoginError("");
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1.5">
                  Password
                </label>
                <input
                  required
                  type="password"
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl outline-none focus:border-dojo-green focus:ring-2 focus:ring-dojo-green/15 transition-all text-sm text-zinc-900 placeholder-gray-400"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (loginError) setLoginError("");
                  }}
                />
              </div>

              {loginError && (
                <p className="text-dojo-red text-xs font-medium text-center bg-red-50 py-2 px-3 rounded-xl border border-red-100">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-dojo-green hover:bg-[#048436] text-white font-semibold text-sm py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </form>

            {/* Subtle Quick Demo Role Switch */}
            <div className="mt-6 pt-5 border-t border-gray-100 space-y-2.5">
              <p className="text-[11px] font-medium text-zinc-400 text-center">
                Quick Demo Access
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickLogin("admin@seishinwakai.lk", "admin123")
                  }
                  className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FaShieldAlt className="text-dojo-green text-[11px]" />
                    Chief Instructor
                  </span>
                  <span className="text-[10px] text-zinc-400">Full Access</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickLogin("SWK-INS-003", "instructor123")
                  }
                  className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FaUserTie className="text-zinc-500 text-[11px]" />
                    Sensei Pavindu (SWK-INS-003)
                  </span>
                  <span className="text-[10px] text-zinc-400">Moratuwa</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickLogin("SWK-INS-004", "instructor123")
                  }
                  className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FaUserTie className="text-zinc-500 text-[11px]" />
                    Sensei Tharidu (SWK-INS-004)
                  </span>
                  <span className="text-[10px] text-zinc-400">Dehiwala</span>
                </button>
              </div>
            </div>
          </div>

          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-medium text-zinc-400 hover:text-zinc-900 transition-colors"
            >
              ← Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .filter((w) => !["Shihan", "Sensei"].includes(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "SW";

  // --- AUTHENTICATED MODERN ADMIN SHELL ---
  return (
    <div className="admin-modern min-h-screen bg-[#f4f6f8] text-zinc-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Clean White Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white flex flex-col border-r border-gray-200/70 transition-transform duration-300 shrink-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="px-6 h-20 flex items-center justify-between border-b border-gray-100">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="relative w-36 h-10">
              <Image
                src="/seishinwakai-black.png"
                alt="Seishinwakai"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-zinc-400 hover:text-zinc-900 p-1.5 rounded-lg"
            aria-label="Close sidebar"
          >
            <FaTimes />
          </button>
        </div>

        {/* Role Context Badge in Sidebar */}
        <div className="px-4 pt-4">
          <div
            className={`px-3.5 py-2.5 rounded-2xl border text-xs ${
              isChief
                ? "bg-[#e3f7ea] border-[#c2edd1] text-[#047a32]"
                : "bg-amber-50 border-amber-200/80 text-amber-900"
            }`}
          >
            <p className="font-bold flex items-center gap-1.5 text-[11px]">
              {isChief ? <FaShieldAlt /> : <FaEye />}
              {isChief ? "Chief Instructor" : "Instructor (View Only)"}
            </p>
            <p className="text-[10px] opacity-80 truncate mt-0.5">
              {isChief ? "Full Management Access" : user.dojo_name}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-4 space-y-6 overflow-y-auto">
          <div>
            <p className="px-3 text-[11px] font-medium text-zinc-400 mb-2">
              {isChief ? "Main" : "My Dojo Portal"}
            </p>
            <div className="space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname?.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    style={
                      isActive
                        ? {
                            backgroundImage:
                              "radial-gradient(ellipse at 50% 120%, rgba(5, 156, 64, 0.55) 0%, transparent 65%)",
                          }
                        : undefined
                    }
                    className={`flex items-center justify-between px-4 py-3 rounded-2xl text-[13px] font-semibold transition-all ${
                      isActive
                        ? "bg-[#101311] text-white shadow-lg shadow-black/15"
                        : "text-zinc-500 hover:bg-gray-100/80 hover:text-zinc-950"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`text-sm shrink-0 ${
                          isActive ? "text-white" : "text-zinc-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.href === "/admin/orders" && pendingOrdersCount > 0 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-dojo-red text-white"
                            : "bg-red-50 text-dojo-red"
                        }`}
                      >
                        {pendingOrdersCount}
                      </span>
                    )}
                    {isChief &&
                      item.href === "/admin/approvals" &&
                      pendingApprovalsCount > 0 && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isActive
                              ? "bg-dojo-green text-white"
                              : "bg-[#e3f7ea] text-[#047a32]"
                          }`}
                        >
                          {pendingApprovalsCount}
                        </span>
                      )}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 text-[11px] font-medium text-zinc-400 mb-2">
              Other
            </p>
            <div className="space-y-1">
              {PUBLIC_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    className="flex items-center justify-between px-4 py-2.5 rounded-2xl text-[13px] font-medium text-zinc-500 hover:bg-gray-100/80 hover:text-zinc-950 transition-all"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="text-sm text-zinc-400 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <FaExternalLinkAlt className="text-[10px] opacity-40" />
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Clean Bottom Logout */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-[13px] font-semibold text-zinc-500 hover:bg-red-50 hover:text-dojo-red transition-colors cursor-pointer"
          >
            <FaSignOutAlt className="text-sm" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sleek Top Header Bar */}
        <header className="sticky top-0 z-30 bg-[#f4f6f8]/90 backdrop-blur-md px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2.5 rounded-full bg-white border border-gray-200/80 text-zinc-800 shadow-xs cursor-pointer"
              aria-label="Open menu"
            >
              <FaBars className="text-sm" />
            </button>

            {/* Pill Global Search */}
            <div className="relative flex-1">
              <div className="flex items-center bg-white rounded-full border border-gray-200/80 shadow-xs px-4 py-2 focus-within:border-dojo-green transition-colors">
                <FaSearch className="text-zinc-400 text-xs mr-2.5 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={globalSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder={
                    isChief
                      ? "Search players, dojos, modules..."
                      : `Search students in ${user.dojo_name || "your branch"}...`
                  }
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-zinc-800 placeholder-zinc-400 outline-none"
                />
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#e3f7ea] text-[#047a32] text-[10px] font-bold shrink-0 ml-2">
                  ⌘ + K
                </span>
              </div>

              {/* Quick Jump Search Results Dropdown */}
              {searchFocused && globalSearch.trim() && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 overflow-hidden">
                  {searchResults.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-zinc-400">
                      No matches for &ldquo;{globalSearch}&rdquo;
                    </p>
                  ) : (
                    searchResults.map((res, idx) => (
                      <button
                        key={`${res.href}-${idx}`}
                        type="button"
                        onMouseDown={() => {
                          setGlobalSearch("");
                          router.push(res.href);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#f4f6f8] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 truncate">
                            {res.label}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {res.sub}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e3f7ea] text-[#047a32] shrink-0">
                          {res.badge}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Action Pills */}
          <div className="flex items-center gap-2.5">
            {/* Chief Only: Demo Mode & Reset Pill */}
            {isChief ? (
              <div className="hidden md:flex items-center bg-white rounded-full border border-gray-200/80 p-1 shadow-xs">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 px-3 py-1">
                  <span className="w-2 h-2 rounded-full bg-dojo-green animate-pulse" />
                  Chief Access
                </span>
                <button
                  onClick={handleResetDemo}
                  title="Reset Demo Data"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#e3f7ea] hover:bg-dojo-green text-[#047a32] hover:text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
                >
                  <FaUndo className="text-[9px]" /> Reset
                </button>
              </div>
            ) : (
              <span className="hidden md:inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold px-3.5 py-1.5 rounded-full">
                <FaEye className="text-[10px]" /> Read-Only • {user.instructor_code}
              </span>
            )}

            {/* Interactive Notification Bell Popup */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                className={`relative h-10 w-10 rounded-full bg-white border shadow-xs flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                  notifOpen
                    ? "border-dojo-green text-dojo-black ring-2 ring-[#e3f7ea]"
                    : "border-gray-200/80 text-zinc-700 hover:text-dojo-black hover:border-zinc-300"
                }`}
              >
                <FaBell className="text-sm" />
                {notifications.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-dojo-red text-white text-[9px] font-bold flex items-center justify-center border-2 border-[#f4f6f8]">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-gray-200/80 overflow-hidden z-50">
                  <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-[#f8f9fb]">
                    <div>
                      <p className="text-sm font-semibold text-zinc-950">
                        Notifications
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {notifications.length} item
                        {notifications.length === 1 ? "" : "s"}{" "}
                        {isChief ? "across all dojos" : `for ${user.dojo_name}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="p-1.5 rounded-full text-zinc-400 hover:bg-gray-200/70 hover:text-zinc-900 cursor-pointer"
                    >
                      <FaTimes className="text-xs" />
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-zinc-400">
                      All caught up! No pending notifications right now.
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                      {notifications.map((item) => {
                        const styleMap = {
                          approval: {
                            icon: FaUserCheck,
                            iconBg: "bg-[#e3f7ea] text-[#047a32]",
                            badge: "bg-[#e3f7ea] text-[#047a32]",
                          },
                          order: {
                            icon: FaShoppingBag,
                            iconBg: "bg-red-50 text-dojo-red",
                            badge: "bg-red-50 text-dojo-red",
                          },
                          grading: {
                            icon: FaAward,
                            iconBg: "bg-amber-50 text-amber-700",
                            badge: "bg-amber-50 text-amber-700",
                          },
                          calendar: {
                            icon: FaCalendarAlt,
                            iconBg: "bg-blue-50 text-blue-700",
                            badge: "bg-blue-50 text-blue-700",
                          },
                        }[item.category];
                        const Icon = styleMap.icon;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              router.push(item.href);
                            }}
                            className="w-full text-left px-4 py-3.5 hover:bg-[#f4f6f8] flex items-start gap-3 transition-colors cursor-pointer group"
                          >
                            <span
                              className={`h-9 w-9 rounded-2xl flex items-center justify-center shrink-0 text-xs mt-0.5 ${styleMap.iconBg}`}
                            >
                              <Icon />
                            </span>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${styleMap.badge}`}
                                >
                                  {item.badge}
                                </span>
                                <FaChevronRight className="text-[10px] text-zinc-300 group-hover:text-dojo-green transition-colors shrink-0" />
                              </div>
                              <p className="text-xs font-semibold text-zinc-900 mt-1 leading-snug">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                                {item.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="flex items-center gap-2.5 bg-white rounded-full border border-gray-200/80 shadow-xs pl-1.5 pr-3.5 py-1">
              <div className="h-8 w-8 rounded-full bg-[#101311] text-white font-bold text-xs flex items-center justify-center shrink-0 ring-2 ring-[#e3f7ea]">
                {initials}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-zinc-900">
                  {user.name}
                </p>
                <p className="text-[10px] text-zinc-400">
                  {isChief ? "Chief Instructor" : user.dojo_name}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body (with Chief Instructor Route Guard) */}
        <main className="flex-1 px-4 sm:px-8 pb-10 pt-2 max-w-[1440px] w-full mx-auto">
          {isRestrictedRoute ? (
            <div className="max-w-lg mx-auto mt-16 bg-white rounded-3xl border border-gray-200/80 p-8 text-center shadow-xs space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-red-50 text-dojo-red flex items-center justify-center text-xl mx-auto">
                <FaLock />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-zinc-950">
                  Chief Instructor Access Only
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Your Instructor account ({user.instructor_code}) has read-only access to{" "}
                  <strong>{user.dojo_name}</strong> details only.
                </p>
              </div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 bg-[#101311] hover:bg-black text-white px-5 py-2.5 rounded-full text-xs font-semibold"
              >
                Return to My Dashboard
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
