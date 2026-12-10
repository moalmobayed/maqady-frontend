"use client";

import { useQuery } from "@tanstack/react-query";
import { http } from "@/lib/http/client";
import {
  isTheaterDetails,
  isTheaterShowtimes,
  isTheatersData,
  type TheaterDetails,
  type TheaterShowtimes,
  type TheatersData,
} from "./types";

export type TheaterDetailsQueryData = {
  theater: TheaterDetails;
  showtimes: TheaterShowtimes | null;
  showtimesError: string | null;
};

export const theaterKeys = {
  all: ["theaters"] as const,
  lists: () => [...theaterKeys.all, "list"] as const,
  list: () => [...theaterKeys.lists()] as const,
  details: () => [...theaterKeys.all, "detail"] as const,
  detail: (id: number) => [...theaterKeys.details(), id] as const,
};

function responseError(payload: unknown, fallback: string): string {
  return typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
    ? payload.error
    : fallback;
}

async function fetchTheaters(): Promise<TheatersData> {
  const response = await http.get<unknown>("/api/theaters", {
    validateStatus: () => true,
  });
  const payload = response.data;

  if (response.status < 200 || response.status >= 300) {
    throw new Error(
      responseError(payload, "We couldn't load the theaters. Please try again."),
    );
  }
  if (!isTheatersData(payload)) {
    throw new Error("The theater service returned invalid directory data.");
  }
  return payload;
}

async function fetchTheaterDetails(
  id: number,
): Promise<TheaterDetailsQueryData> {
  const response = await http.get<unknown>(`/api/theaters/${id}/details`, {
    validateStatus: () => true,
  });
  const payload = response.data;

  if (response.status < 200 || response.status >= 300) {
    throw new Error(
      responseError(payload, "We couldn't load the theater. Please try again."),
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("theater" in payload) ||
    !("showtimes" in payload) ||
    !("showtimesError" in payload) ||
    !isTheaterDetails(payload.theater) ||
    (payload.showtimes !== null && !isTheaterShowtimes(payload.showtimes)) ||
    (payload.showtimesError !== null &&
      typeof payload.showtimesError !== "string") ||
    payload.theater.id !== id ||
    (payload.showtimes !== null && payload.showtimes.theaterId !== id)
  ) {
    throw new Error("The theater service returned invalid detail data.");
  }

  return {
    theater: payload.theater,
    showtimes: payload.showtimes,
    showtimesError: payload.showtimesError,
  };
}

export function useTheaters(initialData?: TheatersData) {
  return useQuery({
    queryKey: theaterKeys.list(),
    queryFn: fetchTheaters,
    initialData,
    staleTime: 30_000,
  });
}

export function useTheaterDetails(
  id: number,
  initialData?: TheaterDetailsQueryData,
) {
  return useQuery({
    queryKey: theaterKeys.detail(id),
    queryFn: () => fetchTheaterDetails(id),
    initialData,
    staleTime: 30_000,
  });
}
