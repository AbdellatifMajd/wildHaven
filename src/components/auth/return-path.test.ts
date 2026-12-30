import assert from "node:assert/strict";
import { test } from "node:test";
import { returnPath } from "./return-path";

const ORIGIN = "https://admin.wildhaven.ma";

test("a page of the dashboard is opened again after signing in, with its filters", () => {
  for (const path of ["/admin", "/admin/bookings?booking=abc", "/admin/experiences/1/edit?step=route#map"]) {
    assert.equal(returnPath(path, ORIGIN), path);
  }
  assert.equal(returnPath(`${ORIGIN}/admin/team`, ORIGIN), "/admin/team");
});

test("nothing leads out of the dashboard", () => {
  const outside = [
    "/admin/..//example.com",
    "/admin/../..//example.com/login",
    "/admin/%2e%2e//example.com",
    "/admin\\..\\\\example.com",
    "/admin/.\t.//example.com",
    "//example.com/admin",
    "https://example.com/admin",
    "javascript:alert(1)//admin",
    "/administrator",
    "/api/auth/logout",
    "http://",
    "",
    null,
  ];
  for (const next of outside) assert.equal(returnPath(next, ORIGIN), null, String(next));
});
