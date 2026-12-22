import { NextRequest, NextResponse } from "next/server";
import {
  dbRowToDojo,
  dbRowToSiteMedia,
  dojoToDbRow,
  getSupabaseServerClient,
  siteMediaToDbRow,
} from "@/lib/supabaseServer";
import { DojoBranch, SiteMediaConfig } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TABLES = new Set([
  "dojos",
  "members",
  "instructors",
  "grading_events",
  "grading_results",
  "school_achievements",
  "products",
  "orders",
  "approval_requests",
  "calendar_events",
  "site_reviews",
  "site_media",
]);

/**
 * GET /api/db/sync
 * Hydrates all live collections from Supabase Postgres in parallel.
 * Requires SUPABASE_SERVICE_ROLE_KEY for full staff tables (members, instructors, orders, etc.).
 */
export async function GET() {
  const ctx = getSupabaseServerClient(false);
  if (!ctx) {
    return NextResponse.json(
      {
        configured: false,
        writable: false,
        mode: "none",
        message: "Supabase environment variables are not configured.",
      },
      { status: 200 }
    );
  }

  const { client, mode } = ctx;

  try {
    const [
      dojosRes,
      membersRes,
      instructorsRes,
      gradingsRes,
      resultsRes,
      schoolAchRes,
      productsRes,
      ordersRes,
      approvalsRes,
      calendarRes,
      reviewsRes,
      mediaRes,
    ] = await Promise.all([
      client.from("dojos").select("*").order("id", { ascending: true }),
      client.from("members").select("*").order("created_at", { ascending: false }),
      client
        .from("instructors")
        .select("*")
        .order("instructor_code", { ascending: true }),
      client
        .from("grading_events")
        .select("*")
        .order("grading_date", { ascending: false }),
      client
        .from("grading_results")
        .select("*")
        .order("created_at", { ascending: false }),
      client
        .from("school_achievements")
        .select("*")
        .order("date", { ascending: false }),
      client.from("products").select("*").order("id", { ascending: true }),
      client.from("orders").select("*").order("created_at", { ascending: false }),
      client
        .from("approval_requests")
        .select("*")
        .order("submitted_at", { ascending: false }),
      client
        .from("calendar_events")
        .select("*")
        .order("date", { ascending: true }),
      client
        .from("site_reviews")
        .select("*")
        .order("created_at", { ascending: false }),
      client.from("site_media").select("*").eq("id", "default").maybeSingle(),
    ]);

    const errors: Record<string, string> = {};
    const collectErr = (name: string, err: { message: string } | null) => {
      if (err) errors[name] = err.message;
    };

    collectErr("dojos", dojosRes.error);
    collectErr("members", membersRes.error);
    collectErr("instructors", instructorsRes.error);
    collectErr("grading_events", gradingsRes.error);
    collectErr("grading_results", resultsRes.error);
    collectErr("school_achievements", schoolAchRes.error);
    collectErr("products", productsRes.error);
    collectErr("orders", ordersRes.error);
    collectErr("approval_requests", approvalsRes.error);
    collectErr("calendar_events", calendarRes.error);
    collectErr("site_reviews", reviewsRes.error);
    collectErr("site_media", mediaRes.error);

    return NextResponse.json({
      configured: true,
      writable: mode === "service_role",
      mode,
      syncedAt: new Date().toISOString(),
      errors: Object.keys(errors).length > 0 ? errors : undefined,
      data: {
        dojos: dojosRes.error
          ? null
          : (dojosRes.data ?? []).map((r) =>
              dbRowToDojo(r as Record<string, unknown>)
            ),
        members: membersRes.error ? null : membersRes.data ?? [],
        instructors: instructorsRes.error ? null : instructorsRes.data ?? [],
        grading_events: gradingsRes.error ? null : gradingsRes.data ?? [],
        grading_results: resultsRes.error ? null : resultsRes.data ?? [],
        school_achievements: schoolAchRes.error ? null : schoolAchRes.data ?? [],
        products: productsRes.error ? null : productsRes.data ?? [],
        orders: ordersRes.error ? null : ordersRes.data ?? [],
        approval_requests: approvalsRes.error ? null : approvalsRes.data ?? [],
        calendar_events: calendarRes.error ? null : calendarRes.data ?? [],
        site_reviews: reviewsRes.error ? null : reviewsRes.data ?? [],
        site_media: mediaRes.error
          ? null
          : dbRowToSiteMedia(mediaRes.data as Record<string, unknown> | null),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        writable: mode === "service_role",
        mode,
        error: err instanceof Error ? err.message : "Failed to sync from Supabase",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/db/sync
 * Write-through sync from Admin/Store/Portal actions into Supabase Postgres.
 * Body:
 *   { table: string, action: "upsert" | "upsert_many" | "delete" | "delete_many" | "soft_delete", payload: any }
 */
export async function POST(request: NextRequest) {
  const ctx = getSupabaseServerClient(false);
  if (!ctx) {
    return NextResponse.json(
      { ok: false, configured: false, error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      table?: string;
      action?: "upsert" | "upsert_many" | "delete" | "delete_many" | "soft_delete";
      payload?: unknown;
    };

    const table = String(body.table || "");
    const action = body.action;

    if (!ALLOWED_TABLES.has(table) || !action) {
      return NextResponse.json(
        { ok: false, error: "Invalid sync table or action." },
        { status: 400 }
      );
    }

    // Enforce Soft-Delete ONLY on school_achievements (NEVER physically delete from DB!)
    if (
      table === "school_achievements" &&
      (action === "delete" || action === "delete_many")
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Hard delete is disabled on school_achievements. Use soft_delete instead.",
        },
        { status: 403 }
      );
    }

    // Public anonymous inserts are permitted only on orders & approval_requests;
    // all admin mutations require SUPABASE_SERVICE_ROLE_KEY on server.
    const isPublicInsert =
      (table === "orders" || table === "approval_requests") &&
      action === "upsert";

    if (ctx.mode !== "service_role" && !isPublicInsert) {
      return NextResponse.json(
        {
          ok: false,
          writable: false,
          error:
            "Add SUPABASE_SERVICE_ROLE_KEY to .env.local to enable live server-side admin writes.",
        },
        { status: 503 }
      );
    }

    const { client } = ctx;

    const mapRow = (raw: unknown): Record<string, unknown> => {
      if (table === "dojos") return dojoToDbRow(raw as DojoBranch);
      if (table === "site_media") return siteMediaToDbRow(raw as SiteMediaConfig);
      const obj = { ...(raw as Record<string, unknown>) };

      if (table === "members") {
        const dojoIdNum = Number(obj.dojo_id);
        return {
          id: String(obj.id || ""),
          reg_no: String(obj.reg_no || "").trim().toUpperCase(),
          profile_photo_url: obj.profile_photo_url ? String(obj.profile_photo_url) : null,
          calling_name: obj.calling_name ? String(obj.calling_name) : null,
          full_name: String(obj.full_name || "").trim(),
          dob: typeof obj.dob === "string" ? obj.dob : "",
          gender: obj.gender === "Female" ? "Female" : "Male",
          nationality:
            typeof obj.nationality === "string" && obj.nationality.trim()
              ? obj.nationality.trim()
              : "Sri Lankan",
          attends_school: Boolean(obj.attends_school),
          school_name: obj.school_name ? String(obj.school_name) : null,
          phone: typeof obj.phone === "string" ? obj.phone : "",
          guardian_name: obj.guardian_name ? String(obj.guardian_name) : null,
          emergency_name: obj.emergency_name ? String(obj.emergency_name) : null,
          emergency_relationship: obj.emergency_relationship
            ? String(obj.emergency_relationship)
            : null,
          emergency_phone_1: obj.emergency_phone_1
            ? String(obj.emergency_phone_1)
            : null,
          emergency_phone_2: obj.emergency_phone_2
            ? String(obj.emergency_phone_2)
            : null,
          dojo_id: Number.isFinite(dojoIdNum) && dojoIdNum > 0 ? dojoIdNum : null,
          dojo_name: typeof obj.dojo_name === "string" ? obj.dojo_name : "",
          sensei_name: typeof obj.sensei_name === "string" ? obj.sensei_name : "",
          current_belt:
            typeof obj.current_belt === "string" && obj.current_belt.trim()
              ? obj.current_belt.trim()
              : "10th Kyu - White",
          joined_date: typeof obj.joined_date === "string" ? obj.joined_date : "",
          status: obj.status === "inactive" ? "inactive" : "active",
          is_association_member: obj.is_association_member !== false,
          external_dojo_name: obj.external_dojo_name
            ? String(obj.external_dojo_name)
            : null,
          is_player: obj.is_player !== false,
          membership_renewals:
            obj.membership_renewals && typeof obj.membership_renewals === "object"
              ? obj.membership_renewals
              : {},
          achievements: Array.isArray(obj.achievements) ? obj.achievements : [],
          dan_certificates: Array.isArray(obj.dan_certificates)
            ? obj.dan_certificates
            : [],
          notes: obj.notes ? String(obj.notes) : null,
        };
      }

      if (table === "grading_results") {
        return {
          id: String(obj.id || ""),
          grading_event_id: String(obj.grading_event_id || ""),
          player_id: String(obj.player_id || ""),
          reg_no: String(obj.reg_no || ""),
          player_name: String(obj.player_name || ""),
          dojo_name: typeof obj.dojo_name === "string" ? obj.dojo_name : "",
          previous_belt: String(obj.previous_belt || "10th Kyu - White"),
          applied_belt: String(obj.applied_belt || "9th Kyu - Yellow"),
          kihon: obj.kihon ? String(obj.kihon) : null,
          shitei_kata_name: obj.shitei_kata_name ? String(obj.shitei_kata_name) : null,
          shitei_kata: obj.shitei_kata ? String(obj.shitei_kata) : null,
          sentei_kata_name: obj.sentei_kata_name ? String(obj.sentei_kata_name) : null,
          sentei_kata: obj.sentei_kata ? String(obj.sentei_kata) : null,
          kumite: obj.kumite ? String(obj.kumite) : null,
          result: typeof obj.result === "string" ? obj.result : "pending",
          awarded_belt: String(obj.awarded_belt || obj.applied_belt || "9th Kyu - Yellow"),
          certificate_no: typeof obj.certificate_no === "string" ? obj.certificate_no : "",
          remarks: obj.remarks ? String(obj.remarks) : null,
        };
      }

      if (table === "grading_events") {
        return {
          id: String(obj.id || ""),
          title: String(obj.title || ""),
          grading_date: String(obj.grading_date || ""),
          venue: String(obj.venue || ""),
          examiner: typeof obj.examiner === "string" ? obj.examiner : "",
          examiners: Array.isArray(obj.examiners) ? obj.examiners : [],
          is_published: Boolean(obj.is_published),
          created_at: obj.created_at || new Date().toISOString(),
        };
      }

      if (table === "instructors") {
        return {
          id: String(obj.id || ""),
          instructor_code: String(obj.instructor_code || ""),
          player_id: obj.player_id ? String(obj.player_id) : null,
          member_reg_no: obj.member_reg_no ? String(obj.member_reg_no) : null,
          email: String(obj.email || ""),
          password: String(obj.password || "instructor123"),
          name: String(obj.name || ""),
          rank: String(obj.rank || "2nd Dan Black Belt"),
          role: String(obj.role || "Branch Instructor"),
          phone: typeof obj.phone === "string" ? obj.phone : "",
          dojo_name: typeof obj.dojo_name === "string" ? obj.dojo_name : "",
          status: obj.status === "inactive" ? "inactive" : "active",
        };
      }

      if (
        table === "school_achievements" &&
        (obj.school_id === "" || obj.school_id === 0)
      ) {
        obj.school_id = null;
      }
      if (
        table === "approval_requests" &&
        (obj.dojo_id === "" || obj.dojo_id === 0)
      ) {
        obj.dojo_id = null;
      }
      return obj;
    };

    // For members, ensure dojo_id exists in public.dojos (null out unknown dojo_ids so FK never fails)
    const sanitizeMemberDojoFk = async (rows: Record<string, unknown>[]) => {
      if (table !== "members" || rows.length === 0) return rows;
      const { data: dojoRows } = await client.from("dojos").select("id");
      if (!Array.isArray(dojoRows)) return rows;
      const validDojoIds = new Set(dojoRows.map((d) => Number(d.id)));
      return rows.map((r) => ({
        ...r,
        dojo_id:
          r.dojo_id !== null && validDojoIds.has(Number(r.dojo_id))
            ? Number(r.dojo_id)
            : null,
      }));
    };

    if (action === "upsert") {
      const [row] = await sanitizeMemberDojoFk([mapRow(body.payload)]);
      const { error } = isPublicInsert && ctx.mode !== "service_role"
        ? await client.from(table).insert(row)
        : await client.from(table).upsert(row, { onConflict: "id" });

      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, table, action });
    }

    if (action === "upsert_many") {
      const items = Array.isArray(body.payload) ? body.payload : [];
      if (items.length === 0) {
        return NextResponse.json({ ok: true, table, action, count: 0 });
      }
      const rows = await sanitizeMemberDojoFk(items.map(mapRow));
      const { error } = await client
        .from(table)
        .upsert(rows, { onConflict: "id" });
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, table, action, count: rows.length });
    }

    if (action === "delete") {
      const id = (body.payload as { id?: string | number })?.id;
      if (id === undefined || id === null) {
        return NextResponse.json(
          { ok: false, error: "Missing record id for delete." },
          { status: 400 }
        );
      }
      const { error } = await client.from(table).delete().eq("id", id);
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, table, action });
    }

    if (action === "delete_many") {
      const ids = (body.payload as { ids?: (string | number)[] })?.ids ?? [];
      if (ids.length === 0) {
        return NextResponse.json({ ok: true, table, action, count: 0 });
      }
      const { error } = await client.from(table).delete().in("id", ids);
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, table, action, count: ids.length });
    }

    if (action === "soft_delete") {
      const { id, deleted_by, deleted_at } = (body.payload ?? {}) as {
        id?: string;
        deleted_by?: string;
        deleted_at?: string;
      };
      if (!id) {
        return NextResponse.json(
          { ok: false, error: "Missing record id for soft_delete." },
          { status: 400 }
        );
      }
      const { error } = await client
        .from(table)
        .update({
          is_deleted: true,
          deleted_by: deleted_by || "Staff",
          deleted_at: deleted_at || new Date().toISOString(),
        })
        .eq("id", id);
      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, table, action });
    }

    return NextResponse.json(
      { ok: false, error: "Unsupported action." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Database sync write failed.",
      },
      { status: 500 }
    );
  }
}
