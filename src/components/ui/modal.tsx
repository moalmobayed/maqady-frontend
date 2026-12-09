"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "admin" | "admin-form";
};

const sizeClasses = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
  variant = "default",
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const isAdmin = variant !== "default";
  const isAdminForm = variant === "admin-form";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={`ui-dialog fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 ${sizeClasses[size]} border p-0 text-foreground shadow-2xl ${
        isAdmin
          ? "rounded-none border-white/[0.12] bg-[#171412]"
          : "rounded-xl border-border bg-surface"
      }`}
      style={
        isAdminForm && size === "md"
          ? { width: "min(32rem, calc(100vw - 2rem))" }
          : undefined
      }
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`flex items-start justify-between gap-6 p-5 sm:p-6 ${
          isAdminForm
            ? "border-b border-white/[0.12]"
            : isAdmin
              ? "pb-0 sm:pb-0"
              : "border-b border-border"
        }`}
      >
        <div>
          <h2
            id={titleId}
            className={
              isAdmin
                ? "font-admin-display text-3xl font-semibold uppercase leading-none tracking-wide text-stone-100"
                : "text-lg font-semibold tracking-tight"
            }
          >
            {title}
          </h2>
          {description && (
            <p
              id={descriptionId}
              className={`mt-1 text-sm leading-6 ${
                isAdmin ? "text-stone-300 sm:text-[15px]" : "text-muted-foreground"
              }`}
            >
              {description}
            </p>
          )}
        </div>
        {(!isAdmin || isAdminForm) && (
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className={
              isAdminForm
                ? "inline-flex size-12 shrink-0 items-center justify-center border border-white/[0.18] text-stone-200 transition hover:border-white/40 hover:text-white"
                : "rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            }
          >
            <span aria-hidden="true" className="text-xl leading-none">
              ×
            </span>
          </button>
        )}
      </div>
      <div
        className={
          isAdminForm
            ? "p-0"
            : isAdmin
            ? "p-5 pt-4 sm:p-6 sm:pt-4"
            : "p-5 sm:p-6"
        }
      >
        {children}
      </div>
    </dialog>
  );
}
