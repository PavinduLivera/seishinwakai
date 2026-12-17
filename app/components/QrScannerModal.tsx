"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { FaCamera, FaImage, FaQrcode, FaExclamationTriangle } from "react-icons/fa";
import { IoMdClose } from "react-icons/io";

interface QrScannerModalProps {
  title?: string;
  subtitle?: string;
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function QrScannerModal({
  title = "Scan Member or Instructor QR",
  subtitle = "Point your camera at a Seishinwakai QR ID card, or upload a QR image.",
  onScanSuccess,
  onClose,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledRef = useRef(false);

  const [cameraStatus, setCameraStatus] = useState<"starting" | "active" | "error">("starting");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let isMounted = true;

    const scanFrame = () => {
      if (!isMounted || handledRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (width > 0 && height > 0) {
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const decoded = jsQR(imageData.data, width, height, {
              inversionAttempts: "dontInvert",
            });
            if (decoded && decoded.data) {
              handledRef.current = true;
              stopCamera();
              onScanSuccess(decoded.data);
              return;
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(scanFrame);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus("error");
        setErrorMessage(
          "Camera access is not supported in this browser/context. Use 'Upload QR Image' below instead."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraStatus("active");
        rafRef.current = requestAnimationFrame(scanFrame);
      } catch {
        if (!isMounted) return;
        setCameraStatus("error");
        setErrorMessage(
          "Could not access camera (permission denied or no camera available). You can upload a QR image below instead."
        );
      }
    };

    void startCamera();

    return () => {
      isMounted = false;
      stopCamera();
    };
  }, [onScanSuccess]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMessage("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setErrorMessage("Could not read image.");
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(imageData.data, img.width, img.height, {
          inversionAttempts: "attemptBoth",
        });

        if (decoded && decoded.data) {
          handledRef.current = true;
          stopCamera();
          onScanSuccess(decoded.data);
        } else {
          setErrorMessage(
            "No valid QR code found in that image. Please try a clearer QR screenshot or photo."
          );
        }
      };
      img.onerror = () => setErrorMessage("Invalid image file.");
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-dojo-black text-white p-5 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-black uppercase italic flex items-center gap-2">
              <FaQrcode className="text-dojo-green" /> {title}
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-2 hover:bg-white/10 rounded-full text-white cursor-pointer"
          >
            <IoMdClose className="text-xl" />
          </button>
        </div>

        {/* Camera / Scanner Viewport */}
        <div className="p-5 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 aspect-square flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${
                cameraStatus === "active" ? "opacity-100" : "opacity-0"
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {cameraStatus === "starting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-300 gap-2 p-6 text-center">
                <FaCamera className="text-3xl text-dojo-green animate-pulse" />
                <p className="text-xs font-bold">Starting camera...</p>
              </div>
            )}

            {cameraStatus === "active" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-52 h-52 border-2 border-dojo-green rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] relative">
                  <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
                  <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
                  <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
                </div>
              </div>
            )}

            {cameraStatus === "error" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-300 gap-2 p-6 text-center">
                <FaExclamationTriangle className="text-3xl text-amber-400" />
                <p className="text-xs font-semibold text-zinc-200">
                  Camera unavailable
                </p>
                <p className="text-[11px] text-zinc-400">
                  Use the Upload QR Image button below to scan a saved QR card.
                </p>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              {errorMessage}
            </div>
          )}

          {/* Upload QR image fallback */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-black text-white px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              <FaImage /> Upload QR Image
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="px-4 py-3 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
