import { NextResponse } from "next/server";
import {
  dbRowToDojo,
  dbRowToSiteMedia,
  getSupabaseServerClient,
} from "@/lib/supabaseServer";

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

  const { client } = ctx;

  try {
    const [dojosRes, productsRes, calendarRes, reviewsRes, mediaRes, gradingsRes] =
      await Promise.all([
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
      ]);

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
