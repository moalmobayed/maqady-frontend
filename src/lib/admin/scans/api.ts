import { call } from "@/lib/admin/theaters/api";
import type { GateDay, GateTheater, ScanInput, ScanResult } from "./types";

export const scansApi = {
  theaters: () => call<{ items: GateTheater[] }>("GET", "scans/theaters").then((page) => page.items),
  today: (theaterId: number) => call<GateDay>("GET", `scans/today?theaterId=${theaterId}`),
  scan: (theaterId: number, showtimeId: number | null, input: ScanInput) =>
    call<ScanResult>("POST", "scans", {
      theaterId,
      ...(showtimeId === null ? {} : { showtimeId }),
      ...input,
    }),
};

/** A typed booking code as the API reads it: `mq7q2k9x`, `MQ 7Q2K9X` → `MQ-7Q2K9X`; "" when empty. */
export function normalizeReference(raw: string): string {
  let code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.startsWith("MQ")) code = code.slice(2);
  return code ? `MQ-${code}` : "";
}
