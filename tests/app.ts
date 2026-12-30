import assert from "node:assert/strict";
import http from "node:http";
import { setTimeout as wait } from "node:timers/promises";

/** A small client of the running application, for the tests that go through the real server. */

const SITE = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
const ADMIN = new URL(process.env.ADMIN_URL || SITE);

// These tests create, publish and delete: never on a site that is online.
for (const { hostname } of [SITE, ADMIN]) {
  assert.match(hostname, /^(.+\.)?localhost$/, `${hostname}: these tests only run on this computer (see .env)`);
}

export type Answer = { status: number; headers: http.IncomingHttpHeaders; body: Buffer; text: string };
type Options = { headers?: Record<string, string>; body?: unknown };

/** Not `fetch`: some systems do not know admin.localhost, so the host is only named in the request. */
async function request(base: URL, method: string, path: string, { headers = {}, body }: Options = {}): Promise<Answer> {
  const encoded = body instanceof FormData ? new Response(body) : body === undefined ? null : Response.json(body);
  const payload = encoded && Buffer.from(await encoded.arrayBuffer());
  const type = encoded?.headers.get("content-type");
  return new Promise((resolve, reject) => {
    const sent = http.request(
      {
        host: "127.0.0.1",
        port: base.port || 80,
        method,
        path,
        timeout: 60_000,
        headers: { host: base.host, ...(payload && type && { "content-type": type, "content-length": payload.length }), ...headers },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          const content = Buffer.concat(chunks);
          resolve({ status: response.statusCode ?? 0, headers: response.headers, body: content, text: content.toString("utf8") });
        });
      },
    );
    sent.on("timeout", () => sent.destroy(new Error(`${method} ${path}: no answer`)));
    sent.on("error", reject);
    sent.end(payload);
  });
}

/** What a visitor does. */
export const visit = (path: string, headers?: Record<string, string>) => request(SITE, "GET", path, { headers });
export const send = (path: string, body: unknown, origin = SITE.origin) => request(SITE, "POST", path, { body, headers: { origin } });

/** What somebody of the team does, once signed in. */
export async function signIn() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  const signedIn = await request(ADMIN, "POST", "/api/auth/login", { body: { email, password }, headers: { origin: ADMIN.origin } });
  assert.equal(signedIn.status, 200, `Sign-in refused: ${signedIn.text}`);
  const cookie = (signedIn.headers["set-cookie"] ?? []).map((value) => value.split(";")[0]).join("; ");

  return async (method: string, path: string, body?: unknown) => {
    const answer = await request(ADMIN, method, `/api/admin${path}`, { body, headers: { cookie, origin: ADMIN.origin } });
    // Next.js dates a change with one clock and reads it with another, a few milliseconds apart: nobody looks that soon.
    if (method !== "GET") await wait(100);
    const { data, error } = JSON.parse(answer.text) as { data?: never; error?: { code: string; details?: unknown } };
    return { status: answer.status, data: data as unknown, error };
  };
}

export const siteAddress = (path: string) => `${SITE.origin}${path}`;
