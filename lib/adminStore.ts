"use client";

import {
  ApprovalRequest,
  BeltRank,
  BlackBeltCertificate,
  CalendarEvent,
  DojoBranch,
  GradingEvent,
  GradingResult,
  InstructorAccount,
  Member,
  Player,
  PlayerAchievement,
  SchoolAchievement,
  SiteMediaConfig,
  SiteMediaSlot,
  SiteReview,
  StoreOrder,
  StoreProduct,
  OrderStatus,
  VerifiedBlackBeltCertificate,
  getEventExaminers,
  isBlackBelt,
  isEligibleForInstructor,
  isAssociationMember,
  normalizeBeltRank,
  normalizeGradingResultStatus,
} from "./types";

const STORAGE_KEYS = {
  DOJOS: "swk_admin_dojos_v1",
  PLAYERS: "swk_admin_players_v1",
  APPROVALS: "swk_admin_approvals_v1",
  INSTRUCTORS: "swk_admin_instructors_v2",
  PRODUCTS: "swk_admin_products_v1",
  GRADINGS: "swk_admin_gradings_v1",
  RESULTS: "swk_admin_grading_results_v1",
  ORDERS: "swk_admin_orders_v1",
  REVIEWS: "swk_site_reviews_v1",
  SITE_MEDIA: "swk_site_media_v1",
  CALENDAR: "swk_year_calendar_v1",
  SCHOOL_ACHIEVEMENTS: "swk_school_achievements_v1",
  AUTH: "swk_admin_demo_auth_v1",
  INSTRUCTOR_AUTH: "swk_instructor_demo_auth_v1",
  STUDENT_AUTH: "swk_student_demo_auth_v1",
  DEMO_DATA_ENABLED: "swk_demo_data_enabled_v1",
  DEMO_PURGED_V2: "swk_demo_purged_v2",
  MEMBERSHIP_START_NUM: "swk_membership_start_num_v1",
  PUBLIC_BLACK_BELT_COUNT: "swk_public_black_belt_count_v1",
} as const;

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [];

export const INITIAL_SITE_MEDIA: SiteMediaConfig = {
  heroImage: "/Hero-Image.jpg",
  winnersImage: "/winners.jpg",
  resultsBannerImage: "/Hero-Image.jpg",
  achievementsBannerImage:
    "https://images.unsplash.com/photo-1555597673-b21d5c935865",
  aboutChiefImage: "/coaches/shihan-herath.jpg",
  aboutAssistantImage: "/coaches/sensei-thilini.jpg",
};

export const INITIAL_REVIEWS: SiteReview[] = [];

export const INITIAL_APPROVALS: ApprovalRequest[] = [];

export const HARDCODED_DOJO_IDS = new Set<number>([1, 2, 3]);
export const HARDCODED_INSTRUCTOR_IDS = new Set<string>([
  "ins-1",
  "ins-2",
  "ins-3",
  "ins-4",
  "ins-5",
  "ins-6",
]);

export function isHardcodedDojo(id: number): boolean {
  return HARDCODED_DOJO_IDS.has(id);
}

export function isHardcodedInstructor(id: string): boolean {
  return HARDCODED_INSTRUCTOR_IDS.has(id);
}

export const INITIAL_DOJOS: DojoBranch[] = [
  {
    id: 1,
    name: "Hombo Dojo - Piliyandala",
    branch_type: "private_dojo",
    senseiName: "Shihan Samuel Chaminda Herath",
    senseiId: "s-c-herath",
    address: "123 Galle Road, Piliyandala",
    phone: "+94779188042",
    mapLink: "https://maps.app.goo.gl/WWatjJQidTrdjrLx8?g_st=ic",
    image: "/Hero-Image.jpg",
    sessions: [
      { day: "Monday", time: "4:00 PM - 6:30 PM", focus: "Kata" },
      { day: "Tuesday", time: "4:00 PM - 6:30 PM", focus: "Kids Kata" },
      { day: "Wednesday", time: "4:00 PM - 6:30 PM", focus: "Kumite" },
      { day: "Thursday", time: "4:00 PM - 6:30 PM", focus: "Kids Kumite" },
      { day: "Friday", time: "4:00 PM - 6:30 PM", focus: "Kata" },
      { day: "Saturday", time: "2:00 PM - 4:00 PM", focus: "Kids Kumite" },
      { day: "Saturday", time: "4:00 PM - 6:30 PM", focus: "Kumite" },
    ],
    features: ["Kids & Adults", "Tournament Training", "Black Belt Coaching"],
    status: "active",
  },
  {
    id: 2,
    name: "YMCA Branch - Moratuwa",
    branch_type: "private_dojo",
    senseiName: "Sensei Pavindu Livera",
    senseiId: "pavindu-livera",
    address: "New Galle Road, Moratuwa",
    phone: "+94766059600",
    mapLink: "https://maps.app.goo.gl/14mRgbp2YYwnqi6F6?g_st=ic",
    image: "/Hero-Image.jpg",
    sessions: [
      { day: "Thursday", time: "4:00 PM - 6:00 PM", focus: "Kata" },
      { day: "Saturday", time: "7:30 AM - 9:00 AM", focus: "Kumite" },
    ],
    features: ["Kids Specialized", "Physical Fitness"],
    status: "active",
  },
  {
    id: 3,
    name: "Dehiwala Dojo",
    branch_type: "private_dojo",
    senseiName: "Sensei Tharidu Eranda",
    senseiId: "tharidu-eranda",
    address: "Kawdana Road, Dehiwala",
    phone: "+94701074489",
    mapLink: "https://maps.app.goo.gl/wYkRcEfEGpPzzVss8",
    image: "/Hero-Image.jpg",
    sessions: [
      { day: "Tuesday", time: "4:00 PM - 6:00 PM", focus: "Kata" },
      { day: "Saturday", time: "1:30 PM - 3:00 PM", focus: "Kumite" },
    ],
    features: ["Kids Specialized", "Self Defense", "Physical Fitness"],
    status: "active",
  },
];

export const INITIAL_INSTRUCTORS: InstructorAccount[] = [
  {
    id: "ins-1",
    instructor_code: "SWK-INS-001",
    email: "seishinwakai@gmail.com",
    password: "Admin@sc89@",
    name: "Shihan Samuel Chaminda Herath",
    rank: "5th Dan - Black",
    role: "Founder & Chief Instructor",
    phone: "0779188042",
    dojo_name: "Hombo Dojo - Piliyandala",
    status: "active",
  },
  {
    id: "ins-2",
    instructor_code: "SWK-INS-002",
    email: "thilini@seishinwakai.lk",
    password: "instructor123",
    name: "Sensei P. Thilini Priyangani Kulathunga",
    rank: "4th Dan - Black",
    role: "Assistant Chief Instructor",
    phone: "0771514526",
    dojo_name: "Hombo Dojo - Piliyandala",
    status: "active",
  },
  {
    id: "ins-3",
    instructor_code: "SWK-INS-003",
    email: "pavindu@seishinwakai.lk",
    password: "instructor123",
    name: "Sensei Pavindu Livera",
    rank: "2nd Dan - Black",
    role: "Branch Instructor",
    phone: "0766059600",
    dojo_name: "YMCA Branch - Moratuwa",
    status: "active",
  },
  {
    id: "ins-4",
    instructor_code: "SWK-INS-004",
    email: "tharidu@seishinwakai.lk",
    password: "instructor123",
    name: "Sensei Tharidu Eranda",
    rank: "2nd Dan - Black",
    role: "Branch Instructor",
    phone: "0701074489",
    dojo_name: "Dehiwala Dojo",
    status: "active",
  },
  {
    id: "ins-5",
    instructor_code: "SWK-INS-005",
    email: "olan@seishinwakai.lk",
    password: "instructor123",
    name: "Sensei S Olan Bermil Fernando",
    rank: "2nd Dan - Black",
    role: "Junior Instructor",
    phone: "0789901480",
    dojo_name: "Hombo Dojo - Piliyandala",
    status: "active",
  },
  {
    id: "ins-6",
    instructor_code: "SWK-INS-006",
    email: "sandula@seishinwakai.lk",
    password: "instructor123",
    name: "Sensei Sandula Sewmin Fonseka",
    rank: "2nd Dan - Black",
    role: "Junior Instructor",
    phone: "0743544108",
    dojo_name: "",
    status: "active",
  },
];

export const INITIAL_PRODUCTS: StoreProduct[] = [];

