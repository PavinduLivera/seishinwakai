import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  BlackBeltCertificate,
  VerifiedBlackBeltCertificate,
  isBlackBelt,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ISSUING_AUTHORITY =
  "Japan Karate Do Shotokan Ryu Seishinwakai (Sri Lanka)";

/**
 * GET /api/public/verify-certificate?cert=JKS-DAN-0001
 * Public Black Belt (Dan) Certificate Verification endpoint.
 * Returns ONLY public verification particulars (never exposes phone, DOB, or emergency contacts).
 */
export async function GET(request: NextRequest) {
  const rawCert = request.nextUrl.searchParams.get("cert") || "";
  const certNo = rawCert.trim();

  if (!certNo) {
    return NextResponse.json(
      {
        configured: true,
        found: false,
        error: "Please enter a Certificate Registration Number.",
        certificate: null,
      },
      { status: 400 }
    );
  }

  const ctx = getSupabaseServerClient(false);
  if (!ctx || ctx.mode !== "service_role") {
    // Without service_role key on the server, RLS blocks anon reads on members/grading_results.
    // Signal client to safely check local cache if available.
    return NextResponse.json(
      {
        configured: false,
        found: false,
        certificate: null,
      },
      { status: 200 }
    );
  }

  const { client } = ctx;
  const targetUpper = certNo.toUpperCase();

  try {
    // 1. Search public.members -> dan_certificates jsonb array
    const { data: membersData, error: membersErr } = await client
      .from("members")
      .select(
        "id, reg_no, full_name, calling_name, profile_photo_url, dojo_name, nationality, status, dan_certificates"
      )
      .not("dan_certificates", "eq", "[]");

    if (!membersErr && Array.isArray(membersData)) {
      for (const row of membersData) {
        const certs = Array.isArray(row.dan_certificates)
          ? (row.dan_certificates as BlackBeltCertificate[])
          : [];
        const matched = certs.find(
          (c) =>
            typeof c?.certificate_no === "string" &&
            c.certificate_no.trim().toUpperCase() === targetUpper
        );
        if (matched) {
          let eventTitle = matched.grading_event_title;
          let eventDate = matched.issued_date;
          let examiner = matched.examiner;

          if (matched.grading_event_id && (!eventTitle || !examiner || !eventDate)) {
            const { data: evData } = await client
              .from("grading_events")
              .select("title, grading_date, examiner, examiners")
              .eq("id", matched.grading_event_id)
              .maybeSingle();

            if (evData) {
              eventTitle = eventTitle || evData.title || undefined;
              eventDate = eventDate || evData.grading_date || "";
              const evExaminers =
                Array.isArray(evData.examiners) && evData.examiners.length > 0
                  ? evData.examiners.join(", ")
                  : evData.examiner || "";
              examiner = examiner || evExaminers;
            }
          }

          const verified: VerifiedBlackBeltCertificate = {
            certificate_no: matched.certificate_no.trim(),
            holder_name: String(row.full_name || ""),
            calling_name: row.calling_name ? String(row.calling_name) : undefined,
            reg_no: String(row.reg_no || ""),
            profile_photo_url: row.profile_photo_url
              ? String(row.profile_photo_url)
              : undefined,
            dan_rank: matched.dan_rank || "1st Dan - Black",
            issued_date: eventDate || "",
            dojo_name: String(row.dojo_name || ""),
            examiner:
              examiner || "Shihan Samuel Chaminda Herath (Chief Instructor)",
            grading_event_title: eventTitle,
            nationality: row.nationality ? String(row.nationality) : undefined,
            status: row.status === "inactive" ? "inactive" : "active",
            issuing_authority: ISSUING_AUTHORITY,
            source: "member_registry",
          };

          return NextResponse.json(
            { configured: true, found: true, certificate: verified },
            {
              status: 200,
              headers: {
                "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
              },
            }
          );
        }
      }
    }

    // 2. Fallback: Search public.grading_results for passed Black Belt certificate_no
    const { data: resRows, error: resErr } = await client
      .from("grading_results")
      .select("*")
      .ilike("certificate_no", certNo)
      .in("result", ["pass", "provisional_pass"])
      .limit(5);

    if (!resErr && Array.isArray(resRows)) {
      const blackBeltRes = resRows.find((r) =>
        isBlackBelt(String(r.awarded_belt || ""))
      );
      if (blackBeltRes) {
        const [{ data: memberRow }, { data: eventRow }] = await Promise.all([
          client
            .from("members")
            .select(
              "reg_no, full_name, calling_name, profile_photo_url, dojo_name, nationality, status"
            )
            .eq("id", blackBeltRes.player_id)
            .maybeSingle(),
          client
            .from("grading_events")
            .select("title, grading_date, examiner, examiners")
            .eq("id", blackBeltRes.grading_event_id)
            .maybeSingle(),
        ]);

        const examinerText =
          eventRow && Array.isArray(eventRow.examiners) && eventRow.examiners.length > 0
            ? eventRow.examiners.join(", ")
            : eventRow?.examiner ||
              "Shihan Samuel Chaminda Herath (Chief Instructor)";

        const verified: VerifiedBlackBeltCertificate = {
          certificate_no: String(blackBeltRes.certificate_no || certNo).trim(),
          holder_name: String(
            memberRow?.full_name || blackBeltRes.player_name || ""
          ),
          calling_name: memberRow?.calling_name
            ? String(memberRow.calling_name)
            : undefined,
          reg_no: String(memberRow?.reg_no || blackBeltRes.reg_no || ""),
          profile_photo_url: memberRow?.profile_photo_url
            ? String(memberRow.profile_photo_url)
            : undefined,
          dan_rank: String(blackBeltRes.awarded_belt || "1st Dan - Black"),
          issued_date: String(eventRow?.grading_date || ""),
          dojo_name: String(memberRow?.dojo_name || blackBeltRes.dojo_name || ""),
          examiner: examinerText,
          grading_event_title: eventRow?.title
            ? String(eventRow.title)
            : undefined,
          nationality: memberRow?.nationality
            ? String(memberRow.nationality)
            : undefined,
          status: memberRow?.status === "inactive" ? "inactive" : "active",
          issuing_authority: ISSUING_AUTHORITY,
          source: "grading_record",
        };

        return NextResponse.json(
          { configured: true, found: true, certificate: verified },
          {
            status: 200,
            headers: {
              "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
            },
          }
        );
      }
    }

    return NextResponse.json(
      { configured: true, found: false, certificate: null },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        found: false,
        error:
          err instanceof Error
            ? err.message
            : "Certificate verification lookup failed",
        certificate: null,
      },
      { status: 500 }
    );
  }
}
