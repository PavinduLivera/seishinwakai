import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { DojoBranch, SiteMediaConfig } from "./types";

export interface SupabaseServerContext {
  client: SupabaseClient;
  mode: "service_role" | "anon";
}

export function getSupabaseServerClient(
  requireServiceRole = false
): SupabaseServerContext | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || url.includes("your-project")) return null;

  const hasValidServiceKey =
    Boolean(serviceKey) && !serviceKey!.includes("your_");
  const hasValidAnonKey = Boolean(anonKey) && !anonKey!.includes("your_");

  if (hasValidServiceKey && serviceKey) {
    return {
      client: createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      mode: "service_role",
    };
  }

  if (!requireServiceRole && hasValidAnonKey && anonKey) {
    return {
      client: createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
      mode: "anon",
    };
  }

  return null;
}

// --- Row Mappers (App TypeScript <-> Postgres snake_case) ---

export function dojoToDbRow(d: DojoBranch) {
  return {
    id: d.id,
    name: d.name,
    branch_type: d.branch_type ?? "private_dojo",
    sensei_name: d.senseiName,
    sensei_id: d.senseiId ?? null,
    address: d.address,
    phone: d.phone,
    map_link: d.mapLink ?? null,
    image: d.image ?? null,
    sessions: d.sessions ?? [],
    features: d.features ?? [],
    status: d.status ?? "active",
    external_branch_id: d.external_branch_id ?? null,
  };
}

export function dbRowToDojo(row: Record<string, unknown>): DojoBranch {
  return {
    id: Number(row.id),
    name: String(row.name || ""),
    branch_type:
      row.branch_type === "school" ? "school" : "private_dojo",
    senseiName: String(row.sensei_name || ""),
    senseiId: row.sensei_id ? String(row.sensei_id) : undefined,
    address: String(row.address || ""),
    phone: String(row.phone || ""),
    mapLink: row.map_link ? String(row.map_link) : undefined,
    image: row.image ? String(row.image) : "/Hero-Image.jpg",
    sessions: Array.isArray(row.sessions) ? row.sessions : [],
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    status: row.status === "inactive" ? "inactive" : "active",
    external_branch_id: row.external_branch_id
      ? String(row.external_branch_id)
      : undefined,
  };
}

export function siteMediaToDbRow(m: SiteMediaConfig) {
  return {
    id: "default",
    hero_image: m.heroImage,
    winners_image: m.winnersImage,
    results_banner_image: m.resultsBannerImage,
    achievements_banner_image: m.achievementsBannerImage,
    about_chief_image: m.aboutChiefImage,
    about_assistant_image: m.aboutAssistantImage,
    updated_at: new Date().toISOString(),
  };
}

export function dbRowToSiteMedia(
  row: Record<string, unknown> | null | undefined
): SiteMediaConfig | null {
  if (!row) return null;
  return {
    heroImage: String(row.hero_image || "/Hero-Image.jpg"),
    winnersImage: String(row.winners_image || "/winners.jpg"),
    resultsBannerImage: String(row.results_banner_image || "/Hero-Image.jpg"),
    achievementsBannerImage: String(
      row.achievements_banner_image ||
        "https://images.unsplash.com/photo-1555597673-b21d5c935865"
    ),
    aboutChiefImage: String(
      row.about_chief_image || "/coaches/shihan-herath.jpg"
    ),
    aboutAssistantImage: String(
      row.about_assistant_image || "/coaches/sensei-thilini.jpg"
    ),
  };
}