export const INITIAL_PLAYERS: Player[] = [];

export const INITIAL_GRADINGS: GradingEvent[] = [];

export const INITIAL_RESULTS: GradingResult[] = [];

export const INITIAL_ORDERS: StoreOrder[] = [];

/**
 * One-time clean migration: Purges all legacy demo data from browser localStorage
 * while keeping ONLY the hardcoded Dojos & Instructors until real records replace them.
 */
function ensureDemoDataPurged(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(STORAGE_KEYS.DEMO_PURGED_V2) === "true") {
      return;
    }
    const keysToReset = [
      STORAGE_KEYS.DOJOS,
      STORAGE_KEYS.PLAYERS,
      STORAGE_KEYS.APPROVALS,
      STORAGE_KEYS.INSTRUCTORS,
      STORAGE_KEYS.PRODUCTS,
      STORAGE_KEYS.GRADINGS,
      STORAGE_KEYS.RESULTS,
      STORAGE_KEYS.ORDERS,
      STORAGE_KEYS.REVIEWS,
      STORAGE_KEYS.CALENDAR,
      STORAGE_KEYS.SCHOOL_ACHIEVEMENTS,
      STORAGE_KEYS.STUDENT_AUTH,
    ];
    keysToReset.forEach((k) => {
      window.localStorage.removeItem(k);
      window.localStorage.removeItem(`${k}_clean`);
    });
    window.localStorage.setItem(STORAGE_KEYS.DEMO_DATA_ENABLED, "false");
    window.localStorage.setItem(STORAGE_KEYS.DEMO_PURGED_V2, "true");
  } catch {
    // Ignore storage errors
  }
}

export function isDemoDataEnabled(): boolean {
  return false;
}

export function setDemoDataEnabled(_enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.DEMO_DATA_ENABLED, "false");
    window.dispatchEvent(new Event("storage"));
  } catch {
    // Ignore storage errors
  }
}

function getScopedStorageKey(key: string): string {
  return key;
}

function readStorage<T>(
  key: string,
  defaultFallback: T,
  _legacyCleanFallback?: T
): T {
  if (typeof window === "undefined") return defaultFallback;
  ensureDemoDataPurged();
  try {
    const scopedKey = getScopedStorageKey(key);
    const raw = window.localStorage.getItem(scopedKey);
    if (!raw) {
      window.localStorage.setItem(scopedKey, JSON.stringify(defaultFallback));
      return defaultFallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return defaultFallback;
  }
}

function writeStorage<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  ensureDemoDataPurged();
  try {
    const scopedKey = getScopedStorageKey(key);
    window.localStorage.setItem(scopedKey, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save local admin data:", err);
  }
}

// --- Live Supabase Background Sync & Hydration ---
export type SupabaseSyncStatus = "live" | "readonly" | "local";

let lastSyncStatus: SupabaseSyncStatus = "local";

export function getSupabaseSyncStatus(): SupabaseSyncStatus {
  return lastSyncStatus;
}

function pushToSupabase(
  table: string,
  action: "upsert" | "upsert_many" | "delete" | "delete_many" | "soft_delete",
  payload: unknown
): void {
  if (typeof window === "undefined") return;
  void fetch("/api/db/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table, action, payload }),
  })
    .then(async (res) => {
      if (res.ok) {
        lastSyncStatus = "live";
      } else {
        const errBody = await res.json().catch(() => ({}));
        console.warn(
          `[Supabase Sync] ${action} on "${table}" failed (${res.status}):`,
          (errBody as { error?: string }).error || res.statusText
        );
      }
    })
    .catch(() => {
      // Keep local optimistic state intact when offline or unconfigured
    });
}

/**
 * Hydrates local browser cache from Supabase Postgres:
 * - scope = "public": uses Edge-Cached GET /api/public/bootstrap (60s CDN cache)
 * - scope = "full": uses live GET /api/db/sync for /admin & /portal & /results
 */
export async function hydrateFromSupabase(
  scope: "public" | "full"
): Promise<{ status: SupabaseSyncStatus }> {
  if (typeof window === "undefined") return { status: "local" };
  ensureDemoDataPurged();

  try {
    const endpoint =
      scope === "public" ? "/api/public/bootstrap" : "/api/db/sync";
    const res = await fetch(endpoint, {
      cache: scope === "full" ? "no-store" : "default",
    });
    if (!res.ok) {
      lastSyncStatus = "local";
      return { status: "local" };
    }

    const json = (await res.json()) as {
      configured?: boolean;
      writable?: boolean;
      errors?: Record<string, string>;
      data?: {
        dojos?: DojoBranch[] | null;
        members?: Member[] | null;
        instructors?: InstructorAccount[] | null;
        grading_events?: GradingEvent[] | null;
        grading_results?: GradingResult[] | null;
        school_achievements?: SchoolAchievement[] | null;
        products?: StoreProduct[] | null;
        orders?: StoreOrder[] | null;
        approval_requests?: ApprovalRequest[] | null;
        calendar_events?: CalendarEvent[] | null;
        site_reviews?: SiteReview[] | null;
        site_media?: SiteMediaConfig | null;
        black_belt_count?: number | null;
      } | null;
    };

    if (!json.configured || !json.data) {
      lastSyncStatus = "local";
      return { status: "local" };
    }

    const d = json.data;
    if (Array.isArray(d.dojos) && d.dojos.length > 0) {
      writeStorage(STORAGE_KEYS.DOJOS, d.dojos);
    }
    if (Array.isArray(d.instructors) && d.instructors.length > 0) {
      writeStorage(STORAGE_KEYS.INSTRUCTORS, d.instructors);
    }
    if (Array.isArray(d.members)) {
      writeStorage(STORAGE_KEYS.PLAYERS, d.members);
    }
    if (Array.isArray(d.grading_events)) {
      writeStorage(STORAGE_KEYS.GRADINGS, d.grading_events);
    }
    if (Array.isArray(d.grading_results)) {
      writeStorage(STORAGE_KEYS.RESULTS, d.grading_results);
    }
    if (Array.isArray(d.school_achievements)) {
      writeStorage(STORAGE_KEYS.SCHOOL_ACHIEVEMENTS, d.school_achievements);
    }
    if (Array.isArray(d.products)) {
      writeStorage(STORAGE_KEYS.PRODUCTS, d.products);
    }
    if (Array.isArray(d.orders)) {
      writeStorage(STORAGE_KEYS.ORDERS, d.orders);
    }
    if (Array.isArray(d.approval_requests)) {
      writeStorage(STORAGE_KEYS.APPROVALS, d.approval_requests);
    }
    if (Array.isArray(d.calendar_events)) {
      writeStorage(STORAGE_KEYS.CALENDAR, d.calendar_events);
    }
    if (Array.isArray(d.site_reviews)) {
      writeStorage(STORAGE_KEYS.REVIEWS, d.site_reviews);
    }
    if (d.site_media) {
      writeStorage(STORAGE_KEYS.SITE_MEDIA, d.site_media);
    }
    if (typeof d.black_belt_count === "number" && d.black_belt_count >= 0) {
      writeStorage(STORAGE_KEYS.PUBLIC_BLACK_BELT_COUNT, d.black_belt_count);
    }

    const hasBlockingTableErrors =
      Boolean(json.errors) &&
      Object.keys(json.errors!).length >= 6;

    if (json.errors && Object.keys(json.errors).length > 0) {
      console.warn("[Supabase Sync] Table read errors:", json.errors);
    }

    lastSyncStatus =
      hasBlockingTableErrors
        ? "readonly"
        : scope === "public"
        ? "live"
        : json.writable
        ? "live"
        : "readonly";

    window.dispatchEvent(new Event("storage"));
    return { status: lastSyncStatus };
  } catch {
    lastSyncStatus = "local";
    return { status: "local" };
  }
}

/**
 * Pushes any locally-created records up to Supabase Postgres (useful right after
 * connecting a brand-new Supabase database), then re-hydrates from live DB.
 */
