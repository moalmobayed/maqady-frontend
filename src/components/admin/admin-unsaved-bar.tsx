import { AlertCircle } from "@/components/ui/icons";

/** The bar along the bottom of an admin editor while it has unsaved changes. */
export function AdminUnsavedBar({
  title = "Unsaved changes",
  error,
  pending,
  saveLabel,
  pendingLabel = "Saving...",
  onDiscard,
  onSave,
}: {
  title?: string;
  error?: string | null;
  pending: boolean;
  saveLabel: string;
  pendingLabel?: string;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.14] bg-[#191614] px-4 py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.28)] sm:px-6 lg:left-[248px] lg:px-8"
    >
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-stone-100">
          <AlertCircle aria-hidden="true" className="size-4 text-stone-300" />
          {title}
        </p>
        {error && (
          <p role="alert" className="mt-1 max-w-2xl text-xs text-red-300">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onDiscard}
          disabled={pending}
          className="min-h-12 border border-white/[0.2] px-5 text-sm font-semibold text-stone-100 hover:border-white/40 hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="min-h-12 bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? pendingLabel : saveLabel}
        </button>
      </div>
    </div>
  );
}
