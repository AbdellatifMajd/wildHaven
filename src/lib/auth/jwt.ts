import { Role } from "@prisma/client";
import { SignJWT, jwtVerify } from "jose";

export type { Role } from "@prisma/client";
export type TokenPayload = { sub: string; role: Role };

export const TOKEN_TTL = 60 * 60 * 24; // 1 jour, en secondes

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET manquant dans .env");
  return new TextEncoder().encode(value);
}

export function signToken({ sub, role }: TokenPayload) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL}s`)
    .sign(secret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return { sub: payload.sub as string, role: payload.role as Role };
  } catch {
    return null; // expiré, modifié ou invalide
  }
}