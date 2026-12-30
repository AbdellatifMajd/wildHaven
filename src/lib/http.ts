import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError, z } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "./errors";

type RouteHandler<C> = (req: Request, ctx: C) => Promise<Response>;

export const json = (data: unknown, status = 200) =>
  NextResponse.json({ data }, { status });

const fail = (
  status: number,
  code: string,
  message: string,
  details?: unknown
) => NextResponse.json({ error: { code, message, details } }, { status });

function toErrorResponse(error: unknown) {
  if (error instanceof AppError)
    return fail(error.status, error.code, error.message);

  if (error instanceof ZodError)
    return fail(
      422,
      "VALIDATION_ERROR",
      "Données invalides",
      z.flattenError(error).fieldErrors
    );

  if (error instanceof SyntaxError)
    return fail(400, "BAD_JSON", "JSON invalide");

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      // A value longer than its column: the schemas should say so first.
      case "P2000":
        return fail(422, "VALIDATION_ERROR", "Valeur trop longue");

      case "P2002":
        return fail(409, "CONFLICT", "Cette valeur existe déjà");

      case "P2003":
        return fail(409, "IN_USE", "Contrainte de relation non respectée");

      case "P2025":
        return fail(404, "NOT_FOUND", "Ressource introuvable");
    }
  }

  console.error(error);
  return fail(500, "SERVER_ERROR", "Erreur serveur");
}

export const handler =
  <C>(fn: RouteHandler<C>): RouteHandler<C> =>
  async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      // Next.js stops a handler with errors of its own (connection(), redirect()…).
      unstable_rethrow(error);
      return toErrorResponse(error);
    }
  };

export const searchParams = (req: Request) =>
  Object.fromEntries(new URL(req.url).searchParams);

export const isMultipart = (req: Request) =>
  req.headers.get("content-type")?.startsWith("multipart/form-data") ?? false;

/**
 * Body of a multipart request. Next.js cuts the bodies that go through src/proxy.ts at
 * 10 MB, which makes them unreadable: say so instead of answering a server error.
 */
export async function readForm(req: Request) {
  try {
    return await req.formData();
  } catch {
    throw new AppError(413, "TOO_LARGE", "Formulaire illisible ou trop volumineux (10 Mo au maximum)");
  }
}
