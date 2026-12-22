import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/cron/keep-alive
 * Runs a tiny lightweight read query against Supabase Postgres so the
 * Free Tier project never hits the 7-day inactivity auto-pause limit.
 *
 * Triggered automatically every 4 days by Vercel Cron (vercel.json)
 * and/or GitHub Actions (.github/workflows/supabase-keepalive.yml).
 */
export async function GET(request: NextRequest) {
  const startedAt = Date.now();

  // Optional secret guard: if CRON_SECRET is set in env, require matching Bearer token or ?secret=
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") || "";
    const querySecret = request.nextUrl.searchParams.get("secret") || "";
    const valid =
      authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret;
    if (!valid) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (
    !supabaseUrl ||
    !supabaseKey ||
    supabaseUrl.includes("your-project")
  ) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error: "Supabase URL or anon key is not configured.",
      },
      { status: 503 }
    );
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Lightweight HEAD count query on public.dojos (registers real Postgres activity)
    const { count, error } = await supabase
      .from("dojos")
      .select("id", { count: "exact", head: true });

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          pingedAt: new Date().toISOString(),
          latencyMs: Date.now() - startedAt,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      status: "supabase-active",
      dojosCount: count ?? 0,
      pingedAt: new Date().toISOString(),
      latencyMs: Date.now() - startedAt,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        pingedAt: new Date().toISOString(),
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : "Failed to ping Supabase.",
      },
      { status: 500 }
    );
  }
}
