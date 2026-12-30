/** Success envelope returned by every route through `json()` in `src/lib/http.ts`. */
export type ApiResponse<T> = { data: T };

/** Error envelope returned by `toErrorResponse()` in `src/lib/http.ts` and by `src/proxy.ts`. */
export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    /** For VALIDATION_ERROR: `z.flattenError(error).fieldErrors` (field → messages). */
    details?: unknown;
  };
};

/** Codes of the backend that have a sentence of their own (`errors` in common.json). The others are read by their HTTP status. */
export const API_ERROR_CODES = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "INVALID_CREDENTIALS",
  "WRONG_PASSWORD",
  "TOO_MANY_REQUESTS",
  "VALIDATION_ERROR",
  "BAD_JSON",
  "CONFLICT",
  "CHANGED",
  "IN_USE",
  "LAST_ADMIN",
  "NOT_FOUND",
  "TOO_LARGE",
  "SERVER_ERROR",
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Normalised error used by the UI, whatever the transport failure. */
export type ApiErrorInfo = {
  /** HTTP status, or a transport-level marker. */
  status: number | "NETWORK" | "UNKNOWN";
  code: ApiErrorCode | "NETWORK" | "UNKNOWN";
  /** Raw backend message (French), used as a last-resort fallback. */
  message?: string;
  /** Backend field errors (VALIDATION_ERROR only). */
  fieldErrors: Record<string, string[]>;
};
