/** Cinema dates (`YYYY-MM-DD`): a cinema day runs from 06:00 to 06:00 Cairo time. */
const CAIRO = "Africa/Cairo";
const DAY_STARTS_AT_HOUR = 6;

/** Adds whole days to a `YYYY-MM-DD` date (negative to go back). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

/** Today's cinema date in Cairo; before 06:00 it is still yesterday's. */
export function cinemaToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  return Number(part("hour")) < DAY_STARTS_AT_HOUR ? addDays(date, -1) : date;
}
