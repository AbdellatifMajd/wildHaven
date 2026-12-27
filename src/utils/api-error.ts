import type { ApiErrorBody, ApiErrorCode, ApiErrorInfo } from "@/types/api";

const KNOWN_CODES: readonly ApiErrorCode[] = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INVALID_CREDENTIALS",
  "VALIDATION_ERROR",
  "BAD_JSON",
  "CONFLICT",
  "IN_USE",
  "NOT_FOUND",
  "TOO_LARGE",
  "SERVER_ERROR",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function isErrorBody(value: unknown): value is ApiErrorBody {
  return isRecord(value) && isRecord(value.error) && typeof value.error.code === "string";
}

function toFieldErrors(details: unknown): Record<string, string[]> {
  if (!isRecord(details)) return {};
  const entries = Object.entries(details).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((m) => typeof m === "string"),
  );
  return Object.fromEntries(entries);
}

function codeFromStatus(status: number): ApiErrorInfo["code"] {
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 422) return "VALIDATION_ERROR";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN";
}

/**
 * Normalises an RTK Query error (`FetchBaseQueryError` or `SerializedError`)
 * into a single shape the UI can rely on.
 */
export function getApiError(error: unknown): ApiErrorInfo {
  if (!isRecord(error) || !("status" in error)) {
    return { status: "UNKNOWN", code: "UNKNOWN", fieldErrors: {} };
  }

  const { status, data } = error as { status: unknown; data?: unknown };

  if (status === "FETCH_ERROR" || status === "TIMEOUT_ERROR") {
    return { status: "NETWORK", code: "NETWORK", fieldErrors: {} };
  }

  // Non-JSON body (e.g. an HTML error page): RTK exposes the HTTP status separately.
  const httpStatus =
    typeof status === "number"
      ? status
      : typeof (error as { originalStatus?: unknown }).originalStatus === "number"
        ? (error as { originalStatus: number }).originalStatus
        : undefined;

  if (httpStatus === undefined) return { status: "UNKNOWN", code: "UNKNOWN", fieldErrors: {} };

  if (isErrorBody(data)) {
    const code = KNOWN_CODES.find((known) => known === data.error.code) ?? codeFromStatus(httpStatus);
    return {
      status: httpStatus,
      code,
      message: data.error.message,
      fieldErrors: toFieldErrors(data.error.details),
    };
  }

  return { status: httpStatus, code: codeFromStatus(httpStatus), fieldErrors: {} };
}

/** HTTP status of an RTK Query error, if any. */
export function getErrorStatus(error: unknown): number | undefined {
  const { status } = getApiError(error);
  return typeof status === "number" ? status : undefined;
}

/** Flattens backend field errors to one message per field (first message wins). */
export function firstFieldErrors(fieldErrors: Record<string, string[]>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(fieldErrors)
      .filter(([, messages]) => messages.length > 0)
      .map(([field, messages]) => [field, messages[0]]),
  );
}
