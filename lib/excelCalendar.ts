"use client";

import * as XLSX from "xlsx";
import { getDojos } from "./adminStore";
import { CalendarEvent, CalendarEventCategory } from "./types";

export interface RawCalendarRow {
  rowNumber: number;
  title: string;
  date: string;
  end_date: string;
  category: string;
  venue: string;
  dojo_name: string;
  description: string;
  is_public: string;
}

export type CalendarImportAction = "create" | "update" | "error";

export interface CalendarImportPreviewRow {
  rowNumber: number;
  action: CalendarImportAction;
  error?: string;
  note?: string;
  rawTitle: string;
  rawDate: string;
  event?: CalendarEvent;
}

export interface CalendarImportPreview {
  rows: CalendarImportPreviewRow[];
  validCount: number;
  createCount: number;
  updateCount: number;
  errorCount: number;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(val).trim();
}

function parseDateToIso(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, "0");
    const d = isoMatch[3].padStart(2, "0");
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, "0");
    const m = dmyMatch[2].padStart(2, "0");
    const y = dmyMatch[3];
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // Fallback native Date parse (e.g. "20 Dec 2026" or "Jan 4, 2027")
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function parseCalendarCategory(input: string): CalendarEventCategory {
  const lower = input.trim().toLowerCase();
  if (lower.includes("grad") || lower.includes("exam") || lower.includes("belt")) {
    return "grading";
  }
  if (
    lower.includes("tourn") ||
    lower.includes("champ") ||
    lower.includes("comp") ||
    lower.includes("match")
  ) {
    return "tournament";
  }
  if (
    lower.includes("camp") ||
    lower.includes("semin") ||
    lower.includes("train") ||
    lower.includes("work")
  ) {
    return "camp";
  }
  if (lower.includes("holi") || lower.includes("break") || lower.includes("closed")) {
    return "holiday";
  }
  if (lower.includes("meet") || lower.includes("agm")) {
    return "meeting";
  }
  return "other";
}

function parseBool(input: string, defaultVal = true): boolean {
  const lower = input.trim().toLowerCase();
  if (!lower) return defaultVal;
  if (["false", "no", "0", "private", "hidden", "n"].includes(lower)) {
    return false;
  }
  return true;
}

const ALIASES: Record<keyof Omit<RawCalendarRow, "rowNumber">, string[]> = {
  title: ["title", "event", "eventname", "eventtitle", "name", "activity"],
  date: ["date", "startdate", "eventdate", "fromdate", "day"],
  end_date: ["enddate", "todate", "until"],
  category: ["category", "type", "eventtype"],
  venue: ["venue", "location", "place"],
  dojo_name: ["dojo", "dojoname", "branch", "branches"],
  description: ["description", "details", "notes", "remarks", "info"],
  is_public: ["public", "ispublic", "visible", "visibility", "showpublic"],
};

function pickField(
  normRow: Record<string, string>,
  field: keyof Omit<RawCalendarRow, "rowNumber">
): string {
  for (const key of ALIASES[field]) {
    if (normRow[key]) return normRow[key];
  }
  return "";
}

export async function parseCalendarExcelFile(file: File): Promise<RawCalendarRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error("Workbook has no sheets.");

  const ws = wb.Sheets[sheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
    defval: "",
    raw: false,
  });

  const rows: RawCalendarRow[] = [];
  rawObjects.forEach((obj, idx) => {
    const norm: Record<string, string> = {};
    for (const [k, v] of Object.entries(obj)) {
      const nk = normalizeHeader(k);
      if (nk) norm[nk] = cellToString(v);
    }

    const row: RawCalendarRow = {
      rowNumber: idx + 2,
      title: pickField(norm, "title"),
      date: pickField(norm, "date"),
      end_date: pickField(norm, "end_date"),
      category: pickField(norm, "category"),
      venue: pickField(norm, "venue"),
      dojo_name: pickField(norm, "dojo_name"),
      description: pickField(norm, "description"),
      is_public: pickField(norm, "is_public"),
    };

    const hasData = Object.entries(row).some(
      ([k, v]) => k !== "rowNumber" && String(v).trim() !== ""
    );
    if (hasData) rows.push(row);
  });

  return rows;
}

