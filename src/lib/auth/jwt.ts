import { Role } from "@prisma/client";
import { SignJWT, jwtVerify } from "jose";

export type { Role } from "@prisma/client";
/** `version`: User.sessionVersion when the session started. */
export type TokenPayload = { sub: string; role: Role; version: number };

export const TOKEN_TTL = 60 * 60 * 24; // 1 jour, en secondes

/** Of the server: it signs the sessions, and the personal links (../signed-link.ts). */
export function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET manquant ou trop court (32 caractères au minimum) dans .env");
  return new TextEncoder().encode(value);
}

export function signToken({ sub, role, version }: TokenPayload) {
  return new SignJWT({ role, version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL}s`)
    .sign(secret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], requiredClaims: ["sub", "exp"] });
    return { sub: payload.sub as string, role: payload.role as Role, version: Number(payload.version) };
  } catch {
    return null; // expiré, modifié ou invalide
  }
}