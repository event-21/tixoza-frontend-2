"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";

interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
interface DetectorClass {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
}

const detectorClass = () => (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
const FRAME_MS = 250;

/** QR reader on the browser's BarcodeDetector. Where that's missing the card says so and manual entry remains. */
export function CameraReader({ paused, onCode }: { paused: boolean; onCode: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const latest = useRef({ paused, onCode });
  const [supported, setSupported] = useState<boolean | null>(() => (detectorClass() && typeof navigator.mediaDevices?.getUserMedia === "function" ? null : false));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    latest.current = { paused, onCode };
  });

  useEffect(() => {
    if (supported !== null) return;
    detectorClass()!
      .getSupportedFormats()
      .then((formats) => setSupported(formats.includes("qr_code")))
      .catch(() => setSupported(false));
  }, [supported]);

  useEffect(() => {
    const Detector = detectorClass();
    if (!running || !Detector) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const tick = async (detector: Detector) => {
      const el = video.current;
      if (stopped || !el) return;
      if (!latest.current.paused && el.readyState >= 2) {
        try {
          const value = (await detector.detect(el))[0]?.rawValue;
          if (value && !stopped) latest.current.onCode(value);
        } catch {
          // A frame that can't be read isn't an error; the next one usually can.
        }
      }
      timer = setTimeout(() => void tick(detector), FRAME_MS);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(async (media) => {
        if (stopped) return media.getTracks().forEach((t) => t.stop());
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          await video.current.play();
        }
        void tick(new Detector({ formats: ["qr_code"] }));
      })
      .catch((err: unknown) => {
        if (stopped) return;
        setRunning(false);
        setError(err instanceof DOMException && err.name === "NotAllowedError" ? "Camera access was refused. Allow it in the browser, or type the ticket ID." : "The camera couldn't start. Type the ticket ID instead.");
      });

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [running]);

  if (supported === false) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-[13px] text-zinc-600">
        <CameraOff className="size-4 shrink-0" /> This browser can&apos;t read QR codes. Type the ticket ID below.
      </p>
    );
  }
  if (supported === null) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {running ? (
        <div className="relative aspect-square max-h-[60vh] w-full bg-black">
          <video ref={video} muted playsInline className="size-full object-cover" aria-label="Camera preview" />
          <span className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-white/80" aria-hidden />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError("");
            setRunning(true);
          }}
          className="flex h-16 w-full items-center justify-center gap-2 text-base font-semibold text-brand-accent cursor-pointer"
        >
          <Camera className="size-5" /> Start camera
        </button>
      )}
      {running && (
        <button type="button" onClick={() => setRunning(false)} className="h-12 w-full border-t border-zinc-100 text-sm font-medium text-zinc-700 cursor-pointer">
          Stop camera
        </button>
      )}
      {error && (
        <p role="alert" className="border-t border-zinc-100 px-4 py-3 text-[13px] text-[#BA1A1A]">
          {error}
        </p>
      )}
    </div>
  );
}
