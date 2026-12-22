"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  FaAward,
  FaCalendarAlt,
  FaCheck,
  FaCheckCircle,
  FaCopy,
  FaExclamationTriangle,
  FaMapMarkerAlt,
  FaSearch,
  FaShieldAlt,
  FaSpinner,
  FaUserTie,
} from "react-icons/fa";
import PageHeader from "../components/PageHeader";
import { lookupBlackBeltCertificateLocal } from "@/lib/adminStore";
import { copyTextToClipboard } from "@/lib/clipboard";
import { VerifiedBlackBeltCertificate } from "@/lib/types";

function CertificateVerifyContent() {
  const searchParams = useSearchParams();
  const initialCert = searchParams.get("cert") || "";

  const [certInput, setCertInput] = useState(initialCert);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [verifiedCert, setVerifiedCert] =
    useState<VerifiedBlackBeltCertificate | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);

  const performVerification = useCallback(async (rawCertNo: string) => {
    const clean = rawCertNo.trim();
    if (!clean) {
      setErrorMsg("Please enter a Black Belt Certificate Registration Number.");
      setVerifiedCert(null);
      setSearched(true);
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setVerifiedCert(null);
    setSearched(false);

    try {
      // 1. Check live Supabase-backed verification API first
      const res = await fetch(
        `/api/public/verify-certificate?cert=${encodeURIComponent(clean)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          configured?: boolean;
          found?: boolean;
          certificate?: VerifiedBlackBeltCertificate | null;
        };
        if (json.found && json.certificate) {
          setVerifiedCert(json.certificate);
          setSearched(true);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Fall through to local registry check
    }

    // 2. Fallback to local registry (covers dev/local mode before service_role key is added)
    const localMatch = lookupBlackBeltCertificateLocal(clean);
    if (localMatch) {
      setVerifiedCert(localMatch);
    } else {
      setErrorMsg(
        `No official Black Belt certificate was found for Registration Number "${clean}". Please check the exact number printed on the certificate and try again.`
      );
    }
    setSearched(true);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (initialCert.trim()) {
      setCertInput(initialCert);
      performVerification(initialCert);
    }
  }, [initialCert, performVerification]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performVerification(certInput);
  };

  const handleCopyVerifyLink = async () => {
    if (!verifiedCert || typeof window === "undefined") return;
    const url = `${window.location.origin}/verify-certificate?cert=${encodeURIComponent(
      verifiedCert.certificate_no
    )}`;
    const copied = await copyTextToClipboard(url);
    if (copied) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } else {
      window.prompt("Copy verification link:", url);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] pb-20">
      <PageHeader
        title="CERTIFICATE"
        highlight="VERIFY"
        subtitle="OFFICIAL BLACK BELT (DAN) REGISTRY"
        bgImage="/Hero-Image.jpg"
        mediaSlot="resultsBannerImage"
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-12">
        {/* Lookup Form Card */}
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-10">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="relative h-14 w-56 mb-4">
              <Image
                src="/seishinwakai-black.png"
                alt="Japan Karate Do Shotokan Ryu Seishinwakai"
                fill
                className="object-contain"
                priority
              />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-900 tracking-tight">
              Black Belt Certificate Verification
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-md">
              Enter the official <strong>Certificate Registration Number</strong>{" "}
              printed on a Seishinwakai Black Belt (Dan) certificate to verify
              its authenticity and holder details.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="max-w-md mx-auto space-y-3"
          >
            <div className="relative">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                Certificate Registration Number
              </label>
              <input
                type="text"
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                placeholder="e.g. JKS-DAN-0001"
                autoComplete="off"
                className="w-full px-4 py-3.5 bg-gray-50 border border-gray-300 rounded-xl font-mono text-sm sm:text-base font-bold text-zinc-900 uppercase placeholder:normal-case placeholder:font-normal placeholder:text-gray-400 outline-none focus:bg-white focus:border-dojo-green focus:ring-2 focus:ring-dojo-green/20 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 bg-dojo-green hover:bg-green-700 disabled:opacity-60 text-white py-3.5 px-6 rounded-xl text-sm font-bold transition-colors shadow-sm cursor-pointer"
            >
              {isLoading ? (
                <>
                  <FaSpinner className="animate-spin" />
                  Verifying Certificate...
                </>
              ) : (
                <>
                  <FaSearch className="text-xs" />
                  Verify Certificate
                </>
              )}
            </button>
          </form>

          {/* Error / Not Found Alert */}
          {searched && !isLoading && errorMsg && (
            <div className="max-w-lg mx-auto mt-6 bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-5 text-left space-y-2">
              <div className="flex items-start gap-3">
                <FaExclamationTriangle className="text-red-500 text-lg shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-black text-red-900">
                    Certificate Not Found
                  </h3>
                  <p className="text-xs text-red-700 leading-relaxed mt-1">
                    {errorMsg}
                  </p>
                  <p className="text-[11px] text-red-800/80 mt-2.5">
                    For legacy certificates issued prior to digital
                    registration, please contact Chief Instructor HQ at{" "}
                    <a
                      href="tel:+94774488092"
                      className="font-bold underline hover:text-red-950"
                    >
                      +94 77 448 8092
                    </a>{" "}
                    or{" "}
                    <a
                      href="mailto:seishinwakai@gmail.com"
                      className="font-bold underline hover:text-red-950"
                    >
                      seishinwakai@gmail.com
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Verified Official Certificate Card */}
        {verifiedCert && !isLoading && (
          <div className="mt-6 bg-white rounded-2xl border-2 border-dojo-green shadow-lg overflow-hidden">
            {/* Official Verified Banner */}
            <div className="bg-dojo-black text-white px-6 py-5 flex flex-wrap items-center justify-between gap-3 border-b-4 border-dojo-green">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-dojo-green/20 border border-dojo-green flex items-center justify-center text-dojo-green shrink-0">
                  <FaCheckCircle className="text-xl" />
                </div>
                <div>
                  <span className="inline-block text-[10px] font-black uppercase tracking-[0.2em] text-dojo-green">
                    Officially Verified
                  </span>
                  <h3 className="text-base sm:text-lg font-black tracking-tight">
                    Authentic Black Belt Certificate
                  </h3>
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-700 px-3.5 py-2 rounded-xl text-right">
                <span className="block text-[9px] uppercase tracking-widest text-zinc-400 font-bold">
                  Certificate Reg. No
                </span>
                <span className="font-mono text-sm sm:text-base font-black text-amber-300">
                  {verifiedCert.certificate_no}
                </span>
              </div>
            </div>

            {/* Holder Summary */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-gray-100">
                <div className="h-20 w-20 rounded-2xl overflow-hidden bg-zinc-900 text-white text-xl font-black flex items-center justify-center shrink-0 border-2 border-gray-200 shadow-sm">
                  {verifiedCert.profile_photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={verifiedCert.profile_photo_url}
                      alt={verifiedCert.holder_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    verifiedCert.holder_name
                      .split(" ")
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Awarded To (Official Certificate Name)
                  </span>
                  <h4 className="text-2xl sm:text-3xl font-black text-zinc-950 tracking-tight mt-0.5">
                    {verifiedCert.holder_name}
                  </h4>

                  <div className="flex flex-wrap items-center gap-2 mt-2.5">
                    <span className="inline-flex items-center gap-1.5 bg-zinc-950 text-white border border-zinc-700 px-3 py-1 rounded-full text-xs font-black">
                      <FaAward className="text-amber-400" />
                      {verifiedCert.dan_rank}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-[#047a32] border border-emerald-200 px-3 py-1 rounded-full text-xs font-mono font-bold">
                      Member ID: {verifiedCert.reg_no}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-2.5 py-1 rounded-full text-[11px] font-bold">
                      <FaShieldAlt className="text-[10px]" />
                      {verifiedCert.status === "active"
                        ? "Active Standing"
                        : "Registered Record"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Certificate Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <FaCalendarAlt className="text-dojo-green" /> Date Awarded /
                    Issued
                  </span>
                  <p className="font-bold text-zinc-900 mt-1">
                    {verifiedCert.issued_date || "Registered on File"}
                  </p>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <FaMapMarkerAlt className="text-dojo-red" /> Dojo Branch
                  </span>
                  <p className="font-bold text-zinc-900 mt-1">
                    {verifiedCert.dojo_name || "Japan Karate Seishinwakai"}
                  </p>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 sm:col-span-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <FaUserTie className="text-dojo-green" /> Issuing Authority
                    &amp; Examiner Panel
                  </span>
                  <p className="font-bold text-zinc-900 mt-1">
                    {verifiedCert.issuing_authority}
                  </p>
                  <p className="text-xs font-semibold text-dojo-green mt-0.5">
                    Affiliated to Sri Lanka Karate-Do Federation • Reg. No:{" "}
                    <span className="font-mono font-bold">SLKF/AFF/244</span>
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    Examiner: {verifiedCert.examiner}
                  </p>
                  {verifiedCert.grading_event_title && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      Examination: {verifiedCert.grading_event_title}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Row */}
              <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-gray-400">
                  Verified electronically via Seishinwakai Official Dan Registry.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyVerifyLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <FaCheck className="text-dojo-green" /> Link Copied
                      </>
                    ) : (
                      <>
                        <FaCopy /> Copy Verify Link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCertInput("");
                      setVerifiedCert(null);
                      setSearched(false);
                      setErrorMsg("");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Verify Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Links Footer Note */}
        <div className="mt-8 text-center text-xs text-gray-500">
          Looking for Kyu or Dan examination results?{" "}
          <Link
            href="/results"
            className="font-bold text-dojo-green hover:underline"
          >
            Check Grading Results →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CertificateVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center text-sm text-gray-500">
          Loading Certificate Verification...
        </div>
      }
    >
      <CertificateVerifyContent />
    </Suspense>
  );
}
