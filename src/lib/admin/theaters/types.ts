/** The shapes the admin theater and hall routes answer (contracts/openapi.yaml). */

export type Money = { amount: number; currency: string };
export type TheaterStatus = "draft" | "active" | "sales_paused";
export type HallStatus = "draft" | "active" | "retired";
export type Zone = "front" | "middle" | "back";
export type SeatMarkKind = "wheelchair" | "no_seat";

export const FACILITIES = [
  "wheelchair_access",
  "free_parking",
  "valet_parking",
  "street_parking",
  "cafe_bar",
  "food_court",
  "kids_room",
  "prayer_room",
] as const;
export type Facility = (typeof FACILITIES)[number];

export const HALL_FORMATS = [
  "standard",
  "vip",
  "imax",
  "dolby_atmos",
  "4dx",
  "screenx",
  "max",
] as const;
export type HallFormat = (typeof HALL_FORMATS)[number];

export type ImageVariant = { name: string; url: string; width: number; height: number };
/** The contract's `Image`: alt text and the same picture in web sizes, smallest first. */
export type Image = { alt: string | null; variants: ImageVariant[] };
export type Phone = { label: string; number: string };
export type OpenState = { isOpen: boolean; closesAt: string | null; nextOpensAt: string | null };

export type TodayHours = {
  cinemaDate: string;
  closed: boolean;
  opens: string | null;
  closes: string | null;
  closesNextDay: boolean;
  specialDateLabel: string | null;
};

export type TheaterListItem = {
  id: number;
  slug: string;
  name: string;
  status: TheaterStatus;
  address: string;
  district: string;
  city: string;
  cover: Image | null;
  mainPhone: Phone | null;
  openState: OpenState;
  today: TodayHours;
  hallCount: number;
  seatCount: number;
  updatedAt: string;
};

export type Page<T> = { items: T[]; nextCursor: string | null; total?: number };

export type DayHours = {
  weekday: number;
  closed: boolean;
  opens: string | null;
  closes: string | null;
  closesNextDay: boolean;
};

export type SpecialDate = {
  id: number;
  cinemaDate: string;
  label: string;
  closed: boolean;
  opens: string | null;
  closes: string | null;
  closesNextDay: boolean;
};

export type ZonePrices = { front: Money; middle: Money; back: Money };

export type Theater = {
  id: number;
  slug: string;
  name: string;
  status: TheaterStatus;
  address: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  transitInfo: string | null;
  parkingInfo: string | null;
  email: string | null;
  showContactsPublic: boolean;
  postalCode: string | null;
  whatsapp: string | null;
  phones: Phone[];
  facilities: Facility[];
  hours: DayHours[];
  specialDates: SpecialDate[];
  defaultPrices: ZonePrices | null;
  cover: Image | null;
  openState: OpenState;
  publishBlockers: string[];
  createdAt: string;
  updatedAt: string;
};

export type ZoneSeatCounts = { front: number; middle: number; back: number };

export type Hall = {
  id: number;
  theaterId: number;
  name: string;
  status: HallStatus;
  format: HallFormat;
  screenWidthMeters: number | null;
  screenHeightMeters: number | null;
  rowCount: number;
  seatsPerRow: number;
  seatCount: number;
  wheelchairCount: number;
  zoneSeatCounts: ZoneSeatCounts;
  deletable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SeatMark = { rowLabel: string; seatNumber: number; kind: SeatMarkKind };

export type HallLayout = {
  hallId: number;
  rowCount: number;
  seatsPerRow: number;
  aisleAfter: number[];
  rows: { label: string; zone: Zone }[];
  seatMarks: SeatMark[];
  seatCount: number;
  wheelchairCount: number;
  zoneSeatCounts: ZoneSeatCounts;
  updatedAt: string;
};

type Kpi<T> = { value: T; previous: T; change: number | null };

export type SalesFigures = {
  revenue: Money;
  ticketsSold: number;
  seatsOnSale: number;
  occupancy: number | null;
  showtimeCount: number;
};

/** The parts of `GET /admin/overview` the theater pages read. */
export type TheaterOverview = {
  kpis: {
    revenue: Kpi<Money>;
    ticketsSold: Kpi<number>;
    occupancy: Kpi<number | null>;
  };
  byTheater: (SalesFigures & { theater: { id: number; name: string } })[];
  byHall: (SalesFigures & { hall: { id: number; name: string } })[] | null;
};
