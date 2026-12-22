"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FaUserGraduate } from "react-icons/fa";
import {
  authenticateStudentPortal,
  getLoggedInStudent,
  isDemoDataEnabled,
  setLoggedInStudent,
} from "@/lib/adminStore";
import { Player } from "@/lib/types";
import StudentPortalView from "@/app/admin/components/StudentPortalView";

export default function StudentPortalPage() {
  const [studentUser, setStudentUser] = useState<Player | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(true);

  const [studentRegNo, setStudentRegNo] = useState("");
  const [studentDob, setStudentDob] = useState("");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    setDemoEnabled(isDemoDataEnabled());
    setStudentUser(getLoggedInStudent());
    setAuthChecked(true);
  }, []);

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const res = authenticateStudentPortal(studentRegNo, studentDob);
    if (res.error || !res.player) {
      setLoginError(res.error || "Invalid Membership Number or Date of Birth.");
      return;
    }
    setStudentUser(res.player);
  };

  const handleQuickStudentLogin = (regNo: string, dob: string) => {
    setLoginError("");
    const res = authenticateStudentPortal(regNo, dob);
    if (res.player) {
      setStudentUser(res.player);
    }
  };

  const handleStudentLogout = () => {
    setLoggedInStudent(null);
    setStudentUser(null);
    setStudentRegNo("");
    setStudentDob("");
    setLoginError("");
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center font-semibold text-sm text-zinc-500">
        Loading Member Portal...
      </div>
    );
  }

  if (studentUser) {
    return (
      <StudentPortalView
        student={studentUser}
        onLogout={handleStudentLogout}
        onStudentUpdated={setStudentUser}
      />
    );
  }

  return (
    <div className="admin-modern min-h-screen bg-white flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[400px] bg-white border border-gray-200 rounded-2xl p-5 sm:p-8 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
        {/* Logo & Title */}
        <div className="text-center space-y-3 mb-6">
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
            <h1
              style={{
                fontFamily: "var(--font-geist-sans), Inter, sans-serif",
              }}
              className="text-xl font-semibold text-zinc-950 tracking-tight"
            >
              Member Portal
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Enter your Association Membership Number &amp; Date of Birth
            </p>
          </div>
        </div>

        {/* Student Login Form */}
        <form onSubmit={handleStudentLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">
              Membership Number
            </label>
            <input
              required
              type="text"
              placeholder="e.g. JKS0001"
              className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl outline-none focus:border-dojo-green focus:ring-2 focus:ring-dojo-green/15 transition-all text-sm font-mono text-zinc-900 placeholder-gray-400 uppercase"
              value={studentRegNo}
              onChange={(e) => {
                setStudentRegNo(e.target.value);
                if (loginError) setLoginError("");
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">
              Date of Birth
            </label>
            <input
              required
              type="date"
              className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl outline-none focus:border-dojo-green focus:ring-2 focus:ring-dojo-green/15 transition-all text-sm text-zinc-900"
              value={studentDob}
              onChange={(e) => {
                setStudentDob(e.target.value);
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
            View My Details
          </button>
        </form>

        {/* Quick Demo Student Access (Only shown when Demo Data is ON) */}
        {demoEnabled && (
          <div className="mt-6 pt-5 border-t border-gray-100 space-y-2.5">
            <p className="text-[11px] font-medium text-zinc-400 text-center">
              Quick Demo Student
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleQuickStudentLogin("JKS0001", "2011-04-12")
                }
                className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 truncate">
                  <FaUserGraduate className="text-dojo-green text-[11px] shrink-0" />
                  <span className="truncate">Kavindu Perera (JKS0001)</span>
                </span>
                <span className="text-[10px] text-zinc-400 shrink-0">6th Kyu</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickStudentLogin("JKS0002", "2013-08-22")
                }
                className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-zinc-800 font-medium text-xs py-2 px-3 rounded-xl transition-colors cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 truncate">
                  <FaUserGraduate className="text-zinc-500 text-[11px] shrink-0" />
                  <span className="truncate">Senuli Fernando (JKS0002)</span>
                </span>
                <span className="text-[10px] text-zinc-400 shrink-0">7th Kyu</span>
              </button>
            </div>
          </div>
        )}

        {/* Back to Website Link inside Box */}
        <div className="mt-5 pt-4 border-t border-gray-100 text-center">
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
