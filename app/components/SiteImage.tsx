"use client";

import { useEffect, useState } from "react";
import { getSiteMedia } from "@/lib/adminStore";
import { SiteMediaSlot } from "@/lib/types";

interface SiteImageProps {
  slot: SiteMediaSlot;
  fallback: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function SiteImage({
  slot,
  fallback,
  alt,
  className,
  style,
}: SiteImageProps) {
  const [src, setSrc] = useState<string>(fallback);

  useEffect(() => {
    const sync = () => {
      const media = getSiteMedia();
      setSrc(media[slot] || fallback);
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [slot, fallback]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} style={style} />
  );
}
