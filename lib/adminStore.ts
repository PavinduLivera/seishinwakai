"use client";

import {
  ApprovalRequest,
  BeltRank,
  CalendarEvent,
  DojoBranch,
  GradingEvent,
  GradingResult,
  InstructorAccount,
  Player,
  SiteMediaConfig,
  SiteMediaSlot,
  SiteReview,
  StoreOrder,
  StoreProduct,
  OrderStatus,
  normalizeBeltRank,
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
  AUTH: "swk_admin_demo_auth_v1",
  INSTRUCTOR_AUTH: "swk_instructor_demo_auth_v1",
  STUDENT_AUTH: "swk_student_demo_auth_v1",
} as const;

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: "cal-2026-dec-grading",
    title: "December Kyu & Dan Grading Examination",
    date: "2026-12-20",
    category: "grading",
    venue: "YMCA Auditorium, Moratuwa",
    dojo_name: "All Dojos",
    description: "Annual year-end Kyu & Dan belt grading conducted by Chief Examiner Shihan S C Herath.",
    is_public: true,
  },
  {
    id: "cal-2027-jan-opening",
    title: "2027 New Year First Training & Kagami Biraki",
    date: "2027-01-04",
    category: "camp",
    venue: "Hombo Dojo - Piliyandala",
    dojo_name: "All Dojos",
    description: "Traditional New Year opening training session for all Seishinwakai branches.",
    is_public: true,
  },
  {
    id: "cal-2027-feb-camp",
    title: "WKF Kumite & Kata Refereeing Seminar",
    date: "2027-02-14",
    category: "camp",
    venue: "Hombo Dojo - Piliyandala",
    dojo_name: "All Dojos",
    description: "Special competition preparation seminar for junior and senior squad athletes.",
    is_public: true,
  },
  {
    id: "cal-2027-apr-grading",
    title: "April 1st Term Kyu Grading Examination",
    date: "2027-04-04",
    category: "grading",
    venue: "Hombo Dojo - Piliyandala",
    dojo_name: "All Dojos",
    description: "First term belt grading for eligible White to Brown belt students.",
    is_public: true,
  },
  {
    id: "cal-2027-apr-holiday",
    title: "Sinhala & Tamil New Year Dojo Break",
    date: "2027-04-12",
    end_date: "2027-04-18",
    category: "holiday",
    venue: "All Branches Closed",
    dojo_name: "All Dojos",
    description: "Regular classes resume on Monday, April 19.",
    is_public: true,
  },
  {
    id: "cal-2027-jun-tournament",
    title: "Western Province Karate Championship",
    date: "2027-06-19",
    end_date: "2027-06-20",
    category: "tournament",
    venue: "Sugathadasa Indoor Stadium, Colombo",
    dojo_name: "All Dojos",
    description: "Provincial Kata & Kumite championship for Under-10 through Senior divisions.",
    is_public: true,
  },
  {
    id: "cal-2027-aug-grading",
    title: "August 2nd Term Kyu Grading Examination",
    date: "2027-08-22",
    category: "grading",
    venue: "YMCA Auditorium, Moratuwa",
    dojo_name: "All Dojos",
    description: "Mid-year belt grading examination for all Seishinwakai students.",
    is_public: true,
  },
  {
    id: "cal-2027-oct-tournament",
    title: "Seishinwakai All-Island Open Championship",
    date: "2027-10-16",
    end_date: "2027-10-17",
    category: "tournament",
    venue: "Sugathadasa Indoor Stadium, Colombo",
    dojo_name: "All Dojos",
    description: "Flagship annual national tournament hosted by Japan Karate Seishinwakai.",
    is_public: true,
  },
  {
    id: "cal-2027-dec-grading",
    title: "December Annual Kyu & Black Belt Dan Grading",
    date: "2027-12-19",
    category: "grading",
    venue: "Hombo Dojo - Piliyandala",
    dojo_name: "All Dojos",
    description: "Year-end Kyu and 1st–3rd Dan Black Belt examination.",
    is_public: true,
  },
];

export const INITIAL_SITE_MEDIA: SiteMediaConfig = {
  heroImage: "/Hero-Image.jpg",
  winnersImage: "/winners.jpg",
  resultsBannerImage: "/Hero-Image.jpg",
  achievementsBannerImage:
    "https://images.unsplash.com/photo-1555597673-b21d5c935865",
  aboutChiefImage: "/coaches/shihan-herath.jpg",
  aboutAssistantImage: "/coaches/sensei-thilini.jpg",
};

