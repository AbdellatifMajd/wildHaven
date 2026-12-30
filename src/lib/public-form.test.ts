import assert from "node:assert/strict";
import { test } from "node:test";

test("without the address of the site, a form must come from the host asked for", async () => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
  const { isFromSite } = await import("./public-form");
  const from = (origin?: string) =>
    isFromSite(new Request("http://localhost:3000/api/bookings", { headers: { host: "localhost:3000", ...(origin && { origin }) } }));
  assert.equal(from("http://localhost:3000"), true);
  assert.deepEqual([from("https://example.com"), from("http://localhost:3001"), from("null"), from()], [false, false, false, false]);
});
