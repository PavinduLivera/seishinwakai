"use client";

import { useEffect, useRef, useState } from "react";
import {
  FaCamera,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaSyncAlt,
  FaTrash,
  FaUpload,
  FaUser,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import {
  captureVideoFrameToSquare,
  compressImageToSquare,
  uploadMemberPhoto,
} from "@/lib/photoStorage";

interface ProfilePhotoPickerProps {
  value?: string;
  memberKey: string;
  memberName?: string;
  onChange: (photoUrl: string | undefined) => void;
}

export default function ProfilePhotoPicker({
  value,
  memberKey,
  memberName,
  onChange,
}: ProfilePhotoPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraReady, setCameraReady] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const startLiveCamera = async (mode: "user" | "environment") => {
    setErrorMsg(null);
    setStatusNote(null);

    // On non-HTTPS local LAN IPs (e.g. http://192.168.x.x:3000), browsers disable
    // navigator.mediaDevices — fall back seamlessly to the native camera picker.
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      nativeCameraInputRef.current?.click();
      return;
    }

    stopCameraStream();
    setCameraOpen(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 720 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch {
      stopCameraStream();
      setCameraOpen(false);
      // Graceful fallback to native camera / file dialog if permission denied or no webcam
      setErrorMsg(
        "Live camera unavailable (check camera permission or use HTTPS). Opening device camera/gallery instead..."
      );
      nativeCameraInputRef.current?.click();
    }
  };

  const handleFlipCamera = () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    void startLiveCamera(nextMode);
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
  };

  const handleCaptureFrame = async () => {
    if (!videoRef.current || !cameraReady) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const compressed = await captureVideoFrameToSquare(
        videoRef.current,
        400,
        0.84,
        facingMode === "user"
      );
      stopCameraStream();
      setCameraOpen(false);
      const uploaded = await uploadMemberPhoto(compressed, memberKey);
      onChange(uploaded.url);
      setStatusNote(uploaded.note || `Photo captured (${uploaded.sizeKb} KB)`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to capture camera photo."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (JPG, PNG, or WebP).");
      return;
    }

    setUploading(true);
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const compressed = await compressImageToSquare(file, 400, 0.82);
      const uploaded = await uploadMemberPhoto(compressed, memberKey);
      onChange(uploaded.url);
      setStatusNote(uploaded.note || `Photo uploaded (${uploaded.sizeKb} KB)`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to process selected image."
      );
    } finally {
      setUploading(false);
    }
  };

  const initials = (memberName || "")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
        {/* Square Avatar Preview */}
        <div className="relative h-20 w-20 rounded-2xl overflow-hidden bg-zinc-900 border-2 border-white shadow-md flex items-center justify-center shrink-0">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={memberName || "Member profile photo"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="text-white/80 flex flex-col items-center justify-center">
              {initials ? (
                <span className="text-lg font-black tracking-wide">
                  {initials}
                </span>
              ) : (
                <FaUser className="text-2xl text-zinc-500" />
              )}
            </div>
          )}
          {uploading && (
            <div className="absolute inset-0 bg-black/65 flex items-center justify-center text-[10px] font-bold text-white">
              Saving...
            </div>
          )}
        </div>

        {/* Info & Action Buttons */}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
              <FaCloudUploadAlt className="text-dojo-green text-sm" />
              Profile Photo{" "}
              <span className="text-gray-400 font-normal normal-case">
                (Optional • Auto-cropped 400×400)
              </span>
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Take a live photo using your camera or upload from device gallery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => void startLiveCamera(facingMode)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <FaCamera className="text-[11px] text-dojo-green" />
              Take Photo
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-gray-100 text-zinc-800 border border-gray-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <FaUpload className="text-[11px] text-blue-600" />
              Upload Photo
            </button>

            {value && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  onChange(undefined);
                  setStatusNote(null);
                  setErrorMsg(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors cursor-pointer"
              >
                <FaTrash className="text-[10px]" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden File Inputs (Gallery + Native Mobile Camera Fallback) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Live Camera Viewfinder */}
      {cameraOpen && (
        <div className="bg-zinc-950 rounded-2xl p-3 space-y-3 border border-zinc-800">
          <div className="flex items-center justify-between text-white text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-dojo-green animate-pulse" />
              Live Camera Preview
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleFlipCamera}
                title="Switch Front / Back Camera"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
              >
                <FaSyncAlt className="text-[10px]" /> Flip
              </button>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <IoMdClose className="text-sm" />
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[260px] aspect-square rounded-2xl overflow-hidden bg-black border border-white/15">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${
                facingMode === "user" ? "-scale-x-100" : ""
              }`}
            />
            {/* Circular face framing guide */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-[74%] w-[74%] rounded-full border-2 border-dashed border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.32)]" />
            </div>
            {!cameraReady && (
              <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-zinc-300 bg-black/60">
                Starting camera...
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleCloseCamera}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!cameraReady || uploading}
              onClick={() => void handleCaptureFrame()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-dojo-green hover:bg-green-700 disabled:bg-zinc-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              <FaCamera className="text-xs" /> Capture Photo
            </button>
          </div>
        </div>
      )}

      {/* Status / Error Feedback */}
      {statusNote && (
        <p className="text-[11px] font-semibold text-[#047a32] bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
          <FaCheckCircle className="shrink-0 text-[10px]" />
          <span>{statusNote}</span>
        </p>
      )}
      {errorMsg && (
        <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