export const INITIAL_REVIEWS: SiteReview[] = [
  {
    id: "rev-1",
    name: "Kasun Perera",
    role: "Parent of Student",
    text: "My son's discipline and focus improved significantly after joining this Dojo. The Senseis are very professional and caring.",
    rating: 5,
    image: "https://i.pravatar.cc/150?u=kasun",
    is_visible: true,
  },
  {
    id: "rev-2",
    name: "Dilini Silva",
    role: "Adult Student",
    text: "As a woman, the self-defense techniques I learned here gave me immense confidence. Great atmosphere for training!",
    rating: 5,
    image: "https://i.pravatar.cc/150?u=dilini",
    is_visible: true,
  },
  {
    id: "rev-3",
    name: "Rohan Abeyrathne",
    role: "Parent",
    text: "The best karate dojo in Panadura. They balance traditional values with modern sport karate perfectly.",
    rating: 5,
    image: "https://i.pravatar.cc/150?u=rohan",
    is_visible: true,
  },
  {
    id: "rev-4",
    name: "Nadeesha Fernando",
    role: "Parent of Junior Medalist",
    text: "Excellent coaching and structured grading preparation. My daughter loves every training session at Seishinwakai!",
    rating: 5,
    image: "https://i.pravatar.cc/150?u=nadeesha",
    is_visible: true,
  },
];

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: "req-1",
    full_name: "Nethmi Rajapaksa",
    dob: "2014-03-18",
    gender: "Female",
    phone: "0719876543",
    guardian_name: "Saman Rajapaksa",
    dojo_id: 1,
    dojo_name: "Hombo Dojo - Piliyandala",
    sensei_name: "Shihan Samuel Chaminda Herath",
    previous_experience: "Beginner — interested in kids Kata class",
    status: "pending",
    submitted_at: "2026-12-16T09:15:00Z",
  },
  {
    id: "req-2",
    full_name: "Chamindu Jayasinghe",
    dob: "2010-11-05",
    gender: "Male",
    phone: "0775544332",
    guardian_name: "Anura Jayasinghe",
    dojo_id: 2,
    dojo_name: "YMCA Branch - Moratuwa",
    sensei_name: "Sensei Pavindu Livera",
    previous_experience: "School Karate team (1 year)",
    status: "pending",
    submitted_at: "2026-12-16T14:40:00Z",
  },
  {
    id: "req-3",
    full_name: "Hasini Wijesinghe",
    dob: "2012-07-29",
    gender: "Female",
    phone: "0761122334",
    guardian_name: "Pradeep Wijesinghe",
    dojo_id: 3,
    dojo_name: "Dehiwala Dojo",
    sensei_name: "Sensei Tharidu Eranda",
    previous_experience: "Beginner",
    status: "pending",
    submitted_at: "2026-12-17T01:10:00Z",
  },
];

export const INITIAL_DOJOS: DojoBranch[] = [
  {
    id: 1,
    name: "Hombo Dojo - Piliyandala",
    senseiName: "Shihan Samuel Chaminda Herath",
    address: "123 Galle Road, Piliyandala",
    phone: "+94779188042",
    mapLink: "https://maps.app.goo.gl/WWatjJQidTrdjrLx8?g_st=ic",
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
    senseiName: "Sensei Pavindu Livera",
    address: "New Galle Road, Moratuwa",
    phone: "+94766059600",
    mapLink: "https://maps.app.goo.gl/14mRgbp2YYwnqi6F6?g_st=ic",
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
    senseiName: "Sensei Tharidu Eranda",
    address: "Kawdana Road, Dehiwala",
    phone: "+94701074489",
    mapLink: "https://maps.app.goo.gl/wYkRcEfEGpPzzVss8",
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
    email: "shihan@seishinwakai.lk",
    password: "instructor123",
    name: "Shihan Samuel Chaminda Herath",
    rank: "5th Dan Black Belt",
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
    rank: "4th Dan Black Belt",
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
    rank: "2nd Dan Black Belt",
    role: "Junior Instructor",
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
    rank: "2nd Dan Black Belt",
    role: "Junior Instructor",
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
    rank: "2nd Dan Black Belt",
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
    rank: "2nd Dan Black Belt",
    role: "Junior Instructor",
    phone: "0743544108",
    dojo_name: "Hombo Dojo - Piliyandala",
    status: "active",
  },
];

