import { ZodError } from "zod";

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (resource: string) =>
  new AppError(404, "NOT_FOUND", `${resource} introuvable`);

/** A 422 about one field, in the same shape as the schema errors (see `toErrorResponse`). */
export const invalidField = (field: string, message: string) =>
  new ZodError([{ code: "custom", path: [field], message, input: undefined }]);
