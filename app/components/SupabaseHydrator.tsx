"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { hydrateFromSupabase } from "@/lib/adminStore";

/**
 * Automatically hydrates live Supabase data in the background:
 * - Public pages: reads from Edge-Cached `/api/public/bootstrap` (60s CDN cache)
 * - /admin & /portal & /results: reads live records from `/api/db/sync`
 */
export default function SupabaseHydrator() {
  const pathname = usePathname();
  const needsFullSync =
    Boolean(pathname?.startsWith("/admin")) ||
    Boolean(pathname?.startsWith("/portal")) ||
    Boolean(pathname?.startsWith("/results"));

  useEffect(() => {
    void hydrateFromSupabase(needsFullSync ? "full" : "public");
  }, [needsFullSync]);

  return null;
}
