import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const ROOT = path.join(process.cwd(), "src", "app", "api", "admin");
const routes = readdirSync(ROOT, { recursive: true, encoding: "utf8" }).filter((file) => path.basename(file) === "route.ts");

/** What an editor may not do. A line added or taken away here is a decision about the accounts, never a slip. */
const ADMIN_ONLY = [
  "POST experiences", "PATCH experiences/[id]", "DELETE experiences/[id]", "POST experiences/copy", "PUT experiences/order",
  "PUT settings",
  "POST team", "PATCH team/[id]", "DELETE team/[id]", "PUT team/order",
  "GET users", "POST users", "GET users/[id]", "PATCH users/[id]", "DELETE users/[id]",
];
/** The only one open to an account that cannot use the dashboard: the sign-in page asks who it is. */
const EVERY_ACCOUNT = ["GET me"];

const rolesOf = (action: string) =>
  ADMIN_ONLY.includes(action) ? '["ADMIN"]' : EVERY_ACCOUNT.includes(action) ? "EVERY_ROLE" : "TEAM";

test("there are admin routes to check", () => assert.ok(routes.length > 10));

const actions = routes.flatMap((file) => {
  const route = path.dirname(file).split(path.sep).join("/");
  const source = readFileSync(path.join(ROOT, file), "utf8");
  const methods = [...source.matchAll(/export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b(.*)/g)];
  test(`/api/admin/${route} answers to something`, () => assert.ok(methods.length > 0));
  return methods.map(([, method, rest]) => ({ action: `${method} ${route}`, rest }));
});

for (const { action, rest } of actions) {
  test(`${action} checks the account and its role`, () => {
    const [, roles] = rest.match(/^ = adminHandler(?:<\w+>)?\((\w+|\["ADMIN"\]),/) ?? [];
    assert.ok(roles, "does not use adminHandler");
    assert.equal(roles, rolesOf(action));
  });
}

test("the actions kept for some accounts all exist", () => {
  const known = actions.map(({ action }) => action);
  assert.deepEqual([...ADMIN_ONLY, ...EVERY_ACCOUNT].filter((action) => !known.includes(action)), []);
});