export const INITIAL_PRODUCTS: StoreProduct[] = [
  {
    id: 1,
    name: "Seishinwakai Karate Gi (Heavyweight)",
    price: 8500,
    instructor_price: 7000,
    category: "Uniforms",
    sizes: ["120cm", "130cm", "140cm", "150cm", "160cm", "170cm", "180cm"],
    image: "/store/gi.jpg",
  },
  {
    id: 2,
    name: "WKF Approved Kumite Gloves (Red)",
    price: 4200,
    instructor_price: 3500,
    category: "Protection",
    sizes: ["S", "M", "L", "XL"],
    image: "/store/gloves-red.jpg",
  },
  {
    id: 3,
    name: "WKF Approved Kumite Gloves (Blue)",
    price: 4200,
    instructor_price: 3500,
    category: "Protection",
    sizes: ["S", "M", "L", "XL"],
    image: "/store/gloves-blue.jpg",
  },
  {
    id: 4,
    name: "Shin & Instep Guards",
    price: 6500,
    instructor_price: 5400,
    category: "Protection",
    sizes: ["S", "M", "L"],
    image: "/store/shin-guards.jpg",
  },
  {
    id: 5,
    name: "Official Dojo T-Shirt (Black)",
    price: 2500,
    instructor_price: 2000,
    category: "Apparel",
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/store/tshirt.jpg",
  },
  {
    id: 6,
    name: "Karate Sports Bag",
    price: 5500,
    instructor_price: 4500,
    category: "Accessories",
    sizes: [],
    image: "/store/bag.jpg",
  },
];

export const INITIAL_PLAYERS: Player[] = [
  {
    id: "pl-1",
    reg_no: "SWK-2026-001",
    full_name: "Kavindu Perera",
    dob: "2011-04-12",
    gender: "Male",
    phone: "0771234567",
    guardian_name: "Nimal Perera",
    dojo_id: 1,
    dojo_name: "Hombo Dojo - Piliyandala",
    sensei_name: "Shihan S C Herath",
    current_belt: "6th Kyu - Green",
    joined_date: "2024-02-10",
    status: "active",
    notes: "Strong Kata performance; selected for district squad.",
  },
  {
    id: "pl-2",
    reg_no: "SWK-2026-002",
    full_name: "Senuli Fernando",
    dob: "2013-08-22",
    gender: "Female",
    phone: "0762345678",
    guardian_name: "Chamara Fernando",
    dojo_id: 2,
    dojo_name: "YMCA Branch - Moratuwa",
    sensei_name: "Sensei Pavindu Livera",
    current_belt: "7th Kyu - Orange",
    joined_date: "2024-06-15",
    status: "active",
    notes: "Consistent attendance and sharp Kihon.",
  },
  {
    id: "pl-3",
    reg_no: "SWK-2026-003",
    full_name: "Dineth Silva",
    dob: "2009-01-19",
    gender: "Male",
    phone: "0713456789",
    guardian_name: "Ruwan Silva",
    dojo_id: 1,
    dojo_name: "Hombo Dojo - Piliyandala",
    sensei_name: "Shihan S C Herath",
    current_belt: "3rd Kyu - Brown",
    joined_date: "2022-03-05",
    status: "active",
    notes: "Preparing for 1st Dan Black Belt examination.",
  },
  {
    id: "pl-4",
    reg_no: "SWK-2026-004",
    full_name: "Methmi Jayawardena",
    dob: "2012-11-03",
    gender: "Female",
    phone: "0704567890",
    guardian_name: "Sunil Jayawardena",
    dojo_id: 3,
    dojo_name: "Dehiwala Dojo",
    sensei_name: "Sensei Tharidu Eranda",
    current_belt: "5th Kyu - Blue",
    joined_date: "2023-09-12",
    status: "active",
    notes: "All-Island Junior Kumite Bronze Medalist.",
  },
  {
    id: "pl-5",
    reg_no: "SWK-2026-005",
    full_name: "Tharusha Wickramasinghe",
    dob: "2014-05-27",
    gender: "Male",
    phone: "0778899001",
    guardian_name: "Pradeep Wickramasinghe",
    dojo_id: 2,
    dojo_name: "YMCA Branch - Moratuwa",
    sensei_name: "Sensei Pavindu Livera",
    current_belt: "9th Kyu - Yellow",
    joined_date: "2025-01-20",
    status: "active",
  },
  {
    id: "pl-6",
    reg_no: "SWK-2026-006",
    full_name: "Ishara Bandara",
    dob: "2007-09-14",
    gender: "Male",
    phone: "0776655443",
    dojo_id: 1,
    dojo_name: "Hombo Dojo - Piliyandala",
    sensei_name: "Shihan S C Herath",
    current_belt: "1st Dan - Black",
    joined_date: "2020-07-01",
    status: "active",
    notes: "Senior assistant during junior training sessions.",
  },
];

