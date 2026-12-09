import type { ImageAsset } from "@/lib/home/types";

export type OverviewRange = "today" | "7-days" | "30-days";
export type AdminOverviewPeriod = "today" | "7d" | "30d";
export type AdminTheaterFilter = "all" | number;

export type TheaterOption = {
  id: number;
  key: string;
  name: string;
  color: string;
};

export type TheaterOverview = TheaterOption & {
  revenue: number;
  tickets: number;
  occupancy: number | null;
  averageTicket: number | null;
  onlineShare: number;
  paidAtCinemaShare: number;
  change: number | null;
};

export type RevenueTrendPoint = {
  date: string;
  values: Record<string, number | null>;
};

export type AdminOverviewData = {
  theater: TheaterOption | null;
  kpis: {
    revenue: { value: number; change: number | null };
    ticketsSold: { value: number; change: number | null };
    // Null when there is nothing to divide by (no seats on sale, no tickets, no revenue).
    occupancy: { value: number | null; change: number | null };
    averageTicket: { value: number | null; change: number | null };
    counterShare: { value: number | null; change: number | null };
  };
  theaters: TheaterOverview[];
  revenueTrend: RevenueTrendPoint[];
  paymentMethods: {
    name: string;
    amount: number;
    share: number | null;
    color: string;
  }[];
  formats: { name: string; revenue: number }[];
  topMovies: {
    id: number;
    title: string;
    revenue: number;
    poster: ImageAsset | null;
  }[];
  occupancy: {
    days: string[];
    slots: string[];
    values: (number | null)[][];
  };
  tonight: {
    time: string;
    movie: string;
    theater: string;
    hall: string;
    sold: number;
  }[];
  alerts: {
    key: string;
    title: string;
    detail: string;
    tone: "warning" | "danger" | "info" | "muted";
  }[];
};

const theaterColors = [
  "#f26a24",
  "#e8e4df",
  "#e6b23c",
  "#75b5d7",
  "#bb8fce",
  "#68b984",
  "#e98282",
  "#8b9cf4",
];

const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const occupancySlots = [
  "before_15",
  "15_18",
  "18_21",
  "21_24",
  "after_midnight",
];
const occupancySlotLabels = [
  "Before 15",
  "15–18",
  "18–21",
  "21–24",
  "After midnight",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`Invalid overview response: ${path}.`);
  return value;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Invalid overview response: ${path}.`);
  return value;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new Error(`Invalid overview response: ${path}.`);
  }
  return value;
}

function number(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid overview response: ${path}.`);
  }
  return value;
}

function imageAsset(value: unknown, path: string): ImageAsset | null {
  if (value === null || value === undefined) return null;

  const item = record(value, path);
  const alt = item.alt;
  if (alt !== null && typeof alt !== "string") {
    throw new Error(`Invalid overview response: ${path}.alt.`);
  }

  return {
    alt,
    variants: array(item.variants, `${path}.variants`).map(
      (variantValue, index) => {
        const variantPath = `${path}.variants[${index}]`;
        const variant = record(variantValue, variantPath);
        const width = number(variant.width, `${variantPath}.width`);
        const height = number(variant.height, `${variantPath}.height`);
        if (
          !Number.isInteger(width) ||
          width <= 0 ||
          !Number.isInteger(height) ||
          height <= 0
        ) {
          throw new Error(`Invalid overview response: ${variantPath} dimensions.`);
        }

        return {
          name: text(variant.name, `${variantPath}.name`),
          url: text(variant.url, `${variantPath}.url`),
          width,
          height,
        };
      },
    ),
  };
}

function nullableNumber(value: unknown, path: string): number | null {
  return value === null ? null : number(value, path);
}

/** A 0–1 ratio as a percentage; null stays null (the backend sends null with nothing to divide by). */
function nullablePercent(value: unknown, path: string): number | null {
  return value === null || value === undefined ? null : number(value, path) * 100;
}

