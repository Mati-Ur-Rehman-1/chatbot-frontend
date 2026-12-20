import { queryOptions } from "@tanstack/react-query";
import { api, ApiError } from "./api";

/** Client errors (4xx) won't succeed on retry; only retry network and server failures. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

export const settingsQuery = queryOptions({
  queryKey: ["company", "settings"],
  queryFn: api.getSettings,
  retry: shouldRetry,
});

export const documentsQuery = queryOptions({
  queryKey: ["kb", "documents"],
  queryFn: api.listDocuments,
  retry: shouldRetry,
});

export const companiesQuery = queryOptions({
  queryKey: ["admin", "companies"],
  queryFn: api.listCompanies,
  retry: shouldRetry,
});

export type DocumentState = "ready" | "failed" | "working";

/** The API returns free-form status text; group it into what the UI shows. */
export function documentState(status: string): DocumentState {
  const value = status.toLowerCase();
  if (/(ready|complete|processed|done|success|indexed)/.test(value)) return "ready";
  if (/(fail|error)/.test(value)) return "failed";
  return "working";
}
