import assert from "node:assert/strict";
import { test } from "node:test";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, setAuthCookie } from "./cookie";

const cookieFor = (host: string, environment: string) => {
  Object.assign(process.env, { NODE_ENV: environment });
  const req = new Request("http://server/api/auth/login", { headers: { host } });
  return setAuthCookie(req, NextResponse.json({}), "abc").cookies.get(AUTH_COOKIE);
};

test("the session never leaves https, except on this computer", (t) => {
  const { NODE_ENV } = process.env;
  t.after(() => Object.assign(process.env, { NODE_ENV }));
  assert.equal(cookieFor("admin.wildhaven.ma", "production")?.secure, true);
  assert.equal(cookieFor("localhost.example.com", "production")?.secure, true);
  assert.equal(cookieFor("", "production")?.secure, true);
  for (const host of ["localhost:3000", "admin.localhost:3000", "127.0.0.1:3000"]) assert.ok(!cookieFor(host, "production")?.secure, host);
  assert.ok(!cookieFor("192.168.1.20:3000", "development")?.secure);
});

test("no script of a page can read the session", () => {
  const cookie = cookieFor("admin.wildhaven.ma", "production");
  assert.deepEqual([cookie?.httpOnly, cookie?.sameSite, cookie?.path], [true, "lax", "/"]);
});