export async function syncBidirectionalWithSupabase(): Promise<{
  status: SupabaseSyncStatus;
}> {
  if (typeof window === "undefined") return { status: "local" };
  const batches: { table: string; payload: unknown }[] = [
    { table: "dojos", payload: getDojos() },
    { table: "members", payload: getPlayers() },
    { table: "instructors", payload: getInstructors() },
    { table: "grading_events", payload: getGradingEvents() },
    { table: "grading_results", payload: getGradingResults() },
    { table: "school_achievements", payload: getSchoolAchievements(true) },
    { table: "products", payload: getStoreProducts() },
    { table: "orders", payload: getOrders() },
    { table: "approval_requests", payload: getApprovalRequests() },
    { table: "calendar_events", payload: getCalendarEvents() },
    { table: "site_reviews", payload: getReviews() },
  ];

  for (const b of batches) {
    if (Array.isArray(b.payload) && b.payload.length > 0) {
      try {
        await fetch("/api/db/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: b.table,
            action: "upsert_many",
            payload: b.payload,
          }),
        });
      } catch {
        // Ignore individual offline errors
      }
    }
  }

  return hydrateFromSupabase("full");
}

// --- Demo Auth Helpers (Swap with Supabase Auth later) ---
export type AdminAccountRole = "Chief Instructor" | "Instructor";

export interface DemoAdminUser {
  email: string;
  name: string;
  role: AdminAccountRole;
  instructor_id?: string;
  instructor_code?: string;
  dojo_name?: string;
  rank?: string;
}

export function isChiefInstructor(user: DemoAdminUser | null): boolean {
  return user?.role === "Chief Instructor";
}

export function getDemoAdminUser(): DemoAdminUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.AUTH);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Omit<DemoAdminUser, "role"> & {
      role: string;
    };
    // Normalize legacy "Super Admin" role to "Chief Instructor"
    if (parsed.role === "Super Admin") {
      return { ...parsed, role: "Chief Instructor" };
    }
    return parsed as DemoAdminUser;
  } catch {
    return null;
  }
}

export function setDemoAdminUser(user: DemoAdminUser | null): void {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem(STORAGE_KEYS.AUTH);
  } else {
    window.localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(user));
  }
}

export function authenticateAdminPortal(
  identifier: string,
  password: string
): { user?: DemoAdminUser; error?: string } {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanId || !cleanPass) {
    return { error: "Please enter your Email / Instructor ID and Password." };
  }

  // 1. Chief Instructor account (seishinwakai@gmail.com or SWK-INS-001)
  if (
    cleanId === "seishinwakai@gmail.com" ||
    cleanId === "swk-ins-001"
  ) {
    const chief = getInstructors().find(
      (i) => i.instructor_code.toUpperCase() === "SWK-INS-001"
    );
    const storedChiefPass = chief?.password || "";
    const isLegacyPlaceholder =
      !storedChiefPass ||
      storedChiefPass === "instructor123" ||
      storedChiefPass === "admin123";
    const expectedPass = isLegacyPlaceholder ? "Admin@sc89@" : storedChiefPass;
    const passwordMatches = cleanPass === expectedPass;

    if (!passwordMatches) {
      return { error: "Incorrect password. Please try again." };
    }

    const chiefUser: DemoAdminUser = {
      email: "seishinwakai@gmail.com",
      name: chief?.name || "Shihan Samuel Chaminda Herath",
      role: "Chief Instructor",
      instructor_id: chief?.id,
      instructor_code: chief?.instructor_code || "SWK-INS-001",
      dojo_name: chief?.dojo_name || "Hombo Dojo - Piliyandala",
      rank: chief?.rank || "5th Dan Black Belt",
    };
    setDemoAdminUser(chiefUser);
    if (chief) setLoggedInInstructor(chief);
    setLoggedInStudent(null);
    return { user: chiefUser };
  }

  // 2. Branch Instructor login (matched by Instructor ID or Email)
  const matched = getInstructors().find(
    (ins) =>
      ins.email.toLowerCase() === cleanId ||
      ins.instructor_code.toLowerCase() === cleanId
  );

  if (!matched) {
    return {
      error:
        "Account not found. Check your Email or Instructor ID (e.g. SWK-INS-003).",
    };
  }
  if (matched.status !== "active") {
    return { error: "This instructor account is currently inactive." };
  }
  if (matched.password !== cleanPass) {
    return { error: "Incorrect password. Please try again." };
  }

  const isChiefRole = matched.role.toLowerCase().includes("founder");
  const sessionUser: DemoAdminUser = {
    email: matched.email,
    name: matched.name,
    role: isChiefRole ? "Chief Instructor" : "Instructor",
    instructor_id: matched.id,
    instructor_code: matched.instructor_code,
    dojo_name: matched.dojo_name,
    rank: matched.rank,
  };

  setDemoAdminUser(sessionUser);
  setLoggedInInstructor(matched);
  setLoggedInStudent(null);
  return { user: sessionUser };
}

// --- Password Reset Helpers (Chief Instructor & Branch Instructors) ---
function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

export function verifyInstructorForPasswordReset(
  identifier: string,
  phone: string
): { instructor?: InstructorAccount; error?: string } {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPhone = normalizePhoneDigits(phone);

  if (!cleanId || !cleanPhone) {
    return {
      error: "Please enter both your Email / Instructor ID and Phone Number.",
    };
  }

  const instructors = getInstructors();
  const matched =
    cleanId === "seishinwakai@gmail.com"
      ? instructors.find(
          (i) => i.instructor_code.toUpperCase() === "SWK-INS-001"
        )
      : instructors.find(
          (i) =>
            i.email.toLowerCase() === cleanId ||
            i.instructor_code.toLowerCase() === cleanId
        );

  if (!matched) {
    return {
      error:
        "No account found with that Email or Instructor ID (e.g. SWK-INS-003).",
    };
  }

  if (matched.status !== "active") {
    return {
      error:
        "This account is inactive. Please contact the Chief Instructor for assistance.",
    };
  }

  const storedPhone = normalizePhoneDigits(matched.phone || "");
  if (!storedPhone || storedPhone !== cleanPhone) {
    return {
      error:
        "Phone number does not match our registered instructor record.",
    };
  }

  return { instructor: matched };
}

export function resetInstructorPassword(
  instructorId: string,
  newPassword: string
): { instructor?: InstructorAccount; error?: string } {
  const trimmed = newPassword.trim();
  if (trimmed.length < 6) {
    return { error: "New password must be at least 6 characters long." };
  }

  const list = getInstructors();
  const target = list.find((i) => i.id === instructorId);
  if (!target) {
    return { error: "Instructor account not found." };
  }

  const updatedAccount: InstructorAccount = {
    ...target,
    password: trimmed,
  };
  const updatedList = list.map((i) =>
    i.id === instructorId ? updatedAccount : i
  );
  writeStorage(STORAGE_KEYS.INSTRUCTORS, updatedList);
  return { instructor: updatedAccount };
}

// --- Student Portal Auth (Membership No + Date of Birth) ---
function normalizeDateInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";

  // Already YYYY-MM-DD or YYYY/MM/DD
  const ymd = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, "0")}-${ymd[3].padStart(2, "0")}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }

  return trimmed;
}

export function getLoggedInStudent(): Player | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STUDENT_AUTH);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { id?: string; reg_no?: string };
    if (!saved?.id && !saved?.reg_no) return null;
    const players = getPlayers();
    return (
      players.find(
        (p) =>
          (saved.id && p.id === saved.id) ||
          (saved.reg_no && p.reg_no.toUpperCase() === saved.reg_no.toUpperCase())
      ) ?? null
    );
  } catch {
    return null;
  }
}

export function setLoggedInStudent(player: Player | null): void {
  if (typeof window === "undefined") return;
  if (!player) {
    window.localStorage.removeItem(STORAGE_KEYS.STUDENT_AUTH);
  } else {
    window.localStorage.setItem(
      STORAGE_KEYS.STUDENT_AUTH,
      JSON.stringify({ id: player.id, reg_no: player.reg_no })
    );
  }
}

export function authenticateStudentPortal(
  membershipNo: string,
  birthday: string
): { player?: Player; error?: string } {
  const cleanReg = membershipNo.trim().toUpperCase();
  const cleanDob = normalizeDateInput(birthday);

  if (!cleanReg || !cleanDob) {
    return {
      error: "Please enter both your Membership Number and Date of Birth.",
    };
  }

  const matched = getPlayers().find(
    (p) => p.reg_no.trim().toUpperCase() === cleanReg
  );

  if (!matched) {
    return {
      error:
        "Membership Number not found. Please check your Membership No (e.g. JKS0001).",
    };
  }

  const storedDob = normalizeDateInput(matched.dob || "");
  if (!storedDob || storedDob !== cleanDob) {
    return {
      error:
        "Date of Birth does not match our records. Please check and try again.",
    };
  }

  // Isolate Student session from Staff/Admin session
  setDemoAdminUser(null);
  setLoggedInInstructor(null);
  setLoggedInStudent(matched);
  return { player: matched };
}

