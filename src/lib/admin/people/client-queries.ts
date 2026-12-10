"use client";

import type { AxiosRequestConfig } from "axios";
import { http } from "@/lib/http/client";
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

/** A same-origin call that resolves for every HTTP status, as `fetch` did; only a network failure throws. */
async function sendRequest(config: AxiosRequestConfig) {
  const response = await http.request<unknown>({
    ...config,
    validateStatus: () => true,
  });
  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    data: response.data,
  };
}

/** The parsed JSON body; throws when the body was empty or not JSON, as `Response.json()` did. */
function jsonBody(response: { data: unknown }): unknown {
  if (typeof response.data === "string") {
    throw new Error("The response body is not JSON.");
  }
  return response.data;
}

function responseMessage(body: unknown, fallback: string): string {
  return typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof body.message === "string"
    ? body.message
    : fallback;
}

function readJson(response: { data: unknown }, service: string) {
  try {
    return jsonBody(response);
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

  const response = await sendRequest({
    url: `/api/admin/people/${encodeURIComponent(String(personId))}/photo`,
    method: "PUT",
    headers: { "Idempotency-Key": idempotencyKey },
    data: body,
  });
  const result = readJson(response, "people");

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
  const response = await sendRequest({
    url: `/api/admin/people/${encodeURIComponent(String(personId))}/photo`,
    method: "DELETE",
    headers: { "Idempotency-Key": idempotencyKey },
  });
  if (response.ok) return;

  let result: unknown = null;
  try {
    result = jsonBody(response);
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
  const response = await sendRequest({
    url: `/api/admin/people/${encodeURIComponent(String(personId))}/credits`,
    method: "PUT",
    headers: { "Idempotency-Key": idempotencyKey },
    data: { credits },
  });
  const result = readJson(response, "people");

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
  const response = await sendRequest({
    url: `/api/admin/people/credit-movies?${new URLSearchParams({ q: query })}`,
    signal,
  });
  const result = readJson(response, "movies");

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
