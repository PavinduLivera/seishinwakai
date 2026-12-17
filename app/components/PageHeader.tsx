"use client";

import { useEffect, useState } from "react";
import { getSiteMedia } from "@/lib/adminStore";
import { SiteMediaSlot } from "@/lib/types";

interface PageHeaderProps {
  title: string;
  highlight: string;
  subtitle: string;
  bgImage: string;
  mediaSlot?: SiteMediaSlot;
  opacity?: string;
}

export default function PageHeader({
  title,
  highlight,
  subtitle,
  bgImage,
  mediaSlot,
  opacity = "opacity-20",
}: PageHeaderProps) {
  const [resolvedBg, setResolvedBg] = useState(bgImage);

  useEffect(() => {
    if (!mediaSlot) return;
    const sync = () => {
      const media = getSiteMedia();
      setResolvedBg(media[mediaSlot] || bgImage);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [mediaSlot, bgImage]);

  return (
    <section className="bg-dojo-black py-24 text-center text-white relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div
        className={`absolute inset-0 ${opacity} bg-cover bg-center transition-transform duration-1000 hover:scale-105`}
        style={{ backgroundImage: `url("${resolvedBg}")` }}
      />

      {/* Content */}
      <div className="relative z-10 px-6">
        <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none">
          {title} <span className="text-dojo-green">{highlight}</span>
        </h1>

        {/* Decorative Line */}
        <div className="flex justify-center items-center gap-3 mt-6">
          <div className="h-[2px] w-8 bg-dojo-red" />
          <p className="text-dojo-red tracking-[0.3em] font-black text-[10px] md:text-xs uppercase">
            {subtitle}
          </p>
          <div className="h-[2px] w-8 bg-dojo-red" />
        </div>
      </div>
    </section>
  );
}
