"use client";

import { useEffect, useState } from "react";
import { FaDownload, FaQrcode } from "react-icons/fa";
import { generateQrDataUrl } from "@/lib/qrIdentity";

interface QrCodeCardProps {
  badgeLabel: string;
  code: string;
  name: string;
  subtitle: string;
  qrPayload: string;
  accent?: "green" | "amber";
}

export default function QrCodeCard({
  badgeLabel,
  code,
  name,
  subtitle,
  qrPayload,
  accent = "green",
}: QrCodeCardProps) {
  const [qrUrl, setQrUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    generateQrDataUrl(qrPayload)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleDownload = () => {
    if (!qrUrl) return;
    const link = document.createElement("a");
    link.href = qrUrl;
    link.download = `${code}-QR.png`;
    link.click();
  };

  return (
    <div className="bg-dojo-black text-white rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 border border-zinc-800 shadow-sm">
      <div className="bg-white p-2 rounded-xl shrink-0 w-28 h-28 flex items-center justify-center">
        {qrUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrUrl}
            alt={`QR Code for ${code}`}
            className="w-24 h-24 object-contain"
          />
        ) : (
          <FaQrcode className="text-3xl text-zinc-300 animate-pulse" />
        )}
      </div>

      <div className="flex-1 text-center sm:text-left min-w-0">
        <span
          className={`inline-block text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full ${
            accent === "amber"
              ? "bg-amber-400/20 text-amber-300"
              : "bg-dojo-green/20 text-emerald-300"
          }`}
        >
          {badgeLabel}
        </span>
        <p className="font-mono text-sm font-black text-white mt-1">{code}</p>
        <p className="font-bold text-xs text-zinc-200 truncate">{name}</p>
        <p className="text-[11px] text-zinc-400 truncate mt-0.5">{subtitle}</p>

        <button
          type="button"
          disabled={!qrUrl}
          onClick={handleDownload}
          className="mt-3 inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-40 transition-colors"
        >
          <FaDownload /> Download QR PNG
        </button>
      </div>
    </div>
  );
}
