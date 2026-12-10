"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  isAdminCreditMovieOption,
  isAdminPersonDetail,
  type AdminCreditMovieOption,
  type AdminPersonCreditInput,
  type AdminPersonDetail,
} from "./types";

export const adminPeopleKeys = {
  creditMovies: (query: string) =>
    ["admin", "people", "credit-movies", query] as const,
};

function responseMessage(body: unknown, fallback: string): string {
  return typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
    ? body.message
    : fallback;
}

async function readJson(response: Response, service: string) {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error(`The ${service} service returned an unreadable response.`);
  }
}

type UploadPersonPhotoInput = {
  personId: number;
  file: File;
  idempotencyKey: string;
};

async function putAdminPersonPhoto({
  personId,
  file,
  idempotencyKey,
}: UploadPersonPhotoInput): Promise<AdminPersonDetail> {
  const body = new FormData();
  body.append("file", file, file.name);

  const response = await fetch(
    `/api/admin/people/${encodeURIComponent(String(personId))}/photo`,
    {
      method: "PUT",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body,
    },
  );
  const result = await readJson(response, "people");

  if (!response.ok) {
    throw new Error(
      responseMessage(
        result,
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to upload this photo."
          : "We couldn't upload this photo. Please try again.",
      ),
    );
  }
  if (!isAdminPersonDetail(result) || result.id !== personId) {
    console.error("Person photo upload response did not match its contract.");
    throw new Error("The people service returned incomplete photo details.");
  }
  return result;
}

export function useUploadAdminPersonPhoto() {
  return useMutation({ mutationFn: putAdminPersonPhoto });
}

type DeletePersonPhotoInput = {
  personId: number;
  idempotencyKey: string;
};

async function deleteAdminPersonPhoto({
  personId,
  idempotencyKey,
}: DeletePersonPhotoInput): Promise<void> {
  const response = await fetch(
    `/api/admin/people/${encodeURIComponent(String(personId))}/photo`,
    {
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
    },
  );
  if (response.ok) return;

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }
  throw new Error(
    responseMessage(result, "We couldn't delete this photo. Please try again."),
  );
}

export function useDeleteAdminPersonPhoto() {
  return useMutation({ mutationFn: deleteAdminPersonPhoto });
}

type ReplacePersonCreditsInput = {
  personId: number;
  credits: AdminPersonCreditInput[];
  idempotencyKey: string;
};

async function putAdminPersonCredits({
  personId,
  credits,
  idempotencyKey,
}: ReplacePersonCreditsInput): Promise<AdminPersonDetail> {
  const response = await fetch(
    `/api/admin/people/${encodeURIComponent(String(personId))}/credits`,
    {
      method: "PUT",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ credits }),
    },
  );
  const result = await readJson(response, "people");

  if (!response.ok) {
    throw new Error(
      responseMessage(
        result,
        "We couldn't save this filmography. Please try again.",
      ),
    );
  }
  if (!isAdminPersonDetail(result) || result.id !== personId) {
    console.error("Person credits response did not match its contract.");
    throw new Error("The people service returned incomplete person details.");
  }
  return result;
}

export function useReplaceAdminPersonCredits() {
  return useMutation({ mutationFn: putAdminPersonCredits });
}

async function fetchCreditMovies(
  query: string,
  signal: AbortSignal,
): Promise<AdminCreditMovieOption[]> {
  const response = await fetch(
    `/api/admin/people/credit-movies?${new URLSearchParams({ q: query })}`,
    {
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
      signal,
    },
  );
  const result = await readJson(response, "movies");

  if (!response.ok) {
    throw new Error(
      responseMessage(result, "We couldn't search movies. Please try again."),
    );
  }
  if (
    typeof result !== "object" ||
    result === null ||
    !("items" in result) ||
    !Array.isArray(result.items) ||
    !result.items.every(isAdminCreditMovieOption)
  ) {
    throw new Error("The movies service returned an invalid page.");
  }
  return result.items;
}

/** Movie search for a new credit; idle until the query has 2+ characters. */
export function useAdminCreditMovieSearch(query: string) {
  return useQuery({
    queryKey: adminPeopleKeys.creditMovies(query),
    queryFn: ({ signal }) => fetchCreditMovies(query, signal),
    enabled: query.length >= 2,
    staleTime: 30_000,
    retry: false,
  });
}
