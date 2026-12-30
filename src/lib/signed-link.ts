import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { secret } from "./auth/jwt";

/**
 * Personal links without an account: `<id>.<signature>`. The signature is made again from the
 * server's secret on each read, so a link is never stored. A new JWT_SECRET therefore cancels every
 * link already sent. Server only.
 */

/** What a link gives access to. Each use has its own key: a link can never pass for another one, nor for a session. */
export type LinkUse = "review";

const keyOf = (use: LinkUse) => Buffer.from(hkdfSync("sha256", secret(), "", `wildhaven/${use}`, 32));
const signatureOf = (use: LinkUse, id: string) => createHmac("sha256", keyOf(use)).update(id).digest("base64url");

/** An id made by the database (cuid). */
const ID = /^[a-z0-9]{20,40}$/;

export const signedToken = (use: LinkUse, id: string) => `${id}.${signatureOf(use, id)}`;

/** The id of a token, or null when it was not signed here for this use. Reads no database. */
export function readSignedToken(use: LinkUse, token: string) {
  const [id, signature = "", ...rest] = token.split(".");
  if (rest.length > 0 || !ID.test(id)) return null;
  const expected = Buffer.from(signatureOf(use, id));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}
