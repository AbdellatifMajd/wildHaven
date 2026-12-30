import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createCopyWriter, keepable, readCopies, removeCopy } from "./draft-copy";

/** Holds its items as properties, like the storage of a browser. */
class FakeStorage {
  [name: string]: unknown;
  getItem(name: string) {
    return (this[name] as string) ?? null;
  }
  setItem(name: string, text: string) {
    this[name] = text;
  }
  removeItem(name: string) {
    delete this[name];
  }
}

/** Runs `run` with a clock that only moves when it is told to. */
function withClock(run: (tick: (ms: number) => void) => void) {
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse("2026-12-30T14:10:00.000Z") });
  try {
    run((ms) => mock.timers.tick(ms));
  } finally {
    mock.timers.reset();
  }
}

const typing = (title: string) => () => [{ path: ["texts", "fr", "title"], from: "Vallée", to: title }];
/** The copies kept for `key`, `title` being the saved one. */
const copiesOf = (stored: FakeStorage, key: string, title = "Vallée") => readCopies(() => stored, key, ([{ to }]) => to === title);
const titlesIn = (copies: ReturnType<typeof readCopies>) => copies.map(({ changes }) => changes[0].to);

test("what was typed is read again, whatever was saved since", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    createCopyWriter(() => stored, "experience:1").write("v1", typing("Vallée de l'Azzaden"));
    tick(0);
    const [{ name, ...copy }] = copiesOf(stored, "experience:1");
    assert.deepEqual(copy, { version: "v1", savedAt: "2026-12-30T14:10:00.000Z", changes: typing("Vallée de l'Azzaden")() });
    assert.deepEqual(copiesOf(stored, "experience:12"), []);
    removeCopy(() => stored, { name, ...copy });
    assert.deepEqual(copiesOf(stored, "experience:1"), []);
  }));

test("a copy whose text was saved in the end never comes back", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    createCopyWriter(() => stored, "experience:1").write("v1", typing("Azzaden"));
    tick(0);
    assert.deepEqual(copiesOf(stored, "experience:1", "Azzaden"), []);
    // Changed again since.
    assert.deepEqual(copiesOf(stored, "experience:1", "Vallée d'Azzaden"), []);
  }));

test("a new visit and another tab leave the copies that are there", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    const [first, second] = [1, 2].map(() => createCopyWriter(() => stored, "experience:1"));
    first.write("v1", typing("Azzaden"));
    tick(1000);
    second.write("v2", typing("A"));
    tick(1000);
    assert.deepEqual(titlesIn(copiesOf(stored, "experience:1")), ["Azzaden", "A"]);
    // Saved in the second one.
    second.write("v3", () => []);
    tick(1000);
    assert.deepEqual(titlesIn(copiesOf(stored, "experience:1")), ["Azzaden"]);
  }));

test("while somebody types, one write a second at most, and the last text is always written", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    let writes = 0;
    stored.setItem = (name, text) => {
      writes++;
      stored[name] = text;
    };
    const writer = createCopyWriter(() => stored, "guide:new");
    for (let letter = 1; letter <= 35; letter++) {
      writer.write("", typing(`text ${letter}`));
      tick(100);
    }
    assert.ok(writes <= 4, `${writes} writes in 3.5 seconds`);
    tick(1000);
    assert.deepEqual(titlesIn(copiesOf(stored, "guide:new")), ["text 35"]);
  }));

test("a page that goes away writes what was still waiting", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    const writer = createCopyWriter(() => stored, "guide:new");
    writer.write("", typing("a"));
    tick(0);
    writer.write("", typing("ab"));
    writer.flush();
    assert.deepEqual(titlesIn(copiesOf(stored, "guide:new")), ["ab"]);
  }));

test("once it is saved or dropped, nothing stays, not even a write that was waiting", () =>
  withClock((tick) => {
    const stored = new FakeStorage();
    const writer = createCopyWriter(() => stored, "guide:new");
    writer.write("", typing("a"));
    tick(0);
    writer.write("", typing("ab"));
    writer.drop();
    tick(5000);
    assert.deepEqual(Object.keys(stored), []);
  }));

test("photos are not kept, nor the text of a photo that was not saved", () => {
  const saved = { path: ["alts", "/uploads/experiences/lake.webp", "fr"], to: "Un lac" };
  const level = { path: ["level"], from: 1, to: 2 };
  assert.deepEqual(keepable([{ path: ["gallery"], from: [], to: [{ id: "8f14e45f" }] }, { path: ["alts", "8f14e45f", "fr"], to: "Un lac" }, saved, level]), [saved, level]);
});

test("a storage that is full, closed or damaged never stops the form", () =>
  withClock((tick) => {
    const full = new FakeStorage();
    full["wildhaven.draft.guide:new#1"] = "{not json";
    full["wildhaven.draft.guide:new#2"] = '{"version":"v1"}';
    full.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const closed = () => {
      throw new DOMException("denied", "SecurityError");
    };
    for (const storage of [() => full, closed]) {
      const writer = createCopyWriter(storage, "guide:new");
      writer.write("", typing("a"));
      tick(1000);
      assert.deepEqual(readCopies(storage, "guide:new", () => false), []);
      writer.drop();
    }
  }));
