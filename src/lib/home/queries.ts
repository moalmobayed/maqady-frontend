"use client";

import { useQuery } from "@tanstack/react-query";
import { isHomeData, type HomeData } from "./types";

export const homeKeys = {
  all: ["home"] as const,
  data: () => [...homeKeys.all, "data"] as const,
};

async function fetchHomeData(): Promise<HomeData> {
  const response = await fetch("/api/home", {
    headers: { accept: "application/json" },
  });
  const payload: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "We couldn't load the Home page. Please try again.";
    throw new Error(message);
  }

  if (!isHomeData(payload)) {
    throw new Error("The cinema service returned invalid Home page data.");
  }

  return payload;
}

export function useHomeData(initialData?: HomeData) {
  return useQuery({
    queryKey: homeKeys.data(),
    queryFn: fetchHomeData,
    initialData,
    staleTime: 30_000,
  });
}
