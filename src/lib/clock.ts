/** Turns a 24-hour "HH:MM" (or an ISO string holding "THH:MM") into "1:05 PM". Unrecognised input is returned as is. */
export function clock12(value: string): string {
  const match = /(?:^|T)(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return value;
  const hours = Number(match[1]);
  if (!Number.isInteger(hours) || hours > 23) return value;
  const period = hours < 12 ? "AM" : "PM";
  return `${hours % 12 || 12}:${match[2]} ${period}`;
}
