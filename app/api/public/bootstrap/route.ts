import { NextResponse } from "next/server";
import {
  dbRowToDojo,
  dbRowToSiteMedia,
  getSupabaseServerClient,
} from "@/lib/supabaseServer";
import { isBlackBelt } from "@/lib/types";

export const runtime = "nodejs";

/**
 * GET /api/public/bootstrap
 * Edge-Cached public read endpoint (load-balanced via Vercel Edge CDN).
 * Serves ONLY non-sensitive public data (Dojos, Store Products, Public Calendar,
 * Visible Reviews, Site Media, Published Grading Events) so traffic spikes hit
 * the Edge Cache instead of Supabase Postgres.
 */
export async function GET() {
  const ctx = getSupabaseServerClient(false);
  if (!ctx) {
    return NextResponse.json(
      { configured: false, data: null },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  }

  const { client, mode } = ctx;

  try {
    const [
      dojosRes,
      productsRes,
      calendarRes,
      reviewsRes,
      mediaRes,
      gradingsRes,
      membersRes,
      instructorsRes,
    ] = await Promise.all([
      client.from("dojos").select("*").order("id", { ascending: true }),
      client.from("products").select("*").order("id", { ascending: true }),
      client
        .from("calendar_events")
        .select("*")
        .eq("is_public", true)
        .order("date", { ascending: true }),
      client
        .from("site_reviews")
        .select("*")
        .eq("is_visible", true)
        .order("created_at", { ascending: false }),
      client.from("site_media").select("*").eq("id", "default").maybeSingle(),
      client
        .from("grading_events")
        .select("*")
        .eq("is_published", true)
        .order("grading_date", { ascending: false }),
      mode === "service_role"
        ? client
            .from("members")
            .select("id, reg_no, full_name, current_belt, dan_certificates")
        : Promise.resolve({ data: null, error: null }),
      mode === "service_role"
        ? client
            .from("instructors")
            .select("id, player_id, member_reg_no, name, rank, status")
        : Promise.resolve({ data: null, error: null }),
    ]);

    // Compute privacy-safe aggregate Black Belt count (deduplicated across Members + Instructors)
    let blackBeltCount: number | null = null;
    if (
      mode === "service_role" &&
      !membersRes.error &&
      Array.isArray(membersRes.data)
    ) {
      const countedMemberIds = new Set<string>();
      const countedRegNos = new Set<string>();
      const countedNames = new Set<string>();
      let count = 0;

      for (const m of membersRes.data as Array<{
        id?: string;
        reg_no?: string;
        full_name?: string;
        current_belt?: string;
        dan_certificates?: unknown[];
      }>) {
        const hasCert =
          Array.isArray(m.dan_certificates) && m.dan_certificates.length > 0;
        if (isBlackBelt(m.current_belt) || hasCert) {
          count += 1;
          if (m.id) countedMemberIds.add(String(m.id));
          if (m.reg_no) countedRegNos.add(String(m.reg_no).trim().toUpperCase());
          if (m.full_name) {
            countedNames.add(String(m.full_name).trim().toLowerCase());
          }
        }
      }

      if (!instructorsRes.error && Array.isArray(instructorsRes.data)) {
        for (const ins of instructorsRes.data as Array<{
          player_id?: string | null;
          member_reg_no?: string | null;
          name?: string;
          rank?: string;
          status?: string;
        }>) {
          if (ins.status === "inactive" || !isBlackBelt(ins.rank)) continue;
          const byId = ins.player_id && countedMemberIds.has(String(ins.player_id));
          const byReg =
            ins.member_reg_no &&
            countedRegNos.has(String(ins.member_reg_no).trim().toUpperCase());
          const cleanName = String(ins.name || "")
            .replace(/^(shihan|sensei)\s+/i, "")
            .trim()
            .toLowerCase();
          const byName =
            cleanName &&
            Array.from(countedNames).some(
              (n) => n === cleanName || n.includes(cleanName) || cleanName.includes(n)
            );
          if (!byId && !byReg && !byName) {
            count += 1;
          }
        }
      }

      blackBeltCount = count;
    }

    const hasTableError = [
      dojosRes.error,
      productsRes.error,
      calendarRes.error,
      reviewsRes.error,
      mediaRes.error,
      gradingsRes.error,
    ].some(Boolean);

    return NextResponse.json(
      {
        configured: true,
        cachedAt: new Date().toISOString(),
        partial: hasTableError,
        data: {
          dojos: dojosRes.error
            ? null
            : (dojosRes.data ?? []).map((r) =>
                dbRowToDojo(r as Record<string, unknown>)
              ),
          products: productsRes.error ? null : productsRes.data ?? [],
          calendar_events: calendarRes.error ? null : calendarRes.data ?? [],
          site_reviews: reviewsRes.error ? null : reviewsRes.data ?? [],
          site_media: mediaRes.error
            ? null
            : dbRowToSiteMedia(
                mediaRes.data as Record<string, unknown> | null
              ),
          grading_events: gradingsRes.error ? null : gradingsRes.data ?? [],
          black_belt_count: blackBeltCount,
        },
      },
      {
        status: 200,
        headers: {
          // 60s CDN Edge cache + 5 min stale-while-revalidate for zero DB spikes
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Public bootstrap failed",
        data: null,
      },
      { status: 500 }
    );
  }
}