// --- Membership Number Normalizer (Migrates legacy SWK-YYYY-NNN -> JKS0001) ---
export function normalizeMembershipNo(code: string): string {
  const trimmed = (code || "").trim().toUpperCase();
  const legacyMatch = trimmed.match(/^SWK-\d{4}-(\d+)$/);
  if (legacyMatch) {
    return `JKS${String(parseInt(legacyMatch[1], 10)).padStart(4, "0")}`;
  }
  return trimmed;
}

// --- Members (Master Registry) & Players CRUD ---
export function getPlayers(): Member[] {
  return readStorage<Member[]>(STORAGE_KEYS.PLAYERS, INITIAL_PLAYERS, []).map(
    (p) => ({
      ...p,
      reg_no: normalizeMembershipNo(p.reg_no),
      current_belt: normalizeBeltRank(p.current_belt),
      is_association_member: p.is_association_member !== false,
      is_player: p.is_player !== false,
    })
  );
}

export const getMembers = getPlayers;

function syncLinkedInstructorFromMember(member: Member): void {
  const instructors = getInstructors();
  let changed = false;
  const updatedInstructors = instructors.map((ins) => {
    const isMatch =
      (ins.player_id && ins.player_id === member.id) ||
      (ins.member_reg_no &&
        ins.member_reg_no.toUpperCase() === member.reg_no.toUpperCase());
    if (!isMatch) return ins;
    changed = true;
    return {
      ...ins,
      player_id: member.id,
      member_reg_no: member.reg_no,
      phone: member.phone || ins.phone,
      rank: isEligibleForInstructor(member.current_belt)
        ? member.current_belt
        : ins.rank,
    };
  });
  if (changed) {
    writeStorage(STORAGE_KEYS.INSTRUCTORS, updatedInstructors);
  }
}

export function getMembershipStartNumber(): number {
  const saved = readStorage<number>(STORAGE_KEYS.MEMBERSHIP_START_NUM, 1, 1);
  return Number.isFinite(saved) && saved >= 1 ? Math.floor(saved) : 1;
}

export function setMembershipStartNumber(startNum: number): number {
  const safeNum = Number.isFinite(startNum) && startNum >= 1 ? Math.floor(startNum) : 1;
  writeStorage(STORAGE_KEYS.MEMBERSHIP_START_NUM, safeNum);
  return safeNum;
}

