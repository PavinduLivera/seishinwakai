"use client";

export interface CompressedPhotoResult {
  blob: Blob;
  dataUrl: string;
  contentType: string;
  extension: "webp" | "jpg";
  sizeKb: number;
}

export interface UploadedPhotoResult {
  url: string;
  storage: "cloudflare_r2" | "local_demo";
  sizeKb: number;
  note?: string;
}

function renderSquareToCanvas(
  source: HTMLImageElement | HTMLVideoElement,
  srcWidth: number,
  srcHeight: number,
  size: number,
  mirrorHorizontal = false
): HTMLCanvasElement {
  const minSide = Math.min(srcWidth, srcHeight);
  const sx = Math.max(0, Math.floor((srcWidth - minSide) / 2));
  const sy = Math.max(0, Math.floor((srcHeight - minSide) / 2));

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is not supported in this browser.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (mirrorHorizontal) {
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(source, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas;
}

function canvasToCompressedResult(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<CompressedPhotoResult> {
  return new Promise((resolve, reject) => {
    const webpTest = canvas.toDataURL("image/webp", quality);
    const supportsWebp = webpTest.startsWith("data:image/webp");
    const contentType = supportsWebp ? "image/webp" : "image/jpeg";
    const extension: "webp" | "jpg" = supportsWebp ? "webp" : "jpg";
    const dataUrl = supportsWebp
      ? webpTest
      : canvas.toDataURL("image/jpeg", quality);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to encode compressed profile photo."));
          return;
        }
        resolve({
          blob,
          dataUrl,
          contentType,
          extension,
          sizeKb: Math.max(1, Math.round(blob.size / 1024)),
        });
      },
      contentType,
      quality
    );
  });
}

/**
 * Center-crops an uploaded image File/Blob into a crisp square (default 400x400)
 * and compresses it to WebP/JPEG (~30-70 KB) before uploading to Cloudflare R2.
 */
export async function compressImageToSquare(
  file: File | Blob,
  size = 400,
  quality = 0.82
): Promise<CompressedPhotoResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Invalid or unsupported image file."));
      el.src = objectUrl;
    });

    const canvas = renderSquareToCanvas(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      size,
      false
    );
    return await canvasToCompressedResult(canvas, quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Captures the current frame from a live camera <video> element, center-crops it
 * into a crisp square (400x400), and compresses it for Cloudflare R2 upload.
 */
export async function captureVideoFrameToSquare(
  video: HTMLVideoElement,
  size = 400,
  quality = 0.84,
  mirrorHorizontal = false
): Promise<CompressedPhotoResult> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) {
    throw new Error("Camera stream is not ready yet. Please try again.");
  }
  const canvas = renderSquareToCanvas(video, vw, vh, size, mirrorHorizontal);
  return await canvasToCompressedResult(canvas, quality);
}

/**
 * Uploads a compressed photo to Cloudflare R2 via `/api/upload/photo`.
 * Returns the public R2 URL (which is then linked in Supabase `public.members.profile_photo_url`).
 * If Cloudflare R2 keys are not yet added to `.env.local`, falls back smoothly
 * to a compressed local preview so Demo Mode continues working seamlessly.
 */
export async function uploadMemberPhoto(
  compressed: CompressedPhotoResult,
  memberKey: string,
  folder: "members" | "products" | "site" = "members"
): Promise<UploadedPhotoResult> {
  try {
    const formData = new FormData();
    formData.append(
      "file",
      compressed.blob,
      `${memberKey || "photo"}.${compressed.extension}`
    );
    formData.append("key", memberKey || `member_${Date.now()}`);
    formData.append("folder", folder);

    const res = await fetch("/api/upload/photo", {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const data = (await res.json()) as {
        url?: string;
        sizeKb?: number;
      };
      if (data.url) {
        return {
          url: data.url,
          storage: "cloudflare_r2",
          sizeKb: data.sizeKb ?? compressed.sizeKb,
          note: `Uploaded to Cloudflare R2 (${data.sizeKb ?? compressed.sizeKb} KB)`,
        };
      }
    }
  } catch {
    // Gracefully fall back to local compressed preview in offline / demo environments
  }

  return {
    url: compressed.dataUrl,
    storage: "local_demo",
    sizeKb: compressed.sizeKb,
    note: `Compressed square photo ready (${compressed.sizeKb} KB • Demo local preview — add R2 keys in .env.local to auto-upload to Cloudflare R2)`,
  };
}
