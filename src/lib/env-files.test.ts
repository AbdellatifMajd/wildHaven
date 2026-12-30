import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

/** Given by Node.js, Next.js or the Dockerfile. */
const BUILT_IN = ["NODE_ENV", "NEXT_RUNTIME", "BUILD_WITHOUT_DATABASE"];

const read = (path: string) => readFileSync(path, "utf8");

const variables = new Set(
  readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => /(?<!\.test)\.tsx?$/.test(file))
    .flatMap((file) => [...read(join("src", file)).matchAll(/process\.env\.([A-Z_]+)/g)].map(([, name]) => name))
    .filter((name) => !BUILT_IN.includes(name)),
);

// A variable missing from docker-compose.yml never reaches the app in production: its feature is silently off.
test("every variable the app reads is given to the container and documented", () => {
  assert.ok(variables.has("JWT_SECRET"), "no variable found: is the pattern still right?");
  // `environment` when the app runs, `args` when it is built.
  const [, app] = read("docker-compose.yml").split(/^ {2}app:$/m);
  const example = read(".env.example");
  for (const name of variables) {
    assert.ok(new RegExp(`^ {6,8}${name}: `, "m").test(app), `${name} is missing from docker-compose.yml`);
    assert.ok(new RegExp(`^${name}=`, "m").test(example), `${name} is missing from .env.example`);
  }
});