export const INITIAL_GRADINGS: GradingEvent[] = [
  {
    id: "gr-2026-aug",
    title: "2026 August Kyu Grading Examination",
    grading_date: "2026-08-23",
    venue: "Hombo Dojo, Piliyandala",
    examiner: "Shihan S C Herath (5th Dan)",
    examiners: ["Shihan S C Herath (5th Dan)"],
    is_published: true,
    created_at: "2026-08-01T08:00:00Z",
  },
  {
    id: "gr-2026-dec",
    title: "2026 December Kyu & Dan Grading",
    grading_date: "2026-12-20",
    venue: "YMCA Auditorium, Moratuwa",
    examiner:
      "Shihan S C Herath (5th Dan), Sensei P. Thilini Priyangani Kulathunga (4th Dan)",
    examiners: [
      "Shihan S C Herath (5th Dan)",
      "Sensei P. Thilini Priyangani Kulathunga (4th Dan)",
    ],
    is_published: false,
    created_at: "2026-11-15T09:30:00Z",
  },
];

export const INITIAL_RESULTS: GradingResult[] = [
  {
    id: "res-1",
    grading_event_id: "gr-2026-aug",
    player_id: "pl-1",
    reg_no: "SWK-2026-001",
    player_name: "Kavindu Perera",
    dojo_name: "Hombo Dojo - Piliyandala",
    previous_belt: "7th Kyu - Orange",
    applied_belt: "6th Kyu - Green",
    result: "merit",
    awarded_belt: "6th Kyu - Green",
    certificate_no: "SWK-2026-08-001",
    remarks: "Excellent Heian Sandan & crisp stances.",
  },
  {
    id: "res-2",
    grading_event_id: "gr-2026-aug",
    player_id: "pl-2",
    reg_no: "SWK-2026-002",
    player_name: "Senuli Fernando",
    dojo_name: "YMCA Branch - Moratuwa",
    previous_belt: "8th Kyu - Yellow",
    applied_belt: "7th Kyu - Orange",
    result: "pass",
    awarded_belt: "7th Kyu - Orange",
    certificate_no: "SWK-2026-08-002",
    remarks: "Good spirit and clean Kihon combinations.",
  },
  {
    id: "res-3",
    grading_event_id: "gr-2026-aug",
    player_id: "pl-4",
    reg_no: "SWK-2026-004",
    player_name: "Methmi Jayawardena",
    dojo_name: "Dehiwala Dojo",
    previous_belt: "6th Kyu - Green",
    applied_belt: "5th Kyu - Blue",
    result: "merit",
    awarded_belt: "5th Kyu - Blue",
    certificate_no: "SWK-2026-08-003",
    remarks: "Outstanding Kumite control and timing.",
  },
  {
    id: "res-4",
    grading_event_id: "gr-2026-aug",
    player_id: "pl-5",
    reg_no: "SWK-2026-005",
    player_name: "Tharusha Wickramasinghe",
    dojo_name: "YMCA Branch - Moratuwa",
    previous_belt: "10th Kyu - White",
    applied_belt: "9th Kyu - Yellow",
    result: "pass",
    awarded_belt: "9th Kyu - Yellow",
    certificate_no: "SWK-2026-08-004",
    remarks: "Solid fundamentals; keep improving Kiai.",
  },
  {
    id: "res-5",
    grading_event_id: "gr-2026-dec",
    player_id: "pl-3",
    reg_no: "SWK-2026-003",
    player_name: "Dineth Silva",
    dojo_name: "Hombo Dojo - Piliyandala",
    previous_belt: "3rd Kyu - Brown",
    applied_belt: "2nd Kyu - Brown",
    result: "pending",
    awarded_belt: "3rd Kyu - Brown",
    certificate_no: "",
    remarks: "Registered for December examination.",
  },
];

