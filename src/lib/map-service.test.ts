import assert from "node:assert/strict";
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { AppError } from "./errors";
import { createMapService, serviceAddress } from "./map-service";

/** A service on this machine: nothing goes out. */
const requests: { url: string; headers: IncomingHttpHeaders }[] = [];
const server = createServer((req, res) => {
  const url = req.url ?? "";
  requests.push({ url, headers: req.headers });
  if (url === "/moved") return void res.writeHead(302, { location: "/elsewhere" }).end();
  res.statusCode = url.includes("broken") ? 503 : 200;
  res.end(url === "/huge" ? JSON.stringify("x".repeat(3_000_000)) : JSON.stringify({ asked: url }));
});
let address = "";
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const isUnavailable = (error: unknown) => error instanceof AppError && error.status === 502 && error.code === "MAP_SERVICE_UNAVAILABLE";
const service = (options: { intervalMs?: number; timeoutMs?: number; read?: (answer: unknown) => unknown } = {}) =>
  createMapService({ name: "Test", timeoutMs: 2000, read: (answer) => answer, ...options });

test("the address comes from the environment, and 'off' stops the service", () => {
  assert.equal(serviceAddress(undefined, "https://public.example"), "https://public.example");
  assert.equal(serviceAddress("", "https://public.example"), "https://public.example");
  assert.equal(serviceAddress(" https://own.example ", "https://public.example"), "https://own.example");
  assert.equal(serviceAddress("off", "https://public.example"), null);
});

test("one request per second at most, and an answer is only asked once", async (t) => {
  // Measured when they leave: the first one opens the connection and arrives late.
  const sentAt: number[] = [];
  const { fetch } = globalThis;
  t.mock.method(globalThis, "fetch", (...request: Parameters<typeof fetch>) => {
    sentAt.push(Date.now());
    return fetch(...request);
  });
  const ask = service();
  const answers = await Promise.all(["/a", "/b", "/a"].map((path) => ask({ url: address + path })));
  assert.deepEqual(answers, [{ asked: "/a" }, { asked: "/b" }, { asked: "/a" }]);
  assert.deepEqual(requests.map(({ url }) => url), ["/a", "/b"]);
  assert.ok(sentAt[1] - sentAt[0] >= 1000);
  assert.match(requests[0].headers["user-agent"] ?? "", /^\S+\/1\.0 \(.+\)$/);
});

test("a request that nobody waits for any more is not sent", async () => {
  const ask = service();
  const first = ask({ url: `${address}/first` });
  const typing = new AbortController();
  const dropped = ask({ url: `${address}/dropped`, signal: typing.signal });
  typing.abort();
  await first;
  await assert.rejects(dropped, isUnavailable);
  assert.deepEqual(await ask({ url: `${address}/next` }), { asked: "/next" });
  assert.ok(!requests.some(({ url }) => url === "/dropped"));
});

test("a service in trouble is told apart from an empty answer, and asked again later", async (t) => {
  t.mock.method(console, "error", () => undefined);
  const ask = service();
  await assert.rejects(ask({ url: `${address}/broken` }), isUnavailable);
  await assert.rejects(ask({ url: `${address}/broken` }), isUnavailable);
  assert.equal(requests.filter(({ url }) => url === "/broken").length, 2);
});

test("a redirection is not followed, and an endless answer is not read", async (t) => {
  t.mock.method(console, "error", () => undefined);
  const ask = service({ intervalMs: 0 });
  await assert.rejects(ask({ url: `${address}/moved` }), isUnavailable);
  await assert.rejects(ask({ url: `${address}/huge` }), isUnavailable);
  assert.ok(!requests.some(({ url }) => url === "/elsewhere"));
});

test("an answer that is not understood is refused, and asked again", async (t) => {
  t.mock.method(console, "error", () => undefined);
  let isStrange = true;
  const ask = service({
    intervalMs: 0,
    read: (answer) => {
      if (isStrange) throw new Error("strange");
      return answer;
    },
  });
  await assert.rejects(ask({ url: `${address}/strange` }), isUnavailable);
  isStrange = false;
  assert.deepEqual(await ask({ url: `${address}/strange` }), { asked: "/strange" });
});

test("behind a service that no longer answers, ten requests wait and no more", async () => {
  const ask = service({ intervalMs: 100 });
  const closed = new AbortController();
  await ask({ url: `${address}/one` });
  const waiting = Array.from({ length: 10 }, (_, index) => ask({ url: `${address}/waiting-${index}`, signal: closed.signal }));
  await assert.rejects(ask({ url: `${address}/too-many` }), isUnavailable);
  closed.abort();
  assert.ok((await Promise.allSettled(waiting)).every(({ status }) => status === "rejected"));
  assert.deepEqual(await ask({ url: `${address}/after` }), { asked: "/after" });
});
