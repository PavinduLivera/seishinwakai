import QRCode from "qrcode";
import { InstructorAccount, Player } from "./types";

export const PLAYER_QR_PREFIX = "SWK-PLAYER:";
export const INSTRUCTOR_QR_PREFIX = "SWK-INSTRUCTOR:";

export function buildPlayerQrValue(regNo: string): string {
  return `${PLAYER_QR_PREFIX}${regNo.trim().toUpperCase()}`;
}

export function buildInstructorQrValue(instructorCode: string): string {
  return `${INSTRUCTOR_QR_PREFIX}${instructorCode.trim().toUpperCase()}`;
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 300,
    margin: 2,
    color: {
      dark: "#111111",
      light: "#FFFFFF",
    },
  });
}

export type ResolvedStoreBuyer =
  | { type: "instructor"; instructor: InstructorAccount }
  | { type: "player"; player: Player };

function extractCodeFromInput(rawInput: string): {
  hint: "instructor" | "player" | "any";
  code: string;
} {
  let trimmed = rawInput.trim();
  if (!trimmed) return { hint: "any", code: "" };

  // Support URLs containing ?id= / ?member= / ?code=
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const param =
        url.searchParams.get("code") ||
        url.searchParams.get("id") ||
        url.searchParams.get("member") ||
        url.searchParams.get("reg");
      if (param) {
        trimmed = param.trim();
      }
    }
  } catch {
    // Ignore non-URL strings
  }

  const upper = trimmed.toUpperCase();
  if (upper.startsWith(INSTRUCTOR_QR_PREFIX)) {
    return {
      hint: "instructor",
      code: upper.slice(INSTRUCTOR_QR_PREFIX.length).trim(),
    };
  }
  if (upper.startsWith(PLAYER_QR_PREFIX)) {
    return {
      hint: "player",
      code: upper.slice(PLAYER_QR_PREFIX.length).trim(),
    };
  }

  return { hint: "any", code: upper };
}

export function resolveStoreBuyerIdentity(
  rawInput: string,
  players: Player[],
  instructors: InstructorAccount[]
): { buyer?: ResolvedStoreBuyer; error?: string } {
  const { hint, code } = extractCodeFromInput(rawInput);
  if (!code) {
    return { error: "Please enter a Member Number / Instructor ID or scan a QR code." };
  }

  if (hint === "instructor" || hint === "any") {
    const instructor = instructors.find(
      (ins) => ins.instructor_code.trim().toUpperCase() === code
    );
    if (instructor) {
      if (instructor.status !== "active") {
        return { error: `Instructor ID ${instructor.instructor_code} is currently inactive.` };
      }
      return { buyer: { type: "instructor", instructor } };
    }
    if (hint === "instructor") {
      return { error: `Instructor ID "${code}" was not found.` };
    }
  }

  if (hint === "player" || hint === "any") {
    const player = players.find(
      (p) => p.reg_no.trim().toUpperCase() === code
    );
    if (player) {
      if (player.status !== "active") {
        return { error: `Member ${player.reg_no} (${player.full_name}) is currently inactive.` };
      }
      return { buyer: { type: "player", player } };
    }
    if (hint === "player") {
      return { error: `Student Member Number "${code}" was not found.` };
    }
  }

  return {
    error: `No active Student or Instructor found matching "${code}". Please check the ID and try again.`,
  };
}