export const INITIAL_ORDERS: StoreOrder[] = [
  {
    id: "ORD-2026-102",
    order_type: "instructor",
    pricing_tier: "instructor",
    instructor_id: "ins-3",
    instructor_code: "SWK-INS-003",
    player_name: "Sensei Pavindu Livera",
    contact_number: "0766059600",
    dojo_branch: "YMCA Branch - Moratuwa",
    sensei_name: "Sensei Pavindu Livera",
    items: [
      {
        name: "Seishinwakai Karate Gi (Heavyweight)",
        size: "170cm",
        qty: 2,
        price: 7000,
        regular_price: 8500,
      },
      {
        name: "WKF Approved Kumite Gloves (Red)",
        size: "L",
        qty: 2,
        price: 3500,
        regular_price: 4200,
      },
    ],
    total_amount: 21000,
    status: "pending",
    created_at: "2026-12-15T11:20:00Z",
  },
  {
    id: "ORD-2026-101",
    order_type: "player",
    pricing_tier: "standard",
    player_id: "pl-1",
    player_reg_no: "SWK-2026-001",
    player_name: "Kavindu Perera",
    contact_number: "0771234567",
    dojo_branch: "Hombo Dojo - Piliyandala",
    sensei_name: "Shihan S C Herath",
    items: [
      { name: "Seishinwakai Official Karate Gi", size: "160cm", qty: 1, price: 8500 },
      { name: "WKF Approved Hand Mitts (Red)", size: "M", qty: 1, price: 4200 },
    ],
    total_amount: 12700,
    status: "pending",
    created_at: "2026-12-14T10:15:00Z",
  },
  {
    id: "ORD-2026-100",
    order_type: "player",
    pricing_tier: "standard",
    player_id: "pl-2",
    player_reg_no: "SWK-2026-002",
    player_name: "Senuli Fernando",
    contact_number: "0762345678",
    dojo_branch: "YMCA Branch - Moratuwa",
    sensei_name: "Sensei Pavindu Livera",
    items: [
      { name: "Seishinwakai Official T-Shirt", size: "S", qty: 2, price: 2500 },
    ],
    total_amount: 5000,
    status: "completed",
    created_at: "2026-12-10T14:30:00Z",
  },
  {
    id: "ORD-2026-099",
    order_type: "player",
    pricing_tier: "standard",
    player_id: "pl-4",
    player_reg_no: "SWK-2026-004",
    player_name: "Methmi Jayawardena",
    contact_number: "0704567890",
    dojo_branch: "Dehiwala Dojo",
    sensei_name: "Sensei Tharidu Eranda",
    items: [
      { name: "Shin & Instep Guards (Blue)", size: "M", qty: 1, price: 6500 },
    ],
    total_amount: 6500,
    status: "pending",
    created_at: "2026-12-12T09:05:00Z",
  },
];

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save local admin data:", err);
  }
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

  // 1. Chief Instructor account (admin@seishinwakai.lk alias or SWK-INS-001)
  if (
    cleanId === "admin@seishinwakai.lk" ||
    cleanId === "shihan@seishinwakai.lk" ||
    cleanId === "swk-ins-001"
  ) {
    const chief = getInstructors().find(
      (i) => i.instructor_code.toUpperCase() === "SWK-INS-001"
    );
    const storedChiefPass = chief?.password || "instructor123";
    const isDefaultUntouched = storedChiefPass === "instructor123";
    const passwordMatches =
      cleanPass === storedChiefPass ||
      (isDefaultUntouched && cleanPass === "admin123");

    if (!passwordMatches) {
      return { error: "Incorrect password. Please try again." };
    }

    const chiefUser: DemoAdminUser = {
      email: chief?.email || "admin@seishinwakai.lk",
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
    cleanId === "admin@seishinwakai.lk"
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
        "Membership Number not found. Please check your Member ID (e.g. SWK-2026-001).",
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

// --- Players CRUD ---
export function getPlayers(): Player[] {
  return readStorage<Player[]>(STORAGE_KEYS.PLAYERS, INITIAL_PLAYERS).map(
    (p) => ({
      ...p,
      current_belt: normalizeBeltRank(p.current_belt),
    })
  );
}

export function generateNextRegNo(players: Player[]): string {
  const year = new Date().getFullYear();
  const maxNum = players.reduce((max, p) => {
    const match = p.reg_no.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 0);
  return `SWK-${year}-${String(maxNum + 1).padStart(3, "0")}`;
}

export function savePlayer(player: Player): Player[] {
  const list = getPlayers();
  const exists = list.some((p) => p.id === player.id);
  const updated = exists
    ? list.map((p) => (p.id === player.id ? player : p))
    : [player, ...list];
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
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
  return updated;
}

export function deletePlayer(id: string): Player[] {
  const updated = getPlayers().filter((p) => p.id !== id);
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  return updated;
}

export function updatePlayerBelt(playerId: string, newBelt: BeltRank): Player[] {
  const updated = getPlayers().map((p) =>
    p.id === playerId ? { ...p, current_belt: newBelt } : p
  );
  writeStorage(STORAGE_KEYS.PLAYERS, updated);
  return updated;
}

// --- Grading Events CRUD ---
export function getGradingEvents(): GradingEvent[] {
  return readStorage<GradingEvent[]>(STORAGE_KEYS.GRADINGS, INITIAL_GRADINGS);
}

export function saveGradingEvent(event: GradingEvent): GradingEvent[] {
  const list = getGradingEvents();
  const exists = list.some((g) => g.id === event.id);
  const updated = exists
    ? list.map((g) => (g.id === event.id ? event : g))
    : [event, ...list];
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  return updated;
}

export function deleteGradingEvent(id: string): GradingEvent[] {
  const updated = getGradingEvents().filter((g) => g.id !== id);
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  const remainingResults = getGradingResults().filter((r) => r.grading_event_id !== id);
  writeStorage(STORAGE_KEYS.RESULTS, remainingResults);
  return updated;
}

export function togglePublishGrading(id: string): GradingEvent[] {
  const updated = getGradingEvents().map((g) =>
    g.id === id ? { ...g, is_published: !g.is_published } : g
  );
  writeStorage(STORAGE_KEYS.GRADINGS, updated);
  return updated;
}

// --- Grading Results CRUD ---
export function getGradingResults(): GradingResult[] {
  return readStorage<GradingResult[]>(
    STORAGE_KEYS.RESULTS,
    INITIAL_RESULTS
  ).map((r) => ({
    ...r,
    previous_belt: normalizeBeltRank(r.previous_belt),
    applied_belt: normalizeBeltRank(r.applied_belt),
    awarded_belt: normalizeBeltRank(r.awarded_belt),
  }));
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

  if (autoPromotePlayer && (result.result === "pass" || result.result === "merit")) {
    updatePlayerBelt(result.player_id, result.awarded_belt);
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

  if (autoPromotePlayers) {
    const beltPromotions = new Map<string, BeltRank>();
    for (const r of resultsToSave) {
      if (r.result === "pass" || r.result === "merit") {
        beltPromotions.set(r.player_id, r.awarded_belt);
      }
    }
    if (beltPromotions.size > 0) {
      const updatedPlayers = getPlayers().map((p) => {
        const promotedBelt = beltPromotions.get(p.id);
        return promotedBelt ? { ...p, current_belt: promotedBelt } : p;
      });
      writeStorage(STORAGE_KEYS.PLAYERS, updatedPlayers);
    }
  }

  return updated;
}

export function deleteGradingResult(id: string): GradingResult[] {
  const updated = getGradingResults().filter((r) => r.id !== id);
  writeStorage(STORAGE_KEYS.RESULTS, updated);
  return updated;
}

// --- Dojos CRUD ---
export function getDojos(): DojoBranch[] {
  return readStorage<DojoBranch[]>(STORAGE_KEYS.DOJOS, INITIAL_DOJOS);
}

export function saveDojo(dojo: DojoBranch): DojoBranch[] {
  const list = getDojos();
  const exists = list.some((d) => d.id === dojo.id);
  const updated = exists
    ? list.map((d) => (d.id === dojo.id ? dojo : d))
    : [...list, dojo];
  writeStorage(STORAGE_KEYS.DOJOS, updated);
  return updated;
}

export function deleteDojo(id: number): DojoBranch[] {
  const updated = getDojos().filter((d) => d.id !== id);
  writeStorage(STORAGE_KEYS.DOJOS, updated);
  return updated;
}

// --- Instructors & Store Products ---
export function getInstructors(): InstructorAccount[] {
  return readStorage<InstructorAccount[]>(
    STORAGE_KEYS.INSTRUCTORS,
    INITIAL_INSTRUCTORS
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
  return updated;
}

export function deleteInstructor(id: string): InstructorAccount[] {
  const updated = getInstructors().filter((i) => i.id !== id);
  writeStorage(STORAGE_KEYS.INSTRUCTORS, updated);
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
  return readStorage<StoreProduct[]>(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
}

export function saveStoreProduct(product: StoreProduct): StoreProduct[] {
  const list = getStoreProducts();
  const exists = list.some((p) => p.id === product.id);
  const updated = exists
    ? list.map((p) => (p.id === product.id ? product : p))
    : [...list, product];
  writeStorage(STORAGE_KEYS.PRODUCTS, updated);
  return updated;
}

export function deleteStoreProduct(id: number): StoreProduct[] {
  const updated = getStoreProducts().filter((p) => p.id !== id);
  writeStorage(STORAGE_KEYS.PRODUCTS, updated);
  return updated;
}

// --- Store Orders ---
export function getOrders(): StoreOrder[] {
  return readStorage<StoreOrder[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
}

export function saveOrder(order: StoreOrder): StoreOrder[] {
  const list = getOrders();
  const updated = [order, ...list];
  writeStorage(STORAGE_KEYS.ORDERS, updated);
  return updated;
}

export function updateOrderStatus(orderId: string, newStatus: OrderStatus): StoreOrder[] {
  const updated = getOrders().map((o) =>
    o.id === orderId ? { ...o, status: newStatus } : o
  );
  writeStorage(STORAGE_KEYS.ORDERS, updated);
  return updated;
}

// --- Approval Requests CRUD ---
export function getApprovalRequests(): ApprovalRequest[] {
  return readStorage<ApprovalRequest[]>(
    STORAGE_KEYS.APPROVALS,
    INITIAL_APPROVALS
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
  return { requests: updated, createdPlayer: newPlayer };
}

export function rejectStudentRequest(requestId: string): ApprovalRequest[] {
  const updated = getApprovalRequests().map((r) =>
    r.id === requestId ? { ...r, status: "rejected" as const } : r
  );
  writeStorage(STORAGE_KEYS.APPROVALS, updated);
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
  return updated;
}

export function resetSiteMediaSlot(slot: SiteMediaSlot): SiteMediaConfig {
  return updateSiteMediaSlot(slot, INITIAL_SITE_MEDIA[slot]);
}

export function getReviews(): SiteReview[] {
  return readStorage<SiteReview[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
}

export function saveReview(review: SiteReview): SiteReview[] {
  const list = getReviews();
  const exists = list.some((r) => r.id === review.id);
  const updated = exists
    ? list.map((r) => (r.id === review.id ? review : r))
    : [review, ...list];
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  return updated;
}

export function deleteReview(id: string): SiteReview[] {
  const updated = getReviews().filter((r) => r.id !== id);
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  return updated;
}

export function toggleReviewVisibility(id: string): SiteReview[] {
  const updated = getReviews().map((r) =>
    r.id === id ? { ...r, is_visible: !r.is_visible } : r
  );
  writeStorage(STORAGE_KEYS.REVIEWS, updated);
  return updated;
}

// --- Year Calendar CRUD ---
export function getCalendarEvents(): CalendarEvent[] {
  return readStorage<CalendarEvent[]>(
    STORAGE_KEYS.CALENDAR,
    INITIAL_CALENDAR_EVENTS
  ).sort((a, b) => a.date.localeCompare(b.date));
}

export function saveCalendarEvent(event: CalendarEvent): CalendarEvent[] {
  const list = getCalendarEvents();
  const exists = list.some((e) => e.id === event.id);
  const updated = (
    exists ? list.map((e) => (e.id === event.id ? event : e)) : [...list, event]
  ).sort((a, b) => a.date.localeCompare(b.date));
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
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
  return merged;
}

export function deleteCalendarEvent(id: string): CalendarEvent[] {
  const updated = getCalendarEvents().filter((e) => e.id !== id);
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
  return updated;
}

export function toggleCalendarEventPublic(id: string): CalendarEvent[] {
  const updated = getCalendarEvents().map((e) =>
    e.id === id ? { ...e, is_public: !e.is_public } : e
  );
  writeStorage(STORAGE_KEYS.CALENDAR, updated);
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
}
