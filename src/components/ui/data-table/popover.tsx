"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A button that opens a small panel; closes on Escape or a click outside. */
export function Popover({
  label,
  children,
  align = "right",
  buttonClassName,
  buttonLabel,
}: {
  label: ReactNode;
  /** The panel; a function gets `close` to shut it from inside. */
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "left" | "right";
  buttonClassName: string;
  /** Accessible name when the label is only an icon. */
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={buttonLabel}
        onClick={() => setOpen((current) => !current)}
        className={buttonClassName}
      >
        {label}
      </button>
      {open && (
        <div
          className={`absolute top-full z-30 mt-1.5 min-w-56 border border-white/[0.14] bg-[#171412] p-3 shadow-2xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {typeof children === "function" ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
}
