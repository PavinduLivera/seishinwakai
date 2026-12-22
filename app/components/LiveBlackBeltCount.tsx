"use client";

import { useEffect, useState } from "react";
import { getBlackBeltCount } from "@/lib/adminStore";

interface LiveBlackBeltCountProps {
  /** Fallback text shown on SSR before client hydration completes */
  fallback?: string;
}

export default function LiveBlackBeltCount({
  fallback = "—",
}: LiveBlackBeltCountProps) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setCount(getBlackBeltCount());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  if (count === null) return <>{fallback}</>;
  return <>{count}+</>;
}