export function buildCalendarImportPreview(params: {
  rawRows: RawCalendarRow[];
  existingEvents: CalendarEvent[];
  updateMatching: boolean;
}): CalendarImportPreview {
  const { rawRows, existingEvents, updateMatching } = params;
  const existingByKey = new Map<string, CalendarEvent>();
  for (const ev of existingEvents) {
    existingByKey.set(`${ev.date}::${ev.title.trim().toLowerCase()}`, ev);
  }

  const stamp = Date.now();
  const rows: CalendarImportPreviewRow[] = [];

  rawRows.forEach((raw, idx) => {
    const title = raw.title.trim();
    if (!title) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawTitle: "(Missing Title)",
        rawDate: raw.date,
        error: "Event Title is required.",
      });
      return;
    }

    const isoDate = parseDateToIso(raw.date);
    if (!isoDate) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawTitle: title,
        rawDate: raw.date || "(Missing)",
        error: `Invalid Date "${raw.date}". Use YYYY-MM-DD (e.g. 2027-04-04).`,
      });
      return;
    }

    const isoEndDate = raw.end_date.trim()
      ? parseDateToIso(raw.end_date)
      : undefined;
    if (raw.end_date.trim() && !isoEndDate) {
      rows.push({
        rowNumber: raw.rowNumber,
        action: "error",
        rawTitle: title,
        rawDate: isoDate,
        error: `Invalid End Date "${raw.end_date}". Use YYYY-MM-DD.`,
      });
      return;
    }

    const matchKey = `${isoDate}::${title.toLowerCase()}`;
    const existing = updateMatching ? existingByKey.get(matchKey) : undefined;

    const event: CalendarEvent = {
      id: existing ? existing.id : `cal-${stamp}-${idx}`,
      title,
      date: isoDate,
      end_date: isoEndDate || undefined,
      category: parseCalendarCategory(raw.category),
      venue: raw.venue.trim() || "Hombo Dojo - Piliyandala",
      dojo_name: raw.dojo_name.trim() || "All Dojos",
      description: raw.description.trim() || undefined,
      is_public: parseBool(raw.is_public, true),
    };

    rows.push({
      rowNumber: raw.rowNumber,
      action: existing ? "update" : "create",
      note: existing ? "Updates matching event" : undefined,
      rawTitle: title,
      rawDate: isoDate,
      event,
    });
  });

  const createCount = rows.filter((r) => r.action === "create").length;
  const updateCount = rows.filter((r) => r.action === "update").length;
  const errorCount = rows.filter((r) => r.action === "error").length;

  return {
    rows,
    validCount: createCount + updateCount,
    createCount,
    updateCount,
    errorCount,
  };
}

export function downloadCalendarTemplate(year = new Date().getFullYear() + 1): void {
  const sampleRows = [
    {
      Title: `${year} 1st Term Kyu Grading`,
      Date: `${year}-04-05`,
      "End Date": "",
      Category: "grading",
      Venue: "Hombo Dojo - Piliyandala",
      Dojo: "All Dojos",
      Description: "First term belt grading for eligible Kyu students.",
      Public: "Yes",
    },
    {
      Title: "Western Province Karate Championship",
      Date: `${year}-06-20`,
      "End Date": `${year}-06-21`,
      Category: "tournament",
      Venue: "Sugathadasa Indoor Stadium, Colombo",
      Dojo: "All Dojos",
      Description: "Kata and Kumite provincial championship.",
      Public: "Yes",
    },
    {
      Title: "Special Kata Training Camp",
      Date: `${year}-08-10`,
      "End Date": "",
      Category: "camp",
      Venue: "YMCA Branch - Moratuwa",
      Dojo: "YMCA Branch - Moratuwa",
      Description: "Intensive Kata workshop.",
      Public: "Yes",
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [
    { wch: 34 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    { wch: 24 },
    { wch: 40 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Year Calendar");

  const categories = ["grading", "tournament", "camp", "holiday", "meeting", "other"];
  const dojos = ["All Dojos", ...getDojos().map((d) => d.name)];
  const maxRef = Math.max(categories.length, dojos.length);
  const refRows = Array.from({ length: maxRef }, (_, i) => ({
    "Valid Categories": categories[i] ?? "",
    "Dojo Options": dojos[i] ?? "",
    "Public Values": i === 0 ? "Yes" : i === 1 ? "No" : "",
  }));

  const refWs = XLSX.utils.json_to_sheet(refRows);
  refWs["!cols"] = [{ wch: 20 }, { wch: 28 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, refWs, "Reference");

  XLSX.writeFile(wb, `Seishinwakai-Calendar-${year}-Template.xlsx`);
}

export function exportCalendarToExcel(events: CalendarEvent[], yearLabel: string): void {
  const rows = events.map((ev) => ({
    Title: ev.title,
    Date: ev.date,
    "End Date": ev.end_date || "",
    Category: ev.category,
    Venue: ev.venue,
    Dojo: ev.dojo_name,
    Description: ev.description || "",
    Public: ev.is_public ? "Yes" : "No",
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 34 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 30 },
    { wch: 24 },
    { wch: 40 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Year Calendar");
  XLSX.writeFile(wb, `Seishinwakai-Calendar-${yearLabel}.xlsx`);
}
