"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  FaBars,
  FaTimes,
  FaUserPlus,
  FaFacebook,
  FaTrophy,
  FaCalendarAlt,
  FaClipboardList,
  FaUserGraduate,
} from "react-icons/fa";
import Link from "next/link";
import Image from "next/image";

const MAIN_NAV_LINKS = [
  { name: "Home", href: "/" },
  { name: "Dojos", href: "/dojos" },
  { name: "About", href: "/about" },
  { name: "Achievements", href: "/achievements" },
  { name: "Store", href: "/store" },
  { name: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <>
      {/* 1. Slim Utility Top Bar (Scrolls away naturally so sticky header stays compact) */}
      <div className="bg-[#101311] text-zinc-200 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-[11px] font-semibold">
          {/* Desktop Brand Tagline */}
          <div className="hidden lg:flex items-center gap-2 text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-dojo-green" />
            <span>Japan Karate Do Shotokan Ryu Seishinwakai • Sri Lanka</span>
          </div>

          {/* Mobile Quick Strip (Left: Results & Calendar | Right: Portal) */}
          <div className="flex lg:hidden items-center justify-between w-full gap-3">
            <div className="flex items-center gap-3.5">
              <Link
                href="/results"
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  isActive("/results")
                    ? "text-emerald-400"
                    : "text-zinc-200 hover:text-emerald-400"
                }`}
              >
                <FaClipboardList className="text-dojo-green text-[11px]" />
                <span>Results</span>
              </Link>
              <span className="text-zinc-600">|</span>
              <Link
                href="/calendar"
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  isActive("/calendar")
                    ? "text-emerald-400"
                    : "text-zinc-200 hover:text-emerald-400"
                }`}
              >
                <FaCalendarAlt className="text-dojo-green text-[11px]" />
                <span>Calendar</span>
              </Link>
            </div>

            <Link
              href="/portal"
              className="inline-flex items-center gap-1 text-emerald-300 hover:text-white transition-colors"
            >
              <FaUserGraduate className="text-[11px] text-dojo-green" />
              <span>Student Portal</span>
            </Link>
          </div>

          {/* Desktop Utility Links */}
          <div className="hidden lg:flex items-center gap-5">
            <Link
              href="/results"
              className={`inline-flex items-center gap-1.5 transition-colors ${
                isActive("/results")
                  ? "text-emerald-400"
                  : "text-zinc-200 hover:text-emerald-400"
              }`}
            >
              <FaClipboardList className="text-dojo-green text-xs" />
              <span>Grading Results</span>
            </Link>

            <span className="text-zinc-700">|</span>

            <Link
              href="/calendar"
              className={`inline-flex items-center gap-1.5 transition-colors ${
                isActive("/calendar")
                  ? "text-emerald-400"
                  : "text-zinc-200 hover:text-emerald-400"
              }`}
            >
              <FaCalendarAlt className="text-dojo-green text-xs" />
              <span>Year Calendar</span>
            </Link>

            <span className="text-zinc-700">|</span>

            <Link
              href="/portal"
              className={`inline-flex items-center gap-1.5 transition-colors ${
                isActive("/portal")
                  ? "text-emerald-400"
                  : "text-zinc-200 hover:text-emerald-400"
              }`}
            >
              <FaUserGraduate className="text-dojo-green text-xs" />
              <span>Student Portal</span>
            </Link>

            <span className="text-zinc-700">|</span>

            <a
              href="https://www.facebook.com/share/1UFY58CwQh/"
              target="_blank"
              rel="noreferrer"
              aria-label="Seishinwakai Facebook"
              className="text-zinc-300 hover:text-[#1877F2] text-sm transition-colors"
            >
              <FaFacebook />
            </a>
          </div>
        </div>
      </div>

      {/* 2. Clean Sticky Main Navbar */}
      <nav className="bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 sm:h-20 items-center">
            {/* Logo */}
            <Link href="/" className="flex items-center h-full shrink-0">
              <div className="relative w-36 h-12 sm:w-44 sm:h-16 transition-transform hover:scale-105">
                <Image
                  src="/seishinwakai-black.png"
                  alt="Seishinwakai Logo"
                  fill
                  className="object-contain object-left"
                  priority
                />
              </div>
            </Link>

            {/* Desktop Main Links (Clean 6 items) */}
            <div className="hidden lg:flex items-center gap-7 xl:gap-9 font-bold text-dojo-black uppercase text-xs xl:text-[13px] tracking-wider">
              {MAIN_NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`relative py-1.5 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? "text-dojo-green"
                        : "text-dojo-black hover:text-dojo-green"
                    }`}
                  >
                    {link.name === "Achievements" && (
                      <FaTrophy className="text-amber-500 text-xs" />
                    )}
                    {link.name}
                    {active && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-dojo-green" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Desktop Primary CTA */}
            <div className="hidden lg:flex items-center shrink-0">
              <Link
                href="/dojos"
                className="bg-dojo-green hover:bg-dojo-black text-white px-5 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-md hover:shadow-green-200"
              >
                <FaUserPlus /> JOIN NOW
              </Link>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="lg:hidden flex items-center">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle navigation menu"
                className="text-dojo-black text-xl focus:outline-none p-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                {isOpen ? <FaTimes /> : <FaBars />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        <div
          className={`lg:hidden absolute left-0 right-0 w-full bg-white border-b-4 border-dojo-green shadow-2xl transition-all duration-300 ease-in-out max-h-[calc(100vh-4rem)] overflow-y-auto ${
            isOpen
              ? "top-16 sm:top-20 opacity-100 visible pointer-events-auto"
              : "top-12 opacity-0 invisible pointer-events-none"
          }`}
        >
          <div className="px-5 py-5 space-y-4">
            {/* Mobile Quick-Access Utility Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/results"
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                  isActive("/results")
                    ? "bg-[#e3f7ea] border-dojo-green/40 text-dojo-green"
                    : "bg-gray-50 border-gray-200 text-zinc-800 hover:border-dojo-green"
                }`}
              >
                <FaClipboardList className="text-dojo-green shrink-0" />
                <span>Grading Results</span>
              </Link>
              <Link
                href="/calendar"
                onClick={() => setIsOpen(false)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                  isActive("/calendar")
                    ? "bg-[#e3f7ea] border-dojo-green/40 text-dojo-green"
                    : "bg-gray-50 border-gray-200 text-zinc-800 hover:border-dojo-green"
                }`}
              >
                <FaCalendarAlt className="text-dojo-green shrink-0" />
                <span>Year Calendar</span>
              </Link>
            </div>

            {/* Main Navigation Links */}
            <div className="divide-y divide-gray-100 border-y border-gray-100">
              {MAIN_NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between py-3 px-1 text-sm font-black uppercase tracking-wide transition-colors ${
                      active
                        ? "text-dojo-green"
                        : "text-dojo-black hover:text-dojo-green"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {link.name === "Achievements" && (
                        <FaTrophy className="text-amber-500 text-sm" />
                      )}
                      {link.name}
                    </span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-dojo-green" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Mobile Bottom CTA + Portal & Social */}
            <div className="space-y-3 pt-1">
              <Link
                href="/dojos"
                onClick={() => setIsOpen(false)}
                className="w-full bg-dojo-green hover:bg-dojo-black text-white py-3.5 rounded-xl font-black text-sm uppercase tracking-wider flex justify-center items-center gap-2 shadow-md active:scale-95 transition-all"
              >
                <FaUserPlus /> JOIN NOW
              </Link>

              <div className="flex items-center justify-between px-1 pt-1">
                <Link
                  href="/portal"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-dojo-black"
                >
                  <FaUserGraduate className="text-dojo-green" />
                  <span>Student Portal</span>
                </Link>

                <a
                  href="https://www.facebook.com/share/1UFY58CwQh/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1877F2]"
                >
                  <FaFacebook className="text-lg" />
                  <span>Facebook</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
