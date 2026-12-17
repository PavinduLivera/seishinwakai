export type BeltRank =
  | "10th Kyu - White"
  | "9th Kyu - Yellow"
  | "8th Kyu - Yellow"
  | "7th Kyu - Orange"
  | "6th Kyu - Green"
  | "5th Kyu - Blue"
  | "4th Kyu - Purple"
  | "3rd Kyu - Brown"
  | "2nd Kyu - Brown"
  | "1st Kyu - Brown"
  | "1st Dan - Black"
  | "2nd Dan - Black"
  | "3rd Dan - Black"
  | "4th Dan - Black"
  | "5th Dan - Black";

export const BELT_RANKS: BeltRank[] = [
  "10th Kyu - White",
  "9th Kyu - Yellow",
  "8th Kyu - Yellow",
  "7th Kyu - Orange",
  "6th Kyu - Green",
  "5th Kyu - Blue",
  "4th Kyu - Purple",
  "3rd Kyu - Brown",
  "2nd Kyu - Brown",
  "1st Kyu - Brown",
  "1st Dan - Black",
  "2nd Dan - Black",
  "3rd Dan - Black",
  "4th Dan - Black",
  "5th Dan - Black",
];

const LEGACY_BELT_MAP: Record<string, BeltRank> = {
  "8th Kyu - Orange": "7th Kyu - Orange",
  "7th Kyu - Green": "6th Kyu - Green",
  "6th Kyu - Blue": "5th Kyu - Blue",
  "5th Kyu - Purple": "4th Kyu - Purple",
  "4th Kyu - Purple (Stripe)": "4th Kyu - Purple",
  "2nd Kyu - Brown (Stripe)": "2nd Kyu - Brown",
  "1st Kyu - Brown (Double Stripe)": "1st Kyu - Brown",
};

export function normalizeBeltRank(belt: string): BeltRank {
  if ((BELT_RANKS as string[]).includes(belt)) {
    return belt as BeltRank;
  }
  return LEGACY_BELT_MAP[belt] ?? "10th Kyu - White";
}

export function getNextBelt(current: BeltRank): BeltRank {
  const idx = BELT_RANKS.indexOf(current);
  if (idx === -1 || idx >= BELT_RANKS.length - 1) return current;
  return BELT_RANKS[idx + 1];
}

export function getBeltBadgeStyle(belt: string): string {
  if (belt.includes("White")) return "bg-gray-100 text-gray-800 border border-gray-300";
  if (belt.includes("Yellow")) return "bg-yellow-100 text-yellow-800 border border-yellow-300";
  if (belt.includes("Orange")) return "bg-orange-100 text-orange-800 border border-orange-300";
  if (belt.includes("Green")) return "bg-green-100 text-green-800 border border-green-300";
  if (belt.includes("Blue")) return "bg-blue-100 text-blue-800 border border-blue-300";
  if (belt.includes("Purple")) return "bg-purple-100 text-purple-800 border border-purple-300";
  if (belt.includes("Brown")) return "bg-amber-900/15 text-amber-950 border border-amber-800/30";
  if (belt.includes("Black")) return "bg-zinc-900 text-white border border-zinc-700";
  return "bg-gray-100 text-gray-700 border border-gray-200";
}

export type PlayerStatus = "active" | "inactive";

export interface Player {
  id: string;
  reg_no: string;
  full_name: string;
  dob: string;
  gender: "Male" | "Female";
  phone: string;
  guardian_name?: string;
  dojo_id: number;
  dojo_name: string;
  sensei_name: string;
  current_belt: BeltRank;
  joined_date: string;
  status: PlayerStatus;
  notes?: string;
}

export interface GradingEvent {
  id: string;
  title: string;
  grading_date: string;
  venue: string;
  examiner: string;
  examiners?: string[];
  is_published: boolean;
  created_at: string;
}

export function getEventExaminers(
  event: Pick<GradingEvent, "examiner" | "examiners">
): string[] {
  if (Array.isArray(event.examiners) && event.examiners.length > 0) {
    const cleaned = event.examiners.map((e) => e.trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  return event.examiner
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

export type GradingResultStatus = "pending" | "pass" | "merit" | "fail" | "absent";

export interface GradingResult {
  id: string;
  grading_event_id: string;
  player_id: string;
  reg_no: string;
  player_name: string;
  dojo_name: string;
  previous_belt: BeltRank;
  applied_belt: BeltRank;
  result: GradingResultStatus;
  awarded_belt: BeltRank;
  certificate_no: string;
  remarks?: string;
}

export interface DojoSession {
  day: string;
  time: string;
  focus: string;
}

export interface DojoBranch {
  id: number;
  name: string;
  senseiName: string;
  address: string;
  phone: string;
  mapLink?: string;
  sessions: DojoSession[];
  features?: string[];
  status: "active" | "inactive";
  external_branch_id?: string;
}

export interface InstructorAccount {
  id: string;
  instructor_code: string; // e.g. "SWK-INS-001"
  email: string;
  password: string; // Demo only — replace with Supabase Auth in production
  name: string;
  rank: string;
  role: string;
  phone: string;
  dojo_name: string;
  status: "active" | "inactive";
}

export interface StoreProduct {
  id: number;
  name: string;
  price: number;
  instructor_price: number;
  category: string;
  sizes: string[];
  image: string;
}

export type OrderBuyerType = "player" | "instructor";
export type PricingTier = "standard" | "instructor";

export interface OrderItem {
  name: string;
  size: string;
  qty: number;
  price: number;
  regular_price?: number;
}

export type OrderStatus = "pending" | "completed" | "cancelled";

export type ApprovalRequestStatus = "pending" | "approved" | "rejected";

export interface ApprovalRequest {
  id: string;
  full_name: string;
  dob: string;
  gender: "Male" | "Female";
  phone: string;
  guardian_name?: string;
  dojo_id: number;
  dojo_name: string;
  sensei_name: string;
  previous_experience?: string;
  status: ApprovalRequestStatus;
  submitted_at: string;
  approved_reg_no?: string;
}

export interface SiteReview {
  id: string;
  name: string;
  role: string;
  text: string;
  rating: number;
  image: string;
  is_visible: boolean;
}

export interface SiteMediaConfig {
  heroImage: string;
  winnersImage: string;
  resultsBannerImage: string;
  achievementsBannerImage: string;
  aboutChiefImage: string;
  aboutAssistantImage: string;
}

export type SiteMediaSlot = keyof SiteMediaConfig;

export type CalendarEventCategory =
  | "grading"
  | "tournament"
  | "camp"
  | "holiday"
  | "meeting"
  | "other";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  end_date?: string; // Optional YYYY-MM-DD for multi-day events
  category: CalendarEventCategory;
  venue: string;
  dojo_name: string; // "All Dojos" or specific branch
  description?: string;
  is_public: boolean;
}

export interface StoreOrder {
  id: string;
  order_type?: OrderBuyerType;
  pricing_tier?: PricingTier;
  player_id?: string;
  player_reg_no?: string;
  instructor_id?: string;
  instructor_code?: string;
  player_name: string;
  contact_number: string;
  dojo_branch: string;
  sensei_name: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  notes?: string;
  created_at: string;
}