export function generateNextRegNo(players: Player[]): string {
  const maxNum = players.reduce((max, p) => {
    if (!isAssociationMember(p)) return max;
    const normalized = normalizeMembershipNo(p.reg_no);
    if (!normalized.startsWith("JKS")) return max;
    const match = normalized.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  const configuredStart = getMembershipStartNumber();
  const nextNumber = Math.max(maxNum + 1, configuredStart);
  return `JKS${String(nextNumber).padStart(4, "0")}`;
}

export function generateNextExternalPlayerCode(players: Player[]): string {
  const maxNum = players.reduce((max, p) => {
    const code = (p.reg_no || "").trim().toUpperCase();
    if (!code.startsWith("EXT-")) return max;
    const match = code.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `EXT-${String(maxNum + 1).padStart(3, "0")}`;
}

export function savePlayer(player: Member): Member[] {
  const list = getPlayers();
  const normalized: Member = {
    ...player,
    is_association_member: player.is_association_member !== false,
    is_player: player.is_player !== false,
  };
  const exists = list.some((p) => p.id === normalized.id);
  const updated = exists
    ? list.map((p) => (p.id === normalized.id ? normalized : p))
    : [normalized, ...list];
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  pushToSupabase("members", "upsert", normalized);
  syncLinkedInstructorFromMember(normalized);

  // Keep active Member Portal session in sync
  const loggedStudent = getLoggedInStudent();
  if (loggedStudent && loggedStudent.id === normalized.id) {
    setLoggedInStudent(normalized);
  }
  return updated;
}

export const saveMember = savePlayer;

export function setMemberPlayerRole(memberId: string, isPlayer: boolean): Member[] {
  const updated = getPlayers().map((m) =>
    m.id === memberId ? { ...m, is_player: isPlayer } : m
  );
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  const changedMember = updated.find((m) => m.id === memberId);
  if (changedMember) pushToSupabase("members", "upsert", changedMember);
  const loggedStudent = getLoggedInStudent();
  if (loggedStudent && loggedStudent.id === memberId) {
    const refreshed = updated.find((m) => m.id === memberId);
    if (refreshed) setLoggedInStudent(refreshed);
  }
  return updated;
}

export function addPlayerAchievement(
  playerId: string,
  achievement: PlayerAchievement
): Player[] {
  const updated = getPlayers().map((p) => {
    if (p.id !== playerId) return p;
    const existing = p.achievements ?? [];
    const nextList = [achievement, ...existing].sort((a, b) =>
      (b.date || "").localeCompare(a.date || "")
    );
    return { ...p, achievements: nextList };
  });
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  const achAddedMember = updated.find((p) => p.id === playerId);
  if (achAddedMember) pushToSupabase("members", "upsert", achAddedMember);

  // Keep active student portal session in sync
  const loggedStudent = getLoggedInStudent();
  if (loggedStudent && loggedStudent.id === playerId) {
    const refreshed = updated.find((p) => p.id === playerId);
    if (refreshed) setLoggedInStudent(refreshed);
  }
  return updated;
}

export function deletePlayerAchievement(
  playerId: string,
  achievementId: string
): Player[] {
  const updated = getPlayers().map((p) => {
    if (p.id !== playerId) return p;
    return {
      ...p,
      achievements: (p.achievements ?? []).filter((a) => a.id !== achievementId),
    };
  });
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  const achRemovedMember = updated.find((p) => p.id === playerId);
  if (achRemovedMember) pushToSupabase("members", "upsert", achRemovedMember);

  const loggedStudent = getLoggedInStudent();
  if (loggedStudent && loggedStudent.id === playerId) {
    const refreshed = updated.find((p) => p.id === playerId);
    if (refreshed) setLoggedInStudent(refreshed);
  }
  return updated;
}

export function savePlayersBatch(playersToSave: Player[]): Player[] {
  if (playersToSave.length === 0) return getPlayers();
  const list = getPlayers();
  const byId = new Map<string, Player>(playersToSave.map((p) => [p.id, p]));
  const existingIds = new Set(list.map((p) => p.id));

  const updatedExisting = list.map((p) => byId.get(p.id) ?? p);
  const brandNew = playersToSave.filter((p) => !existingIds.has(p.id));
  const updated = [...brandNew, ...updatedExisting];

  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  pushToSupabase("members", "upsert_many", playersToSave);
  return updated;
}

export async function savePlayersBatchWithSync(
  playersToSave: Player[]
): Promise<{ players: Player[]; synced: boolean; error?: string }> {
  if (playersToSave.length === 0) {
    return { players: getPlayers(), synced: true };
  }
  const list = getPlayers();
  const byId = new Map<string, Player>(playersToSave.map((p) => [p.id, p]));
  const existingIds = new Set(list.map((p) => p.id));

  const updatedExisting = list.map((p) => byId.get(p.id) ?? p);
  const brandNew = playersToSave.filter((p) => !existingIds.has(p.id));
  const updated = [...brandNew, ...updatedExisting];
  writeStorage(STORAGE_KEYS.PLAYERS, updated);

  if (typeof window === "undefined") {
    return { players: updated, synced: false };
  }
  try {
    const res = await fetch("/api/db/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        table: "members",
        action: "upsert_many",
        payload: playersToSave,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (res.ok && body.ok) {
      lastSyncStatus = "live";
      return { players: updated, synced: true };
    }
    return {
      players: updated,
      synced: false,
      error: body.error || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      players: updated,
      synced: false,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

export function deletePlayer(id: string): Member[] {
  const updated = getPlayers().filter((p) => p.id !== id);
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  pushToSupabase("members", "delete", { id });
  return updated;
}

export const deleteMember = deletePlayer;

export function updatePlayerBelt(playerId: string, newBelt: BeltRank): Member[] {
  let updatedMember: Member | undefined;
  const updated = getPlayers().map((p) => {
    if (p.id !== playerId) return p;
    updatedMember = { ...p, current_belt: newBelt };
    return updatedMember;
  });
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  if (updatedMember) {
    pushToSupabase("members", "upsert", updatedMember);
    syncLinkedInstructorFromMember(updatedMember);
  }
  return updated;
}

export function togglePlayerAnnualFee(
  playerId: string,
  year: string,
  receiptNo?: string
): Player[] {
  const todayIso = new Date().toISOString().split("T")[0];
  const updated = getPlayers().map((p) => {
    if (p.id !== playerId) return p;
    const existing = p.membership_renewals?.[year];
    const nextPaid = !existing?.paid;
    return {
      ...p,
      membership_renewals: {
        ...(p.membership_renewals ?? {}),
        [year]: nextPaid
          ? {
              paid: true,
              paid_date: todayIso,
              receipt_no:
                receiptNo?.trim() ||
                existing?.receipt_no ||
                `MEM-${year}-${p.reg_no}`,
            }
          : { paid: false },
      },
    };
  });
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  const feeUpdatedMember = updated.find((p) => p.id === playerId);
  if (feeUpdatedMember) pushToSupabase("members", "upsert", feeUpdatedMember);
  return updated;
}

// --- Grading Events CRUD ---
export function getGradingEvents(): GradingEvent[] {
  return readStorage<GradingEvent[]>(
    STORAGE_KEYS.GRADINGS,
    INITIAL_GRADINGS,
    []
  );
}

export function saveGradingEvent(event: GradingEvent): GradingEvent[] {
  const list = getGradingEvents();
  const exists = list.some((g) => g.id === event.id);
  const updated = exists
    ? list.map((g) => (g.id === event.id ? event : g))
    : [event, ...list];
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  pushToSupabase("grading_events", "upsert", event);
  return updated;
}

export function deleteGradingEvent(id: string): GradingEvent[] {
  const updated = getGradingEvents().filter((g) => g.id !== id);
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  const remainingResults = getGradingResults().filter((r) => r.grading_event_id !== id);
  writeStorage(STORAGE_KEYS.RESULTS, remainingResults);
  pushToSupabase("grading_events", "delete", { id });
  return updated;
}

export function togglePublishGrading(id: string): GradingEvent[] {
  const updated = getGradingEvents().map((g) =>
    g.id === id ? { ...g, is_published: !g.is_published } : g
  );
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  const toggled = updated.find((g) => g.id === id);
  if (toggled) pushToSupabase("grading_events", "upsert", toggled);
  return updated;
}

// --- Grading Results CRUD ---
export function getGradingResults(): GradingResult[] {
  return readStorage<GradingResult[]>(
    STORAGE_KEYS.RESULTS,
    INITIAL_RESULTS,
    []
  ).map((r) => ({
    ...r,
    reg_no: normalizeMembershipNo(r.reg_no),
    result: normalizeGradingResultStatus(r.result),
    previous_belt: normalizeBeltRank(r.previous_belt),
    applied_belt: normalizeBeltRank(r.applied_belt),
    awarded_belt: normalizeBeltRank(r.awarded_belt),
  }));
}

function upsertDanCertificateList(
  existing: BlackBeltCertificate[] | undefined,
  nextCert: BlackBeltCertificate
): BlackBeltCertificate[] {
  const list = [...(existing ?? [])];
  const normCertNo = nextCert.certificate_no.trim().toUpperCase();
  if (!normCertNo) return list;

  const existingIdx = list.findIndex(
    (c) =>
      c.certificate_no.trim().toUpperCase() === normCertNo ||
      (nextCert.grading_event_id &&
        c.grading_event_id === nextCert.grading_event_id &&
        c.dan_rank === nextCert.dan_rank)
  );

  const cleaned: BlackBeltCertificate = {
    ...nextCert,
    certificate_no: nextCert.certificate_no.trim(),
  };

  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...cleaned };
  } else {
    list.unshift(cleaned);
  }
  return list;
}

export function saveGradingResult(
  result: GradingResult,
  autoPromotePlayer = true
): GradingResult[] {
  const list = getGradingResults();
  const exists = list.some((r) => r.id === result.id);
  const updated = exists
    ? list.map((r) => (r.id === result.id ? result : r))
    : [result, ...list];
  writeStorage(STORAGE_KEYS.RESULTS, updated);
  pushToSupabase("grading_results", "upsert", result);

  const isPassing =
    result.result === "pass" || result.result === "provisional_pass";
  const shouldRecordBlackBeltCert =
    isPassing &&
    isBlackBelt(result.awarded_belt) &&
    Boolean(result.certificate_no?.trim());

  if (isPassing && (autoPromotePlayer || shouldRecordBlackBeltCert)) {
    const event = getGradingEvents().find(
      (e) => e.id === result.grading_event_id
    );
    const examiners = event ? getEventExaminers(event).join(", ") : "";
    const players = getPlayers();
    let changedMember: Member | undefined;

    const updatedPlayers = players.map((p) => {
      if (p.id !== result.player_id) return p;
      const next: Member = {
        ...p,
        current_belt: autoPromotePlayer ? result.awarded_belt : p.current_belt,
        dan_certificates: shouldRecordBlackBeltCert
          ? upsertDanCertificateList(p.dan_certificates, {
              certificate_no: result.certificate_no.trim(),
              dan_rank: result.awarded_belt,
              issued_date:
                event?.grading_date || new Date().toISOString().split("T")[0],
              examiner: examiners || undefined,
              grading_event_id: result.grading_event_id,
              grading_event_title: event?.title,
              remarks: result.remarks,
            })
          : p.dan_certificates,
      };
      changedMember = next;
      return next;
    });

    if (changedMember) {
      writeStorage(STORAGE_KEYS.PLAYERS, updatedPlayers);
      pushToSupabase("members", "upsert", changedMember);
    }
  }
  return updated;
}

export function saveGradingResultsBatch(
  resultsToSave: GradingResult[],
  autoPromotePlayers = true
): GradingResult[] {
  if (resultsToSave.length === 0) return getGradingResults();
  const list = getGradingResults();
  const byId = new Map<string, GradingResult>(resultsToSave.map((r) => [r.id, r]));
  const existingIds = new Set(list.map((r) => r.id));

  const updatedExisting = list.map((r) => byId.get(r.id) ?? r);
  const brandNew = resultsToSave.filter((r) => !existingIds.has(r.id));
  const updated = [...brandNew, ...updatedExisting];
  writeStorage(STORAGE_KEYS.RESULTS, updated);
  pushToSupabase("grading_results", "upsert_many", resultsToSave);

  const eventMap = new Map(getGradingEvents().map((e) => [e.id, e]));
  const beltPromotions = new Map<string, BeltRank>();
  const certAdditions = new Map<string, BlackBeltCertificate[]>();

  for (const r of resultsToSave) {
    if (r.result === "pass" || r.result === "provisional_pass") {
      if (autoPromotePlayers) {
        beltPromotions.set(r.player_id, r.awarded_belt);
      }
      if (isBlackBelt(r.awarded_belt) && r.certificate_no?.trim()) {
        const ev = eventMap.get(r.grading_event_id);
        const existingCerts = certAdditions.get(r.player_id) ?? [];
        existingCerts.push({
          certificate_no: r.certificate_no.trim(),
          dan_rank: r.awarded_belt,
          issued_date:
            ev?.grading_date || new Date().toISOString().split("T")[0],
          examiner: ev ? getEventExaminers(ev).join(", ") : undefined,
          grading_event_id: r.grading_event_id,
          grading_event_title: ev?.title,
          remarks: r.remarks,
        });
        certAdditions.set(r.player_id, existingCerts);
      }
    }
  }

  const touchedPlayerIds = new Set<string>([
    ...beltPromotions.keys(),
    ...certAdditions.keys(),
  ]);

  if (touchedPlayerIds.size > 0) {
    const updatedPlayers = getPlayers().map((p) => {
      if (!touchedPlayerIds.has(p.id)) return p;
      let nextCerts = p.dan_certificates;
      const toAdd = certAdditions.get(p.id);
      if (toAdd) {
        for (const c of toAdd) {
          nextCerts = upsertDanCertificateList(nextCerts, c);
        }
      }
      return {
        ...p,
        current_belt: beltPromotions.get(p.id) ?? p.current_belt,
        dan_certificates: nextCerts,
      };
    });
    writeStorage(STORAGE_KEYS.PLAYERS, updatedPlayers);
    const modifiedList = updatedPlayers.filter((p) =>
      touchedPlayerIds.has(p.id)
    );
    pushToSupabase("members", "upsert_many", modifiedList);
  }

  return updated;
}

export function saveMemberDanCertificate(
  memberId: string,
  cert: BlackBeltCertificate,
  options?: { previousCertNo?: string; promoteBelt?: boolean }
): Member[] {
  const cleanCert: BlackBeltCertificate = {
    ...cert,
    certificate_no: cert.certificate_no.trim(),
    issued_date: cert.issued_date.trim(),
    examiner: cert.examiner?.trim() || undefined,
    grading_event_title: cert.grading_event_title?.trim() || undefined,
    remarks: cert.remarks?.trim() || undefined,
  };
  if (!cleanCert.certificate_no) return getPlayers();

  const prevNorm = options?.previousCertNo?.trim().toUpperCase();
  const nextNorm = cleanCert.certificate_no.toUpperCase();

  let changedMember: Member | undefined;
  const updated = getPlayers().map((m) => {
    if (m.id !== memberId) return m;
    const list = [...(m.dan_certificates ?? [])];
    const matchIdx = list.findIndex((c) => {
      const n = c.certificate_no.trim().toUpperCase();
      return (prevNorm && n === prevNorm) || n === nextNorm;
    });
    if (matchIdx >= 0) {
      list[matchIdx] = { ...list[matchIdx], ...cleanCert };
    } else {
      list.unshift(cleanCert);
    }
    const nextMember: Member = {
      ...m,
      current_belt: options?.promoteBelt ? cleanCert.dan_rank : m.current_belt,
      dan_certificates: list,
    };
    changedMember = nextMember;
    return nextMember;
  });

  if (changedMember) {
    writeStorage(STORAGE_KEYS.PLAYERS, updated);
    pushToSupabase("members", "upsert", changedMember);
    const loggedStudent = getLoggedInStudent();
    if (loggedStudent && loggedStudent.id === changedMember.id) {
      setLoggedInStudent(changedMember);
    }
  }
  return updated;
}

export function deleteMemberDanCertificate(
  memberId: string,
  certNo: string
): Member[] {
  const target = certNo.trim().toUpperCase();
  if (!target) return getPlayers();

  let changedMember: Member | undefined;
  const updated = getPlayers().map((m) => {
    if (m.id !== memberId) return m;
    const nextList = (m.dan_certificates ?? []).filter(
      (c) => c.certificate_no.trim().toUpperCase() !== target
    );
    const nextMember: Member = {
      ...m,
      dan_certificates: nextList.length > 0 ? nextList : undefined,
    };
    changedMember = nextMember;
    return nextMember;
  });

  if (changedMember) {
    writeStorage(STORAGE_KEYS.PLAYERS, updated);
    pushToSupabase("members", "upsert", changedMember);
    const loggedStudent = getLoggedInStudent();
    if (loggedStudent && loggedStudent.id === changedMember.id) {
      setLoggedInStudent(changedMember);
    }
  }
  return updated;
}

export function getBlackBeltCount(): number {
  const members = getMembers();
  const instructors = getInstructors();

  // If local members are loaded (e.g. after admin sync), compute live deduplicated count directly
  if (members.length > 0) {
    const countedIds = new Set<string>();
    const countedRegs = new Set<string>();
    const countedNames = new Set<string>();
    let count = 0;

    for (const m of members) {
      const hasCert = (m.dan_certificates?.length ?? 0) > 0;
      if (isBlackBelt(m.current_belt) || hasCert) {
        count += 1;
        countedIds.add(m.id);
        countedRegs.add(m.reg_no.trim().toUpperCase());
        countedNames.add(m.full_name.trim().toLowerCase());
      }
    }

    for (const ins of instructors) {
      if (ins.status === "inactive" || !isBlackBelt(ins.rank)) continue;
      const byId = Boolean(ins.player_id && countedIds.has(ins.player_id));
      const byReg = Boolean(
        ins.member_reg_no &&
          countedRegs.has(ins.member_reg_no.trim().toUpperCase())
      );
      const cleanName = ins.name
        .replace(/^(shihan|sensei)\s+/i, "")
        .trim()
        .toLowerCase();
      const byName =
        Boolean(cleanName) &&
        Array.from(countedNames).some(
          (n) => n === cleanName || n.includes(cleanName) || cleanName.includes(n)
        );
      if (!byId && !byReg && !byName) {
        count += 1;
      }
    }

    return count;
  }

  // On public pages (where full members list isn't loaded into browser storage), use the server-computed aggregate count
  const cachedPublicCount = readStorage<number | null>(
    STORAGE_KEYS.PUBLIC_BLACK_BELT_COUNT,
    null,
    null
  );
  if (typeof cachedPublicCount === "number" && cachedPublicCount >= 0) {
    return cachedPublicCount;
  }

  // Fallback to active black belt instructors count before bootstrap completes
  return instructors.filter(
    (ins) => ins.status !== "inactive" && isBlackBelt(ins.rank)
  ).length;
}

export function lookupBlackBeltCertificateLocal(
  rawCertNo: string
): VerifiedBlackBeltCertificate | null {
  const target = rawCertNo.trim().toUpperCase();
  if (!target) return null;

  const members = getMembers();
  const events = getGradingEvents();
  const eventMap = new Map(events.map((e) => [e.id, e]));

  // 1. Search Member Black Belt (Dan) Certificate Registry
  for (const m of members) {
    const match = (m.dan_certificates ?? []).find(
      (c) => c.certificate_no.trim().toUpperCase() === target
    );
    if (match) {
      const ev = match.grading_event_id
        ? eventMap.get(match.grading_event_id)
        : undefined;
      return {
        certificate_no: match.certificate_no,
        holder_name: m.full_name,
        calling_name: m.calling_name,
        reg_no: m.reg_no,
        profile_photo_url: m.profile_photo_url,
        dan_rank: match.dan_rank,
        issued_date: match.issued_date || ev?.grading_date || "",
        dojo_name: m.dojo_name,
        examiner:
          match.examiner ||
          (ev ? getEventExaminers(ev).join(", ") : "") ||
          "Shihan Samuel Chaminda Herath (Chief Instructor)",
        grading_event_title: match.grading_event_title || ev?.title,
        nationality: m.nationality,
        status: m.status,
        issuing_authority:
          "Japan Karate Do Shotokan Ryu Seishinwakai (Sri Lanka)",
        source: "member_registry",
      };
    }
  }

  // 2. Fallback: Search Passed Black Belt Grading Results directly
  const results = getGradingResults();
  const matchedResult = results.find(
    (r) =>
      r.certificate_no?.trim().toUpperCase() === target &&
      isBlackBelt(r.awarded_belt) &&
      (r.result === "pass" || r.result === "provisional_pass")
  );

  if (matchedResult) {
    const member =
      members.find((m) => m.id === matchedResult.player_id) ??
      members.find(
        (m) =>
          m.reg_no.trim().toUpperCase() ===
          matchedResult.reg_no.trim().toUpperCase()
      );
    const ev = eventMap.get(matchedResult.grading_event_id);
    return {
      certificate_no: matchedResult.certificate_no.trim(),
      holder_name: member?.full_name || matchedResult.player_name,
      calling_name: member?.calling_name,
      reg_no: member?.reg_no || matchedResult.reg_no,
      profile_photo_url: member?.profile_photo_url,
      dan_rank: matchedResult.awarded_belt,
      issued_date: ev?.grading_date || "",
      dojo_name: member?.dojo_name || matchedResult.dojo_name,
      examiner:
        (ev ? getEventExaminers(ev).join(", ") : "") ||
        "Shihan Samuel Chaminda Herath (Chief Instructor)",
      grading_event_title: ev?.title,
      nationality: member?.nationality,
      status: member?.status || "active",
      issuing_authority:
        "Japan Karate Do Shotokan Ryu Seishinwakai (Sri Lanka)",
      source: "grading_record",
    };
  }

  return null;
}

export function deleteGradingResult(id: string): GradingResult[] {
  const updated = getGradingResults().filter((r) => r.id !== id);
  writeStorage(STORAGE_KEYS.RESULTS, updated);
  pushToSupabase("grading_results", "delete", { id });
  return updated;
}

// --- Dojos CRUD ---
export function getDojos(): DojoBranch[] {
  return readStorage<DojoBranch[]>(STORAGE_KEYS.DOJOS, INITIAL_DOJOS, []).map(
    (d) => ({
      ...d,
      branch_type: d.branch_type ?? "private_dojo",
    })
  );
}

// Public Training Centers ONLY include active Private Dojos (Schools are excluded)
export function getPublicTrainingCenters(): DojoBranch[] {
  return getDojos().filter(
    (d) =>
      d.status === "active" &&
      (d.branch_type ?? "private_dojo") === "private_dojo"
  );
}

export function saveDojo(dojo: DojoBranch): DojoBranch[] {
  const list = getDojos();
  const exists = list.some((d) => d.id === dojo.id);
  const updated = exists
    ? list.map((d) => (d.id === dojo.id ? dojo : d))
    : [...list, dojo];
  writeStorage(STORAGE_KEYS.DOJOS, updated);
  pushToSupabase("dojos", "upsert", dojo);
  return updated;
}

export function deleteDojo(id: number): DojoBranch[] {
  const updated = getDojos().filter((d) => d.id !== id);
  writeStorage(STORAGE_KEYS.DOJOS, updated);
  pushToSupabase("dojos", "delete", { id });
  return updated;
}

export function deleteHardcodedDojos(): DojoBranch[] {
  const toDelete = getDojos()
    .filter((d) => isHardcodedDojo(d.id))
    .map((d) => d.id);
  const updated = getDojos().filter((d) => !isHardcodedDojo(d.id));
  writeStorage(STORAGE_KEYS.DOJOS, updated);
  if (toDelete.length > 0) {
    pushToSupabase("dojos", "delete_many", { ids: toDelete });
  }
  return updated;
}

// --- Instructors & Store Products ---
export function getInstructors(): InstructorAccount[] {
  return readStorage<InstructorAccount[]>(
    STORAGE_KEYS.INSTRUCTORS,
    INITIAL_INSTRUCTORS,
    [INITIAL_INSTRUCTORS[0]]
  );
}

export function generateNextInstructorCode(list: InstructorAccount[]): string {
  const maxNum = list.reduce((max, ins) => {
    const match = ins.instructor_code.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `SWK-INS-${String(maxNum + 1).padStart(3, "0")}`;
}

export function saveInstructor(instructor: InstructorAccount): InstructorAccount[] {
  const list = getInstructors();
  const exists = list.some((i) => i.id === instructor.id);
  const updated = exists
    ? list.map((i) => (i.id === instructor.id ? instructor : i))
    : [instructor, ...list];
  writeStorage(STORAGE_KEYS.INSTRUCTORS, updated);
  pushToSupabase("instructors", "upsert", instructor);
  return updated;
}

export function deleteInstructor(id: string): InstructorAccount[] {
  const updated = getInstructors().filter((i) => i.id !== id);
  writeStorage(STORAGE_KEYS.INSTRUCTORS, updated);
  pushToSupabase("instructors", "delete", { id });
  return updated;
}

export function deleteHardcodedInstructors(keepId?: string): InstructorAccount[] {
  const toDelete = getInstructors()
    .filter((i) => isHardcodedInstructor(i.id) && (!keepId || i.id !== keepId))
    .map((i) => i.id);
  const updated = getInstructors().filter(
    (i) => !isHardcodedInstructor(i.id) || (keepId && i.id === keepId)
  );
  writeStorage(STORAGE_KEYS.INSTRUCTORS, updated);
  if (toDelete.length > 0) {
    pushToSupabase("instructors", "delete_many", { ids: toDelete });
  }
  return updated;
}

export function getLoggedInInstructor(): InstructorAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.INSTRUCTOR_AUTH);
    if (!raw) return null;
    const savedId = JSON.parse(raw) as string;
    return (
      getInstructors().find(
        (ins) => ins.id === savedId && ins.status === "active"
      ) ?? null
    );
  } catch {
    return null;
  }
}

export function setLoggedInInstructor(instructor: InstructorAccount | null): void {
  if (typeof window === "undefined") return;
  if (!instructor) {
    window.localStorage.removeItem(STORAGE_KEYS.INSTRUCTOR_AUTH);
  } else {
    window.localStorage.setItem(
      STORAGE_KEYS.INSTRUCTOR_AUTH,
      JSON.stringify(instructor.id)
    );
  }
}

export function authenticateInstructor(
  identifier: string,
  password: string
): { instructor?: InstructorAccount; error?: string } {
  const cleanId = identifier.trim().toLowerCase();
  const instructors = getInstructors();
  const matched = instructors.find(
    (ins) =>
      ins.instructor_code.toLowerCase() === cleanId ||
      ins.email.toLowerCase() === cleanId
  );

  if (!matched) {
    return { error: "Instructor account not found. Check your Instructor ID or Email." };
  }
  if (matched.status !== "active") {
    return { error: "This instructor account is currently inactive." };
  }
  if (matched.password !== password) {
    return { error: "Incorrect password. Please try again." };
  }
  setLoggedInInstructor(matched);
  return { instructor: matched };
}

export function getStoreProducts(): StoreProduct[] {
  return readStorage<StoreProduct[]>(
    STORAGE_KEYS.PRODUCTS,
    INITIAL_PRODUCTS,
    []
  );
}

export function saveStoreProduct(product: StoreProduct): StoreProduct[] {
  const list = getStoreProducts();
  const exists = list.some((p) => p.id === product.id);
  const updated = exists
    ? list.map((p) => (p.id === product.id ? product : p))
    : [...list, product];
  writeStorage(STORAGE_KEYS.PRODUCTS, updated);
  pushToSupabase("products", "upsert", product);
  return updated;
}

export function deleteStoreProduct(id: number): StoreProduct[] {
  const updated = getStoreProducts().filter((p) => p.id !== id);
  writeStorage(STORAGE_KEYS.PRODUCTS, updated);
  pushToSupabase("products", "delete", { id });
  return updated;
}

// --- Store Orders ---
export function getOrders(): StoreOrder[] {
  return readStorage<StoreOrder[]>(
    STORAGE_KEYS.ORDERS,
    INITIAL_ORDERS,
    []
  ).map((o) =>
      o.player_reg_no
        ? { ...o, player_reg_no: normalizeMembershipNo(o.player_reg_no) }
        : o
  );
}

export function saveOrder(order: StoreOrder): StoreOrder[] {
  const list = getOrders();
  const updated = [order, ...list];
  writeStorage(STORAGE_KEYS.ORDERS, updated);
  pushToSupabase("orders", "upsert", order);
  return updated;
}

export function updateOrderStatus(orderId: string, newStatus: OrderStatus): StoreOrder[] {
  const updated = getOrders().map((o) =>
    o.id === orderId ? { ...o, status: newStatus } : o
  );
  writeStorage(STORAGE_KEYS.ORDERS, updated);
  const changed = updated.find((o) => o.id === orderId);
  if (changed) pushToSupabase("orders", "upsert", changed);
  return updated;
}

// --- Approval Requests CRUD ---
export function getApprovalRequests(): ApprovalRequest[] {
  return readStorage<ApprovalRequest[]>(
    STORAGE_KEYS.APPROVALS,
    INITIAL_APPROVALS,
    []
  );
}

export function approveStudentRequest(requestId: string): {
  requests: ApprovalRequest[];
  createdPlayer?: Player;
} {
  const list = getApprovalRequests();
  const target = list.find((r) => r.id === requestId);
  if (!target || target.status !== "pending") {
    return { requests: list };
  }

  const players = getPlayers();
  const regNo = generateNextRegNo(players);
  const newPlayer: Player = {
    id: `pl-${Date.now()}`,
    reg_no: regNo,
    full_name: target.full_name,
    dob: target.dob,
    gender: target.gender,
    phone: target.phone,
    guardian_name: target.guardian_name,
    dojo_id: target.dojo_id,
    dojo_name: target.dojo_name,
    sensei_name: target.sensei_name,
    current_belt: "10th Kyu - White",
    joined_date: new Date().toISOString().split("T")[0],
    status: "active",
    notes: target.previous_experience
      ? `Approved from online request: ${target.previous_experience}`
      : "Approved from membership request.",
  };

  savePlayer(newPlayer);

  const updated = list.map((r) =>
    r.id === requestId
      ? { ...r, status: "approved" as const, approved_reg_no: regNo }
      : r
  );
  writeStorage(STORAGE_KEYS.APPROVALS, updated);
  const approvedReq = updated.find((r) => r.id === requestId);
  if (approvedReq) pushToSupabase("approval_requests", "upsert", approvedReq);
  return { requests: updated, createdPlayer: newPlayer };
}

export function rejectStudentRequest(requestId: string): ApprovalRequest[] {
  const updated = getApprovalRequests().map((r) =>
    r.id === requestId ? { ...r, status: "rejected" as const } : r
  );
  writeStorage(STORAGE_KEYS.APPROVALS, updated);
  const rejectedReq = updated.find((r) => r.id === requestId);
  if (rejectedReq) pushToSupabase("approval_requests", "upsert", rejectedReq);
  return updated;
}

// --- Website Media & Reviews CRUD ---
export function getSiteMedia(): SiteMediaConfig {
  const saved = readStorage<Partial<SiteMediaConfig>>(
    STORAGE_KEYS.SITE_MEDIA,
    INITIAL_SITE_MEDIA
  );
  return { ...INITIAL_SITE_MEDIA, ...saved };
}

export function saveSiteMedia(config: SiteMediaConfig): SiteMediaConfig {
  writeStorage(STORAGE_KEYS.SITE_MEDIA, config);
  pushToSupabase("site_media", "upsert", config);
  return config;
}

export function updateSiteMediaSlot(
  slot: SiteMediaSlot,
  imageUrl: string
): SiteMediaConfig {
  const updated: SiteMediaConfig = {
    ...getSiteMedia(),
    [slot]: imageUrl.trim() || INITIAL_SITE_MEDIA[slot],
  };
  writeStorage(STORAGE_KEYS.SITE_MEDIA, updated);
  pushToSupabase("site_media", "upsert", updated);
  return updated;
}

export function resetSiteMediaSlot(slot: SiteMediaSlot): SiteMediaConfig {
  return updateSiteMediaSlot(slot, INITIAL_SITE_MEDIA[slot]);
}

export function getReviews(): SiteReview[] {
  return readStorage<SiteReview[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS, []);
}

export function saveReview(review: SiteReview): SiteReview[] {
  const list = getReviews();
  const exists = list.some((r) => r.id === review.id);
  const updated = exists
    ? list.map((r) => (r.id === review.id ? review : r))
    : [review, ...list];
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  pushToSupabase("site_reviews", "upsert", review);
  return updated;
}

export function deleteReview(id: string): SiteReview[] {
  const updated = getReviews().filter((r) => r.id !== id);
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  pushToSupabase("site_reviews", "delete", { id });
  return updated;
}

export function toggleReviewVisibility(id: string): SiteReview[] {
  const updated = getReviews().map((r) =>
    r.id === id ? { ...r, is_visible: !r.is_visible } : r
  );
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  const toggled = updated.find((r) => r.id === id);
  if (toggled) pushToSupabase("site_reviews", "upsert", toggled);
  return updated;
}

// --- Year Calendar CRUD ---
export function getCalendarEvents(): CalendarEvent[] {
  return readStorage<CalendarEvent[]>(
    STORAGE_KEYS.CALENDAR,
    INITIAL_CALENDAR_EVENTS,
    []
  ).sort((a, b) => a.date.localeCompare(b.date));
}

export function saveCalendarEvent(event: CalendarEvent): CalendarEvent[] {
  const list = getCalendarEvents();
  const exists = list.some((e) => e.id === event.id);
  const updated = (
    exists ? list.map((e) => (e.id === event.id ? event : e)) : [...list, event]
  ).sort((a, b) => a.date.localeCompare(b.date));
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
  pushToSupabase("calendar_events", "upsert", event);
  return updated;
}

export function saveCalendarEventsBatch(
  eventsToSave: CalendarEvent[],
  replaceYear?: number
): CalendarEvent[] {
  let base = getCalendarEvents();
  if (replaceYear) {
    base = base.filter((e) => !e.date.startsWith(`${replaceYear}-`));
  }

  const byId = new Map(eventsToSave.map((e) => [e.id, e]));
  const existingIds = new Set(base.map((e) => e.id));
  const merged = [
    ...base.map((e) => byId.get(e.id) ?? e),
    ...eventsToSave.filter((e) => !existingIds.has(e.id)),
  ].sort((a, b) => a.date.localeCompare(b.date));

  writeStorage(STORAGE_KEYS.CALENDAR, merged);
  pushToSupabase("calendar_events", "upsert_many", eventsToSave);
  return merged;
}

export function deleteCalendarEvent(id: string): CalendarEvent[] {
  const updated = getCalendarEvents().filter((e) => e.id !== id);
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
  pushToSupabase("calendar_events", "delete", { id });
  return updated;
}

export function toggleCalendarEventPublic(id: string): CalendarEvent[] {
  const updated = getCalendarEvents().map((e) =>
    e.id === id ? { ...e, is_public: !e.is_public } : e
  );
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
  const toggled = updated.find((e) => e.id === id);
  if (toggled) pushToSupabase("calendar_events", "upsert", toggled);
  return updated;
}

// --- School Achievements CRUD (Soft Delete Only — Never Physically Erased) ---
export const INITIAL_SCHOOL_ACHIEVEMENTS: SchoolAchievement[] = [];

export function getSchoolAchievements(
  includeDeleted = false
): SchoolAchievement[] {
  const all = readStorage<SchoolAchievement[]>(
    STORAGE_KEYS.SCHOOL_ACHIEVEMENTS,
    INITIAL_SCHOOL_ACHIEVEMENTS,
    []
  ).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  return includeDeleted ? all : all.filter((item) => !item.is_deleted);
}

export function saveSchoolAchievement(
  item: SchoolAchievement
): SchoolAchievement[] {
  const all = getSchoolAchievements(true);
  const exists = all.some((a) => a.id === item.id);
  const normalized = { ...item, is_deleted: false };
  const updated = (
    exists
      ? all.map((a) => (a.id === item.id ? normalized : a))
      : [normalized, ...all]
  ).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  writeStorage(STORAGE_KEYS.SCHOOL_ACHIEVEMENTS, updated);
  pushToSupabase("school_achievements", "upsert", normalized);
  return updated;
}

/**
 * Soft-delete ONLY: Marks record as deleted so it disappears from dashboard views
 * while remaining permanently preserved in storage / database for audit history.
 */
export function softDeleteSchoolAchievement(
  id: string,
  deletedBy: string
): SchoolAchievement[] {
  const now = new Date().toISOString();
  const all = getSchoolAchievements(true);
  const updated = all.map((a) =>
    a.id === id
      ? {
          ...a,
          is_deleted: true,
          deleted_at: now,
          deleted_by: deletedBy,
        }
      : a
  );
  writeStorage(STORAGE_KEYS.SCHOOL_ACHIEVEMENTS, updated);
  pushToSupabase("school_achievements", "soft_delete", {
    id,
    deleted_by: deletedBy,
    deleted_at: now,
  });
  return updated;
}

export function restoreSchoolAchievement(
  id: string,
  restoredBy: string
): SchoolAchievement[] {
  const now = new Date().toISOString();
  const all = getSchoolAchievements(true);
  const updated = all.map((a) =>
    a.id === id
      ? {
          ...a,
          is_deleted: false,
          deleted_at: undefined,
          deleted_by: undefined,
          updated_at: now,
          updated_by: restoredBy,
        }
      : a
  );
  writeStorage(STORAGE_KEYS.SCHOOL_ACHIEVEMENTS, updated);
  const restored = updated.find((a) => a.id === id);
  if (restored) pushToSupabase("school_achievements", "upsert", restored);
  return updated;
}

// --- Reset All Demo Data ---
export function resetAllDemoData(): void {
  writeStorage(STORAGE_KEYS.DOJOS, INITIAL_DOJOS);
  writeStorage(STORAGE_KEYS.PLAYERS, INITIAL_PLAYERS);
  writeStorage(STORAGE_KEYS.APPROVALS, INITIAL_APPROVALS);
  writeStorage(STORAGE_KEYS.INSTRUCTORS, INITIAL_INSTRUCTORS);
  writeStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
  writeStorage(STORAGE_KEYS.GRADINGS, INITIAL_GRADINGS);
  writeStorage(STORAGE_KEYS.RESULTS, INITIAL_RESULTS);
  writeStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
  writeStorage(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
  writeStorage(STORAGE_KEYS.SITE_MEDIA, INITIAL_SITE_MEDIA);
  writeStorage(STORAGE_KEYS.CALENDAR, INITIAL_CALENDAR_EVENTS);
  writeStorage(STORAGE_KEYS.SCHOOL_ACHIEVEMENTS, INITIAL_SCHOOL_ACHIEVEMENTS);
}
