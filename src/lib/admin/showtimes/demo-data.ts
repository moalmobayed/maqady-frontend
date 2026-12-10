export type AdminShowtime = {
  id: string;
  movieId: string;
  movie: string;
  runtimeMinutes: number;
  hallId: number;
  hall: string;
  startsAt: string;
  endsAt: string;
  soldPercent: number;
  seatCapacity?: number;
  seatsSold?: number;
  status?: string;
};

export const demoShowtimeWeek = [
  "2026-10-15",
  "2026-10-16",
  "2026-10-17",
  "2026-10-18",
  "2026-10-19",
  "2026-10-20",
  "2026-10-21",
] as const;

export const demoTheaters = [
  "VOX City Centre Almaza",
] as const;

export const demoMovies = [
  { id: "mahmoud", title: "Mahmoud El Tany", runtimeMinutes: 150 },
  { id: "matloub", title: "Matloub Aaeleyan", runtimeMinutes: 135 },
  { id: "wala", title: "Wala Kan Ala El-Bal", runtimeMinutes: 105 },
  { id: "naseeb", title: "Naseeb", runtimeMinutes: 135 },
  { id: "kira", title: "Kira & El Gin", runtimeMinutes: 175 },
  { id: "passage", title: "The Passage", runtimeMinutes: 150 },
  { id: "knight", title: "The Knight and the Princess", runtimeMinutes: 95 },
  { id: "blue", title: "The Blue Elephant 2", runtimeMinutes: 130 },
  { id: "welad", title: "Welad Rizk 3", runtimeMinutes: 125 },
  { id: "clash", title: "Clash", runtimeMinutes: 97 },
  { id: "hepta", title: "Hepta: The Last Lecture", runtimeMinutes: 112 },
  { id: "sheikh", title: "Sheikh Jackson", runtimeMinutes: 93 },
] as const;

export const demoHalls = [
  { id: 1, name: "Hall 1", capacity: 210 },
  { id: 2, name: "Hall 2", capacity: 134 },
  { id: 3, name: "Hall 3", capacity: 186 },
  { id: 4, name: "Hall 4", capacity: 92 },
  { id: 5, name: "Hall 5", capacity: 294 },
  { id: 6, name: "Hall 6", capacity: 76 },
  { id: 72, name: "Hall 9", capacity: 192 },
  { id: 73, name: "Hall 10", capacity: 192 },
] as const;

const referenceShowtimes: Omit<AdminShowtime, "id">[] = [
  { movieId: "kira", movie: "Kira & El Gin", runtimeMinutes: 175, hallId: 2, hall: "Hall 2", startsAt: "13:00", endsAt: "15:55", soldPercent: 5 },
  { movieId: "passage", movie: "The Passage", runtimeMinutes: 150, hallId: 1, hall: "Hall 1", startsAt: "14:30", endsAt: "17:00", soldPercent: 16 },
  { movieId: "knight", movie: "The Knight and the Princess", runtimeMinutes: 95, hallId: 2, hall: "Hall 2", startsAt: "16:00", endsAt: "17:35", soldPercent: 23 },
  { movieId: "kira", movie: "Kira & El Gin", runtimeMinutes: 175, hallId: 3, hall: "Hall 3", startsAt: "16:15", endsAt: "19:10", soldPercent: 8 },
  { movieId: "passage", movie: "The Passage", runtimeMinutes: 150, hallId: 1, hall: "Hall 1", startsAt: "17:45", endsAt: "20:15", soldPercent: 17 },
  { movieId: "welad", movie: "Welad Rizk 3", runtimeMinutes: 125, hallId: 5, hall: "Hall 5", startsAt: "18:00", endsAt: "20:05", soldPercent: 16 },
  { movieId: "knight", movie: "The Knight and the Princess", runtimeMinutes: 95, hallId: 2, hall: "Hall 2", startsAt: "18:20", endsAt: "19:55", soldPercent: 38 },
  { movieId: "sheikh", movie: "Sheikh Jackson", runtimeMinutes: 93, hallId: 6, hall: "Hall 6", startsAt: "19:00", endsAt: "20:33", soldPercent: 5 },
  { movieId: "kira", movie: "Kira & El Gin", runtimeMinutes: 175, hallId: 3, hall: "Hall 3", startsAt: "19:30", endsAt: "22:25", soldPercent: 27 },
  { movieId: "passage", movie: "The Passage", runtimeMinutes: 150, hallId: 4, hall: "Hall 4", startsAt: "20:30", endsAt: "23:00", soldPercent: 16 },
  { movieId: "kira", movie: "Kira & El Gin", runtimeMinutes: 175, hallId: 1, hall: "Hall 1", startsAt: "21:00", endsAt: "23:55", soldPercent: 5 },
  { movieId: "welad", movie: "Welad Rizk 3", runtimeMinutes: 125, hallId: 5, hall: "Hall 5", startsAt: "21:15", endsAt: "23:20", soldPercent: 5 },
  { movieId: "kira", movie: "Kira & El Gin", runtimeMinutes: 175, hallId: 2, hall: "Hall 2", startsAt: "22:45", endsAt: "01:40", soldPercent: 5 },
  { movieId: "hepta", movie: "Hepta: The Last Lecture", runtimeMinutes: 112, hallId: 6, hall: "Hall 6", startsAt: "23:30", endsAt: "01:22", soldPercent: 5 },
];

function isSaturday(date: string) {
  return date === "2026-10-17";
}

export function getDemoShowtimes(date: string): AdminShowtime[] {
  return referenceShowtimes
    .filter((showtime) => !(isSaturday(date) && showtime.hallId === 4))
    .map((showtime, index) => ({
      ...showtime,
      id: `${date}-${index + 1}`,
    }));
}

export function showtimeCount(date: string) {
  return getDemoShowtimes(date).length;
}

export function formatDemoDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${date}T12:00:00.000Z`));
}

export function minutesAfterMidnight(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes} min`;
}

export function hasDemoConflict({
  hallId,
  date,
  startTime,
  runtimeMinutes,
}: {
  hallId: number;
  date: string;
  startTime: string;
  runtimeMinutes: number;
}) {
  const start = minutesAfterMidnight(startTime);
  const endWithCleaning = start + runtimeMinutes + 20;

  return getDemoShowtimes(date).some((showtime) => {
    if (showtime.hallId !== hallId) return false;
    const existingStart = minutesAfterMidnight(showtime.startsAt);
    const existingEnd =
      minutesAfterMidnight(showtime.endsAt) +
      (showtime.endsAt < showtime.startsAt ? 24 * 60 : 0) +
      20;
    return start < existingEnd && endWithCleaning > existingStart;
  });
}