function nullableMoney(value: unknown, path: string): number | null {
  return value === null ? null : money(value, path);
}

function money(value: unknown, path: string): number {
  const currencyValue = record(value, path);
  if (text(currencyValue.currency, `${path}.currency`) !== "EGP") {
    throw new Error(`Unsupported overview currency: ${path}.`);
  }

  // The backend returns EGP in minor units.
  return number(currencyValue.amount, `${path}.amount`) / 100;
}

function dateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid overview response: revenue trend date.");
  }
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function theaterOption(value: unknown, path: string): TheaterOption {
  const item = record(value, path);
  const id = number(item.id, `${path}.id`);
  return {
    id,
    key: String(id),
    name: text(item.name, `${path}.name`),
    color: theaterColors[Math.abs(Math.trunc(id) - 1) % theaterColors.length],
  };
}

export function mapAdminOverviewResponse(value: unknown): AdminOverviewData {
  const response = record(value, "root");
  const kpis = record(response.kpis, "kpis");
  const revenueKpi = record(kpis.revenue, "kpis.revenue");
  const ticketsKpi = record(kpis.ticketsSold, "kpis.ticketsSold");
  const occupancyKpi = record(kpis.occupancy, "kpis.occupancy");
  const averageTicketKpi = record(kpis.averageTicket, "kpis.averageTicket");
  const counterShareKpi = record(kpis.counterShare, "kpis.counterShare");

  const theaters = array(response.byTheater, "byTheater").map(
    (value, index): TheaterOverview => {
      const path = `byTheater[${index}]`;
      const item = record(value, path);
      const theater = theaterOption(item.theater, `${path}.theater`);
      const revenue = money(item.revenue, `${path}.revenue`);
      const onlineRevenue = money(item.online, `${path}.online`);
      const counterRevenue = money(item.counter, `${path}.counter`);
      return {
        ...theater,
        revenue,
        tickets: number(item.ticketsSold, `${path}.ticketsSold`),
        occupancy: nullablePercent(item.occupancy, `${path}.occupancy`),
        averageTicket: nullableMoney(
          item.averageTicket,
          `${path}.averageTicket`,
        ),
        onlineShare: revenue > 0 ? (onlineRevenue / revenue) * 100 : 0,
        paidAtCinemaShare:
          revenue > 0 ? (counterRevenue / revenue) * 100 : 0,
        change: nullableNumber(item.change, `${path}.change`),
      };
    },
  );

  const theater = response.theater === null
    ? null
    : theaterOption(response.theater, "theater");

  const trend = record(response.revenueTrend, "revenueTrend");
  const trendDates = array(trend.totals, "revenueTrend.totals").map(
    (value, index) => {
      const item = record(value, `revenueTrend.totals[${index}]`);
      return text(item.cinemaDate, `revenueTrend.totals[${index}].cinemaDate`);
    },
  );
  const trendValues = new Map<string, Record<string, number | null>>();
  for (const date of trendDates) trendValues.set(date, {});

  array(trend.theaters, "revenueTrend.theaters").forEach((value, index) => {
    const path = `revenueTrend.theaters[${index}]`;
    const item = record(value, path);
    const seriesTheater = theaterOption(item.theater, `${path}.theater`);
    array(item.points, `${path}.points`).forEach((pointValue, pointIndex) => {
      const pointPath = `${path}.points[${pointIndex}]`;
      const point = record(pointValue, pointPath);
      const date = text(point.cinemaDate, `${pointPath}.cinemaDate`);
      const values = trendValues.get(date) ?? {};
      values[String(seriesTheater.id)] =
        money(point.revenue, `${pointPath}.revenue`) / 1000;
      trendValues.set(date, values);
    });
  });

  const paymentColors: Record<string, string> = {
    card: "#f26a24",
    wallet: "#e8e4df",
    cash: "#e6b23c",
    card_terminal: "#75b5d7",
  };
  const paymentMethods = array(response.paymentMethods, "paymentMethods").map(
    (value, index) => {
      const path = `paymentMethods[${index}]`;
      const item = record(value, path);
      const method = text(item.method, `${path}.method`);
      return {
        name: method.replace(/_/g, " ").replace(/\b\w/g, (letter) =>
          letter.toUpperCase(),
        ),
        amount: money(item.amount, `${path}.amount`),
        share: nullablePercent(item.share, `${path}.share`),
        color: paymentColors[method] ?? theaterColors[index % theaterColors.length],
      };
    },
  );

  const formats = array(response.byFormat, "byFormat").map((value, index) => {
    const path = `byFormat[${index}]`;
    const item = record(value, path);
    const format = text(item.format, `${path}.format`);
    return {
      name: format.toUpperCase(),
      revenue: money(item.revenue, `${path}.revenue`),
    };
  });

  const topMovies = array(response.topMovies, "topMovies").map(
    (value, index) => {
      const path = `topMovies[${index}]`;
      const item = record(value, path);
      const movie = record(item.movie, `${path}.movie`);
      const title = text(movie.name, `${path}.movie.name`);
      return {
        id: number(movie.id, `${path}.movie.id`),
        title,
        revenue: money(item.revenue, `${path}.revenue`),
        poster: imageAsset(item.poster, `${path}.poster`),
      };
    },
  );

  const occupancyValues: (number | null)[][] = Array.from(
    { length: weekdayLabels.length },
    () => Array.from({ length: occupancySlots.length }, () => null),
  );
  array(response.heatmap, "heatmap").forEach((value, index) => {
    const path = `heatmap[${index}]`;
    const item = record(value, path);
    const weekday = number(item.weekday, `${path}.weekday`);
    const slot = text(item.slot, `${path}.slot`);
    const rowIndex = weekday - 1;
    const columnIndex = occupancySlots.indexOf(slot);
    if (
      !Number.isInteger(weekday) ||
      rowIndex < 0 ||
      rowIndex >= weekdayLabels.length ||
      columnIndex < 0
    ) {
      throw new Error(`Invalid overview response: ${path} coordinates.`);
    }

    occupancyValues[rowIndex][columnIndex] =
      item.occupancy === null
        ? null
        : number(item.occupancy, `${path}.occupancy`) * 100;
  });

  const serverTime = new Date(text(response.serverTime, "serverTime")).getTime();
  if (!Number.isFinite(serverTime)) {
    throw new Error("Invalid overview response: serverTime.");
  }
  const timeFormatter = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Africa/Cairo",
  });
  const tonight = array(
    record(response.tonight, "tonight").items,
    "tonight.items",
  )
    .map((value, index) => {
      const path = `tonight.items[${index}]`;
      const item = record(value, path);
      const startsAt = text(item.startsAt, `${path}.startsAt`);
      const endsAt = text(item.endsAt, `${path}.endsAt`);
      const startTime = new Date(startsAt).getTime();
      const endTime = new Date(endsAt).getTime();
      if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
        throw new Error(`Invalid overview response: ${path} showtime dates.`);
      }
      const movie = record(item.movie, `${path}.movie`);
      const itemTheater = record(item.theater, `${path}.theater`);
      const hall = record(item.hall, `${path}.hall`);
      return {
        startsAt: startTime,
        endsAt: endTime,
        time: timeFormatter.format(startTime),
        movie: text(movie.name, `${path}.movie.name`),
        theater: text(itemTheater.name, `${path}.theater.name`),
        hall: text(hall.name, `${path}.hall.name`),
        sold: number(item.soldShare, `${path}.soldShare`) * 100,
      };
    })
    .filter((item) => Number.isFinite(item.startsAt) && item.endsAt > serverTime)
    .sort((first, second) => first.startsAt - second.startsAt)
    .slice(0, 6)
    .map(({ time, movie, theater, hall, sold }) => ({
      time,
      movie,
      theater,
      hall,
      sold,
    }));

  const alerts = array(response.needsAttention, "needsAttention").map(
    (value, index) => {
      const path = `needsAttention[${index}]`;
      const item = record(value, path);
      const kind = text(item.kind, `${path}.kind`);
      const lowSales = isRecord(item.lowSales) ? item.lowSales : null;
      const hallGap = isRecord(item.hallGap) ? item.hallGap : null;
      let detail = "Review this operational alert.";
      if (lowSales) {
        const lowSalesTheater = record(lowSales.theater, `${path}.lowSales.theater`);
        detail = `${number(lowSales.showtimeCount, `${path}.lowSales.showtimeCount`)} showtimes · ${text(lowSalesTheater.name, `${path}.lowSales.theater.name`)}`;
      } else if (hallGap) {
        const gapTheater = record(hallGap.theater, `${path}.hallGap.theater`);
        detail = `${number(hallGap.hallCount, `${path}.hallGap.hallCount`)} halls · ${text(gapTheater.name, `${path}.hallGap.theater.name`)}`;
      }

      return {
        key: text(item.key, `${path}.key`),
        title: text(item.title, `${path}.title`),
        detail,
        tone: kind === "low_sales"
          ? "warning" as const
          : kind.includes("payment")
            ? "danger" as const
            : kind === "hall_gap"
              ? "info" as const
              : "muted" as const,
      };
    },
  );

  return {
    theater,
    kpis: {
      revenue: {
        value: money(revenueKpi.value, "kpis.revenue.value"),
        change: nullableNumber(revenueKpi.change, "kpis.revenue.change"),
      },
      ticketsSold: {
        value: number(ticketsKpi.value, "kpis.ticketsSold.value"),
        change: nullableNumber(ticketsKpi.change, "kpis.ticketsSold.change"),
      },
      occupancy: {
        value: nullablePercent(occupancyKpi.value, "kpis.occupancy.value"),
        change: nullableNumber(occupancyKpi.change, "kpis.occupancy.change"),
      },
      averageTicket: {
        value: nullableMoney(averageTicketKpi.value, "kpis.averageTicket.value"),
        change: nullableNumber(
          averageTicketKpi.change,
          "kpis.averageTicket.change",
        ),
      },
      counterShare: {
        value: nullablePercent(counterShareKpi.value, "kpis.counterShare.value"),
        change: nullableNumber(
          counterShareKpi.change,
          "kpis.counterShare.change",
        ),
      },
    },
    theaters,
    revenueTrend: trendDates
      .slice()
      .sort()
      .map((date) => ({
        date: dateLabel(date),
        values: trendValues.get(date) ?? {},
      })),
    paymentMethods,
    formats,
    topMovies,
    occupancy: {
      days: weekdayLabels,
      slots: occupancySlotLabels,
      values: occupancyValues,
    },
    tonight,
    alerts,
  };
}

