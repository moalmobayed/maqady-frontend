"use client";

import { CameraOff, QrCode, Sun, TriangleAlert, Volume2, VolumeX } from "@/components/ui/icons";
import { useCallback, useEffect, useRef, useState } from "react";

type CameraState = "starting" | "on" | "blocked" | "none";

/** How often a frame is read for a QR code. */
const SCAN_INTERVAL_MS = 250;
/** The longest side a frame is shrunk to before decoding in JavaScript. */
const DECODE_WIDTH = 640;

type Detector = (video: HTMLVideoElement) => Promise<string | null>;

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/**
 * The browser's own QR reader where it has one (Chrome, Edge, Android); otherwise jsQR on a
 * shrunk frame, loaded only when needed.
 */
async function createDetector(): Promise<Detector> {
  const Native = (globalThis as { BarcodeDetector?: new (options: { formats: string[] }) => NativeBarcodeDetector })
    .BarcodeDetector;
  if (Native) {
    try {
      const detector = new Native({ formats: ["qr_code"] });
      return async (video) => (await detector.detect(video))[0]?.rawValue ?? null;
    } catch {
      // Fall through to jsQR.
    }
  }
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return async (video) => {
    if (!context || !video.videoWidth) return null;
    const scale = Math.min(1, DECODE_WIDTH / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
  };
}

/** A short beep: high for a good ticket, low for a problem. */
export function beep(ok: boolean): void {
  try {
    const AudioContextClass =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = ok ? 880 : 220;
    gain.gain.value = 0.08;
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + (ok ? 0.12 : 0.3));
    oscillator.onended = () => void audio.close();
  } catch {
    // Sound is a nicety; a browser that refuses it scans silently.
  }
}

/**
 * The scanner's camera view (design: Admin Scan Screen): the back camera, a frame, a moving scan
 * line while idle, and torch and sound buttons. Calls `onCode` with each QR code it reads while
 * not `paused`; when the camera is blocked or missing it says so, and the typed code still works.
 */
export function QrCamera({
  paused,
  frameColor,
  hint,
  sound,
  onToggleSound,
  onCode,
}: {
  paused: boolean;
  frameColor: string;
  hint: string;
  sound: boolean;
  onToggleSound: () => void;
  onCode: (text: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const pausedRef = useRef(paused);
  const onCodeRef = useRef(onCode);
  const [state, setState] = useState<CameraState>("starting");
  const [attempt, setAttempt] = useState(0);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
    onCodeRef.current = onCode;
  });

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState("none");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : "";
        setState(name === "NotAllowedError" || name === "SecurityError" ? "blocked" : "none");
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      const [track] = stream.getVideoTracks();
      trackRef.current = track ?? null;
      const capabilities = (track?.getCapabilities?.() ?? {}) as { torch?: boolean };
      setTorchAvailable(capabilities.torch === true);
      setState("on");

      const detect = await createDetector();
      let busy = false;
      timer = setInterval(async () => {
        if (busy || pausedRef.current || cancelled || video.readyState < 2) return;
        busy = true;
        try {
          const text = await detect(video);
          if (text && !pausedRef.current && !cancelled) onCodeRef.current(text);
        } catch {
          // An unreadable frame: try the next one.
        } finally {
          busy = false;
        }
      }, SCAN_INTERVAL_MS);
    }

    void start();
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      trackRef.current = null;
    };
  }, [attempt]);

  const toggleTorch = useCallback(async () => {
    const next = !torch;
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch(next);
    } catch {
      setTorchAvailable(false);
    }
  }, [torch]);

  const retry = () => {
    setState("starting");
    setAttempt((value) => value + 1);
  };

  return (
    <div className="relative aspect-square max-h-[62vh] w-full overflow-hidden border border-white/[0.12] bg-[radial-gradient(120%_90%_at_50%_40%,#2A2420_0%,#14110F_60%,#0A0908_100%)]">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        className={`absolute inset-0 size-full object-cover ${state === "on" ? "opacity-100" : "opacity-0"}`}
      />

      {(state === "on" || state === "starting") && (
        <>
          <div aria-hidden="true" className="absolute inset-[16%]">
            {(["left-0 top-0 border-l-4 border-t-4", "right-0 top-0 border-r-4 border-t-4", "bottom-0 left-0 border-b-4 border-l-4", "bottom-0 right-0 border-b-4 border-r-4"] as const).map(
              (corner) => (
                <span
                  key={corner}
                  className={`absolute size-11 border-solid ${corner}`}
                  style={{ borderColor: frameColor }}
                />
              ),
            )}
            {!paused && (
              <span className="maqady-scan-line absolute inset-x-[6%] h-0.5 bg-orange-500 shadow-[0_0_18px_4px_rgba(242,96,30,0.55)]" />
            )}
            {state === "starting" && (
              <span className="absolute inset-[22%] flex items-center justify-center text-white/15">
                <QrCode className="size-28" strokeWidth={1.25} />
              </span>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-2.5 bg-gradient-to-b from-transparent to-black/85 px-4 py-3.5">
            <span className="flex-1 text-sm font-semibold text-stone-100">
              {state === "starting" ? "Starting the camera…" : hint}
            </span>
            {torchAvailable && (
              <button
                type="button"
                onClick={() => void toggleTorch()}
                aria-label="Torch"
                aria-pressed={torch}
                className={`inline-flex size-11 items-center justify-center border border-white/30 ${
                  torch ? "bg-stone-100 text-[#0d0b0a]" : "bg-transparent text-stone-100"
                }`}
              >
                <Sun aria-hidden="true" className="size-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleSound}
              aria-label="Beep on scan"
              aria-pressed={sound}
              className="inline-flex size-11 items-center justify-center border border-white/30 bg-transparent text-stone-100"
            >
              {sound ? (
                <Volume2 aria-hidden="true" className="size-[18px]" />
              ) : (
                <VolumeX aria-hidden="true" className="size-[18px]" />
              )}
            </button>
          </div>
        </>
      )}

      {(state === "blocked" || state === "none") && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 p-7 text-center">
          <span className="flex size-14 items-center justify-center bg-amber-400/15 text-amber-300">
            {state === "blocked" ? (
              <TriangleAlert aria-hidden="true" className="size-[26px]" />
            ) : (
              <CameraOff aria-hidden="true" className="size-[26px]" />
            )}
          </span>
          <span className="font-admin-display text-[28px] font-bold uppercase leading-none text-stone-100">
            {state === "blocked" ? "Camera is blocked" : "No camera found"}
          </span>
          <span className="max-w-[320px] text-sm leading-relaxed text-stone-400">
            {state === "blocked"
              ? "Allow camera access for this site in your browser settings, then reload. Until then, type the booking code below."
              : "This device has no camera we can use. Type the booking code below, or open this page on a phone."}
          </span>
          <button
            type="button"
            onClick={retry}
            className="h-11 border border-white/30 bg-transparent px-[18px] text-sm font-bold text-stone-100"
          >
            Try camera again
          </button>
        </div>
      )}
    </div>
  );
}
