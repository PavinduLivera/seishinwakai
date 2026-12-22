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

export function calculateAgeFromDob(dob?: string): number | null {
  if (!dob) return null;
  const trimmed = dob.trim();
  if (!trimmed) return null;
  const parsed = new Date(`${trimmed}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < parsed.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export interface MembershipFeeRecord {
  paid: boolean;
  paid_date?: string;
  receipt_no?: string;
}

export function isEligibleForInstructor(belt: BeltRank): boolean {
  const minIndex = BELT_RANKS.indexOf("2nd Dan - Black");
  const idx = BELT_RANKS.indexOf(belt);
  return idx >= minIndex && minIndex !== -1;
}

export const DAN_BELT_RANKS: BeltRank[] = BELT_RANKS.filter((b) =>
  b.includes("Dan")
);

export function isBlackBelt(belt?: string): boolean {
  if (!belt) return false;
  const lower = belt.toLowerCase();
  return lower.includes("dan") || lower.includes("black");
}

export interface BlackBeltCertificate {
  certificate_no: string;
  dan_rank: BeltRank;
  issued_date: string;
  examiner?: string;
  grading_event_id?: string;
  grading_event_title?: string;
  remarks?: string;
}

export interface VerifiedBlackBeltCertificate {
  certificate_no: string;
  holder_name: string;
  calling_name?: string;
  reg_no: string;
  profile_photo_url?: string;
  dan_rank: string;
  issued_date: string;
  dojo_name: string;
  examiner: string;
  grading_event_title?: string;
  nationality?: string;
  status: PlayerStatus;
  issuing_authority: string;
  source: "member_registry" | "grading_record";
}

export const MEMBERSHIP_FEE_START_YEAR = 2027;

/**
 * Annual membership fees are collected starting from 2027 onwards (no fee for 2026).
 */
export function isAnnualFeeApplicableYear(year: string | number): boolean {
  const y = typeof year === "number" ? year : parseInt(String(year), 10);
  return Number.isFinite(y) && y >= MEMBERSHIP_FEE_START_YEAR;
}

/**
 * Returns the active annual membership fee year (always >= 2027).
 */
export function getActiveMembershipFeeYear(): string {
  const nowYear = new Date().getFullYear();
  return String(Math.max(nowYear, MEMBERSHIP_FEE_START_YEAR));
}

/**
 * Returns selectable annual membership fee years starting from 2027 (excludes 2026 and earlier).
 */
export function getMembershipFeeYears(): string[] {
  const base = Math.max(new Date().getFullYear(), MEMBERSHIP_FEE_START_YEAR);
  return Array.from(
    new Set([
      String(MEMBERSHIP_FEE_START_YEAR),
      String(base),
      String(base + 1),
    ])
  ).sort();
}

export function getAnnualFeeStatus(
  player: Pick<Player, "membership_renewals">,
  year: string
): MembershipFeeRecord {
  return player.membership_renewals?.[year] ?? { paid: false };
}

export type ChampionshipLevel = "Club" | "Provincial" | "National";

export const CHAMPIONSHIP_LEVELS: ChampionshipLevel[] = [
  "Club",
  "Provincial",
  "National",
];

export type AchievementEventType = "Kata" | "Kumite";

export const ACHIEVEMENT_EVENT_TYPES: AchievementEventType[] = [
  "Kata",
  "Kumite",
];

export type AchievementPlacement =
  | "Gold (1st Place)"
  | "Silver (2nd Place)"
  | "Bronze (3rd Place)"
  | "Finalist";

export const ACHIEVEMENT_PLACEMENTS: AchievementPlacement[] = [
  "Gold (1st Place)",
  "Silver (2nd Place)",
  "Bronze (3rd Place)",
  "Finalist",
];

export const KUMITE_WEIGHT_CLASSES = [
  "-30kg",
  "-35kg",
  "-40kg",
  "-45kg",
  "-47kg",
  "-48kg",
  "-50kg",
  "-52kg",
  "-53kg",
  "-55kg",
  "-57kg",
  "-59kg",
  "-60kg",
  "-61kg",
  "-63kg",
  "-67kg",
  "-68kg",
  "-70kg",
  "-75kg",
  "-76kg",
  "-84kg",
  "+54kg",
  "+59kg",
  "+61kg",
  "+68kg",
  "+70kg",
  "+76kg",
  "+84kg",
  "Open Weight",
] as const;

export interface PlayerAchievement {
  id: string;
  championship_level: ChampionshipLevel;
  championship_name: string;
  event_type: AchievementEventType;
  weight_class?: string; // Applies when event_type === "Kumite"
  age_category?: string;
  placement: AchievementPlacement;
  date: string;
  venue?: string;
  added_by?: "player" | "admin";
}

export interface Member {
  id: string;
  reg_no: string;
  profile_photo_url?: string; // External storage URL (Supabase Storage / CDN) or compressed demo preview
  calling_name?: string; // Everyday calling name used at the dojo
  full_name: string; // Full official name as printed on certificates
  dob: string;
  gender: "Male" | "Female";
  nationality?: string;
  attends_school?: boolean;
  school_name?: string;
  phone: string;
  guardian_name?: string;
  emergency_name?: string;
  emergency_relationship?: string;
  emergency_phone_1?: string;
  emergency_phone_2?: string;
  dojo_id: number;
  dojo_name: string;
  sensei_name: string;
  current_belt: BeltRank;
  joined_date: string;
  status: PlayerStatus;
  /** Whether this person is an official Seishinwakai Association Member (with JKS ID & annual fee). False for external/school-only players who train at another dojo. */
  is_association_member?: boolean;
  /** Optional name of the external dojo/association if is_association_member is false */
  external_dojo_name?: string;
  /** Whether this person actively trains/competes as a Player (defaults to true). An Instructor can also be a Player. */
  is_player?: boolean;
  membership_renewals?: Record<string, MembershipFeeRecord>;
  achievements?: PlayerAchievement[];
  /** Official Black Belt (Dan) Certificate Registration Numbers awarded to this member */
  dan_certificates?: BlackBeltCertificate[];
  notes?: string;
}

/** Backward-compatible alias — every Player is stored in the unified registry (Association Member OR Non-Member External/School Player) */
export type Player = Member;

export function isMemberPlayer(member: Pick<Member, "is_player">): boolean {
  return member.is_player !== false;
}

export function isAssociationMember(
  member: Pick<Member, "is_association_member">
): boolean {
  return member.is_association_member !== false;
}

/**
 * Returns true if calling_name is a real name (at least 2 letters, not a single-letter initial like "S" or "M.").
 */
export function hasValidCallingName(callingName?: string): boolean {
  if (!callingName) return false;
  const cleaned = callingName.replace(/[^a-zA-Z0-9\u0D80-\u0DFF]/g, "").trim();
  return cleaned.length >= 2;
}

/**
 * Display name for a Member:
 * - Uses calling_name if a valid calling name (2+ letters) is provided
 * - Otherwise uses full_name (never displays a single-letter initial)
 */
export function getMemberDisplayName(
  member: Pick<Member, "calling_name" | "full_name">
): string {
  if (hasValidCallingName(member.calling_name)) {
    return member.calling_name!.trim();
  }
  return (member.full_name || "").trim();
}

/**
 * 2-letter avatar initials (skips 1-letter initials like "S C" in "S C Madushanka Herath" -> "MH").
 */
export function getMemberInitials(
  member: Pick<Member, "calling_name" | "full_name">
): string {
  const display = getMemberDisplayName(member);
  const words = display.split(/\s+/).filter(Boolean);
  const fullWords = words.filter(
    (w) => w.replace(/[^a-zA-Z0-9\u0D80-\u0DFF]/g, "").length >= 2
  );
  const source = fullWords.length > 0 ? fullWords : words;
  if (source.length === 0) return "?";
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase();
  return (source[0][0] + source[source.length - 1][0]).toUpperCase();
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

export type GradingResultStatus =
  | "pending"
  | "pass"
  | "provisional_pass"
  | "fail"
  | "absent";

export function normalizeGradingResultStatus(raw: string): GradingResultStatus {
  const lower = (raw || "").trim().toLowerCase();
  if (lower === "pass" || lower === "passed") return "pass";
  if (
    lower === "provisional_pass" ||
    lower === "provisional pass" ||
    lower === "provisional" ||
    lower === "merit"
  ) {
    return "provisional_pass";
  }
  if (lower === "fail" || lower === "failed") return "fail";
  if (lower === "absent") return "absent";
  return "pending";
}

export function formatGradingResultLabel(status: GradingResultStatus): string {
  switch (status) {
    case "pass":
      return "Pass";
    case "provisional_pass":
      return "Provisional Pass";
    case "fail":
      return "Fail";
    case "absent":
      return "Absent";
    default:
      return "Pending";
  }
}

export function getGradingResultBadgeStyle(
  status: GradingResultStatus
): string {
  switch (status) {
    case "pass":
      return "bg-green-100 text-green-700";
    case "provisional_pass":
      return "bg-blue-100 text-blue-700";
    case "fail":
      return "bg-red-100 text-red-700";
    case "absent":
      return "bg-gray-200 text-gray-600";
    default:
      return "bg-amber-100 text-amber-700";
  }
}

export interface GradingLetterRange {
  letter: "A" | "B" | "C" | "W";
  range: string;
  min: number;
  max: number;
}

export const GRADING_LETTER_SCALE: GradingLetterRange[] = [
  { letter: "A", range: "75 – 100", min: 75, max: 100 },
  { letter: "B", range: "65 – 74", min: 65, max: 74 },
  { letter: "C", range: "50 – 64", min: 50, max: 64 },
  { letter: "W", range: "0 – 49", min: 0, max: 49 },
];

/**
 * Converts a numeric grading mark into its official letter grade (A / B / C / W):
 *   75 - 100 -> A
 *   65 - 74  -> B
 *   50 - 64  -> C
 *   0  - 49  -> W
 * Numeric marks are never revealed when using this formatter on public result views.
 */
export function formatMarkToGradeLetter(raw?: string | number | null): string {
  if (raw === undefined || raw === null) return "—";
  const str = String(raw).trim();
  if (!str || str === "-" || str === "—" || str.toLowerCase() === "n/a") {
    return "—";
  }

  const upper = str.toUpperCase();
  if (upper === "A" || upper === "B" || upper === "C" || upper === "W") {
    return upper;
  }

  const numMatch = str.match(/^(\d+(?:\.\d+)?)\s*(?:%|\/\s*100)?$/);
  if (numMatch) {
    const score = parseFloat(numMatch[1]);
    if (!Number.isNaN(score)) {
      if (score >= 75) return "A";
      if (score >= 65) return "B";
      if (score >= 50) return "C";
      return "W";
    }
  }

  return str;
}

export function getGradeLetterBadgeStyle(letter: string): string {
  switch (letter.trim().toUpperCase()) {
    case "A":
      return "bg-emerald-50 text-[#047a32] border border-emerald-200";
    case "B":
      return "bg-blue-50 text-blue-700 border border-blue-200";
    case "C":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "W":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "text-zinc-500";
  }
}

/**
 * Returns the list of examination sections (Kihon / Shitei Kata / Sentei Kata / Kumite)
 * where the candidate received a 'W' grade (0 - 49).
 */
export function getWGradeComponents(
  scores: Pick<GradingResult, "kihon" | "shitei_kata" | "sentei_kata" | "kumite">
): string[] {
  const sections: string[] = [];
  if (formatMarkToGradeLetter(scores.kihon) === "W") sections.push("Kihon");
  if (formatMarkToGradeLetter(scores.shitei_kata) === "W") {
    sections.push("Shitei Kata");
  }
  if (formatMarkToGradeLetter(scores.sentei_kata) === "W") {
    sections.push("Sentei Kata");
  }
  if (formatMarkToGradeLetter(scores.kumite) === "W") sections.push("Kumite");
  return sections;
}

export function hasAnyWGrade(
  scores: Pick<GradingResult, "kihon" | "shitei_kata" | "sentei_kata" | "kumite">
): boolean {
  return getWGradeComponents(scores).length > 0;
}

/**
 * Official grading rule: If a candidate receives a 'W' (0 - 49) in ANY section,
 * a 'pass' result is automatically downgraded to 'provisional_pass'
 * (must re-sit the grading examination next year).
 */
export function resolveEffectiveGradingResult(
  res: Pick<
    GradingResult,
    "result" | "kihon" | "shitei_kata" | "sentei_kata" | "kumite"
  >
): GradingResultStatus {
  if (res.result === "pass" && hasAnyWGrade(res)) {
    return "provisional_pass";
  }
  return res.result;
}

export const SHOTOKAN_KATAS = [
  "Taikyoku Shodan",
  "Heian Shodan",
  "Heian Nidan",
  "Heian Sandan",
  "Heian Yondan",
  "Heian Godan",
  "Tekki Shodan",
  "Tekki Nidan",
  "Tekki Sandan",
  "Bassai Dai",
  "Bassai Sho",
  "Kanku Dai",
  "Kanku Sho",
  "Empi",
  "Jion",
  "Hangetsu",
  "Jitte",
  "Gankaku",
  "Nijushiho",
  "Sochin",
  "Unsu",
  "Chinte",
  "Jiin",
  "Meikyo",
  "Wankan",
  "Gojushiho Dai",
  "Gojushiho Sho",
] as const;

export type ShotokanKata = (typeof SHOTOKAN_KATAS)[number];

export interface GradingResult {
  id: string;
  grading_event_id: string;
  player_id: string;
  reg_no: string;
  player_name: string;
  dojo_name: string;
  previous_belt: BeltRank;
  applied_belt: BeltRank;
  kihon?: string;
  shitei_kata_name?: string;
  shitei_kata?: string;
  sentei_kata_name?: string;
  sentei_kata?: string;
  kumite?: string;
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

export type DojoBranchType = "private_dojo" | "school";

export interface DojoBranch {
  id: number;
  name: string;
  branch_type?: DojoBranchType; // Only "private_dojo" is displayed publicly as a Training Center
  senseiName: string;
  senseiId?: string;
  address: string;
  phone: string;
  mapLink?: string;
  image?: string;
  sessions: DojoSession[];
  features?: string[];
  status: "active" | "inactive";
  external_branch_id?: string;
}

export interface InstructorAccount {
  id: string;
  instructor_code: string; // Separate Instructor ID e.g. "SWK-INS-001"
  player_id?: string; // Linked Member ID (must be a registered 2nd Dan+ Member)
  member_reg_no?: string; // Linked Member No e.g. "JKS0007"
  email: string; // Portal login email
  password: string; // Demo only — replace with Supabase Auth in production
  name: string;
  rank: string;
  role: string;
  phone: string;
  dojo_name: string; // Optional — may be "" (Unassigned)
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

export type SchoolChampionshipLevel =
  | "Zonal"
  | "District"
  | "Provincial"
  | "All-Island"
  | "National"
  | "Invitational";

export const SCHOOL_CHAMPIONSHIP_LEVELS: SchoolChampionshipLevel[] = [
  "Zonal",
  "District",
  "Provincial",
  "All-Island",
  "National",
  "Invitational",
];

export const SCHOOL_OVERALL_RESULTS = [
  "Overall Champions",
  "1st Runner-Up",
  "2nd Runner-Up",
  "Age Group Champions",
  "Best School Team",
  "Medal Winners",
] as const;

export type SchoolPlayerEventType =
  | "Kata"
  | "Kumite"
  | "Team Kata"
  | "Team Kumite";

export const SCHOOL_PLAYER_EVENT_TYPES: SchoolPlayerEventType[] = [
  "Kata",
  "Kumite",
  "Team Kata",
  "Team Kumite",
];

export interface SchoolPlayerAchievement {
  id: string;
  member_id?: string; // Optional link to registered Association Member
  member_reg_no?: string; // e.g. JKS0005
  player_name: string;
  event_type: SchoolPlayerEventType;
  weight_class?: string; // Shown/required for Kumite / Team Kumite
  age_category?: string; // e.g. Under 14 Boys, Under 16 Girls
  placement: AchievementPlacement;
}

export interface SchoolAchievement {
  id: string;
  school_id: number;
  school_name: string;
  assigned_coach: string;
  championship_level: SchoolChampionshipLevel;
  championship_name: string;
  date: string; // YYYY-MM-DD
  venue?: string;
  overall_result: string;
  gold_count: number;
  silver_count: number;
  bronze_count: number;
  player_achievements?: SchoolPlayerAchievement[];
  notes?: string;
  /** Reserved for future public display; currently internal for Chief & Instructors */
  is_public?: boolean;
  created_at: string;
  created_by: string;
  updated_at?: string;
  updated_by?: string;
  /** Soft-delete fields — records are NEVER physically deleted from DB */
  is_deleted?: boolean;
  deleted_at?: string;
  deleted_by?: string;
}
