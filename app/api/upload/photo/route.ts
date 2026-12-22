import { NextRequest, NextResponse } from "next/server";
import { getR2Config, putObjectToR2 } from "@/lib/r2Storage";

export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
]);

const ALLOWED_FOLDERS = new Set(["members", "products", "site"]);

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB max (compressed photos are ~30-80 KB)

/**
 * GET /api/upload/photo — Quick config health check (never exposes secrets)
 */
export async function GET() {
  const cfg = getR2Config();
  return NextResponse.json({
    configured: Boolean(cfg),
    provider: "cloudflare-r2",
    bucket: cfg ? cfg.bucketName : null,
  });
}

/**
 * POST /api/upload/photo — Uploads a compressed image to Cloudflare R2
 * FormData fields:
 *   - file: Blob / File (image/webp, image/jpeg, or image/png)
 *   - key: string (e.g. "JKS0001")
 *   - folder?: "members" | "products" | "site" (defaults to "members")
 */
export async function POST(request: NextRequest) {
  const cfg = getR2Config();
  if (!cfg) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "Cloudflare R2 is not configured yet. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL to .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawKey = String(formData.get("key") || "").trim();
    const rawFolder = String(formData.get("folder") || "members")
      .trim()
      .toLowerCase();

    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Missing image file in form data." },
        { status: 400 }
      );
    }

    const contentType = file.type || "image/webp";
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use WebP, JPEG, or PNG." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "Image must be smaller than 2 MB." },
        { status: 400 }
      );
    }

    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "members";
    const safeKey =
      rawKey.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64) ||
      `img_${Date.now()}`;
    const ext =
      contentType === "image/webp"
        ? "webp"
        : contentType === "image/png"
        ? "png"
        : "jpg";

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result = await putObjectToR2({
      key: `${folder}/${safeKey}.${ext}`,
      body: buffer,
      contentType,
    });

    return NextResponse.json({
      configured: true,
      provider: "cloudflare-r2",
      url: result.publicUrl,
      key: result.key,
      sizeKb: Math.max(1, Math.round(buffer.length / 1024)),
    });
  } catch (err) {
    console.error("Cloudflare R2 upload error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to upload photo to Cloudflare R2.",
      },
      { status: 500 }
    );
  }
}