export function isAdminOverviewData(value: unknown): value is AdminOverviewData {
  const isFiniteNumber = (item: unknown): item is number =>
    typeof item === "number" && Number.isFinite(item);
  const isNullableNumber = (item: unknown): item is number | null =>
    item === null || isFiniteNumber(item);
  const hasTheaterOptionShape = (item: unknown): boolean =>
    isRecord(item) &&
    typeof item.id === "number" &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    typeof item.key === "string" &&
    typeof item.name === "string" &&
    typeof item.color === "string";
  const isImage = (item: unknown): item is ImageAsset | null =>
    item === null ||
    (isRecord(item) &&
      (item.alt === null || typeof item.alt === "string") &&
      Array.isArray(item.variants) &&
      item.variants.every(
        (variant) =>
          isRecord(variant) &&
          typeof variant.name === "string" &&
          typeof variant.url === "string" &&
          typeof variant.width === "number" &&
          Number.isSafeInteger(variant.width) &&
          variant.width > 0 &&
          typeof variant.height === "number" &&
          Number.isSafeInteger(variant.height) &&
          variant.height > 0,
      ));

  if (
    !isRecord(value) ||
    !(value.theater === null || hasTheaterOptionShape(value.theater))
  ) {
    return false;
  }

  const kpis = value.kpis;
  if (!isRecord(kpis)) return false;
  const validKpi = (
    item: unknown,
    metric: "required" | "nullable",
  ): boolean => {
    if (!isRecord(item)) return false;
    const validValue =
      metric === "required"
        ? isFiniteNumber(item.value)
        : isNullableNumber(item.value);
    return validValue && isNullableNumber(item.change);
  };
  if (
    !validKpi(kpis.revenue, "required") ||
    !validKpi(kpis.ticketsSold, "required") ||
    !validKpi(kpis.occupancy, "nullable") ||
    !validKpi(kpis.averageTicket, "nullable") ||
    !validKpi(kpis.counterShare, "nullable")
  ) {
    return false;
  }

  if (
    !Array.isArray(value.theaters) ||
    !value.theaters.every(
      (item) =>
        isRecord(item) &&
        hasTheaterOptionShape(item) &&
        isFiniteNumber(item.revenue) &&
        isFiniteNumber(item.tickets) &&
        isNullableNumber(item.occupancy) &&
        isNullableNumber(item.averageTicket) &&
        isFiniteNumber(item.onlineShare) &&
        isFiniteNumber(item.paidAtCinemaShare) &&
        isNullableNumber(item.change),
    ) ||
    !Array.isArray(value.revenueTrend) ||
    !value.revenueTrend.every(
      (item) =>
        isRecord(item) &&
        typeof item.date === "string" &&
        isRecord(item.values) &&
        Object.values(item.values).every(isNullableNumber),
    ) ||
    !Array.isArray(value.paymentMethods) ||
    !value.paymentMethods.every(
      (item) =>
        isRecord(item) &&
        typeof item.name === "string" &&
        isFiniteNumber(item.amount) &&
        isNullableNumber(item.share) &&
        typeof item.color === "string",
    ) ||
    !Array.isArray(value.formats) ||
    !value.formats.every(
      (item) =>
        isRecord(item) &&
        typeof item.name === "string" &&
        isFiniteNumber(item.revenue),
    ) ||
    !Array.isArray(value.topMovies) ||
    !value.topMovies.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "number" &&
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.title === "string" &&
        isFiniteNumber(item.revenue) &&
        isImage(item.poster),
    )
  ) {
    return false;
  }

  const occupancy = value.occupancy;
  if (!isRecord(occupancy)) return false;
  const days = occupancy.days;
  const slots = occupancy.slots;
  const values = occupancy.values;
  if (
    !Array.isArray(days) ||
    !days.every((day) => typeof day === "string") ||
    !Array.isArray(slots) ||
    !slots.every((slot) => typeof slot === "string") ||
    !Array.isArray(values) ||
    values.length !== days.length ||
    !values.every(
      (row) =>
        Array.isArray(row) &&
        row.length === slots.length &&
        row.every(isNullableNumber),
    ) ||
    !Array.isArray(value.tonight) ||
    !value.tonight.every(
      (item) =>
        isRecord(item) &&
        typeof item.time === "string" &&
        typeof item.movie === "string" &&
        typeof item.theater === "string" &&
        typeof item.hall === "string" &&
        isFiniteNumber(item.sold),
    ) ||
    !Array.isArray(value.alerts) ||
    !value.alerts.every(
      (item) =>
        isRecord(item) &&
        typeof item.key === "string" &&
        typeof item.title === "string" &&
        typeof item.detail === "string" &&
        (item.tone === "warning" ||
          item.tone === "danger" ||
          item.tone === "info" ||
          item.tone === "muted"),
    )
  ) {
    return false;
  }

  return true;
}
