import assert from "node:assert/strict";
import { test } from "node:test";
import type { SiteSettingsDTO } from "@/store/api/settings-api";
import { isChanged, opensWhatsapp, settingsIssues, toAddress, toForm, toInput, type SettingsForm } from "./settings-model";

const SETTINGS: SiteSettingsDTO = {
  place: "Test place",
  email: "test@example.com",
  phones: ["+212 600 000 001", "+212 600 000 002"],
  whatsapp: "+212 600 000 003",
  whatsapp2: "",
  mealsImage: "/images/photos/test.jpg",
  mealsImageAlt: "",
  profiles: { google: "", tripadvisor: "", instagram: "https://www.instagram.com/test", facebook: "", youtube: "" },
  about: { en: "An English text.", fr: "Un texte français.", es: "" },
  licence: "",
  legal: { name: "", address: "", cndp: "", hosting: "" },
  updatedAt: "2026-01-02T00:00:00.000Z",
};
const form = toForm(SETTINGS);
const issuesOf = (changes: Partial<SettingsForm>) => settingsIssues({ ...form, ...changes }).map(({ path, issue }) => [path, issue.code]);

test("a form that nobody touched sends back what is stored", () => {
  const { updatedAt, ...stored } = SETTINGS;
  assert.ok(updatedAt);
  assert.deepEqual(toInput(form), stored);
  assert.equal(isChanged(form, toForm(SETTINGS)), false);
  assert.deepEqual(issuesOf({}), []);
});

test("an empty line of the phones is neither a change nor sent", () => {
  const phones = [...form.phones, { number: "  " }];
  assert.equal(isChanged(form, { ...form, phones }), false);
  assert.deepEqual(toInput({ ...form, phones }).phones, SETTINGS.phones);
});

test("a mistake is told on its own line", () => {
  assert.deepEqual(issuesOf({ phones: [{ number: "" }, { number: "+212 600 000 001" }, { number: "12" }] }), [["phones.2", "invalid_format"]]);
  assert.deepEqual(issuesOf({ email: "test@" }).map(([path]) => path), ["email"]);
  assert.deepEqual(issuesOf({ place: " " }), [["place", "too_small"]]);
  assert.deepEqual(issuesOf({ texts: { ...form.texts, es: { about: "a".repeat(4001) } } }), [["texts.es.about", "too_big"]]);
  assert.deepEqual(issuesOf({ legal: { ...form.legal, cndp: "a".repeat(61) } }), [["legal.cndp", "too_big"]]);
});

test("a WhatsApp number starts with its country code", () => {
  assert.deepEqual(issuesOf({ whatsapp: "0600 000 003" }).map(([path]) => path), ["whatsapp"]);
  assert.deepEqual(issuesOf({ whatsapp: "", whatsapp2: "+212 600 000 004" }), []);
  assert.equal(opensWhatsapp("0600 000 003"), false);
  assert.equal(opensWhatsapp("+212 60"), false);
  assert.equal(opensWhatsapp("00212 600 000 003"), true);
});

test("an official page is on its own site, its address completed", () => {
  const profiles = (changes: Partial<SettingsForm["profiles"]>) => ({ profiles: { ...form.profiles, ...changes } });
  assert.equal(toAddress(" www.facebook.com/test "), "https://www.facebook.com/test");
  assert.equal(toAddress("http://facebook.com/test"), "https://facebook.com/test");
  assert.equal(toAddress(""), "");
  assert.deepEqual(issuesOf(profiles({ facebook: "facebook.com/test" })), []);
  assert.deepEqual(issuesOf(profiles({ facebook: "https://example.com/test" })), [["profiles.facebook", "custom"]]);
  assert.equal(issuesOf(profiles({ google: "my page" }))[0]?.[0], "profiles.google");
});

test("a new photo is a change, and has no address yet", () => {
  const changed: SettingsForm = { ...form, mealsImage: { kind: "new", file: new File(["x"], "one.webp"), previewUrl: "blob:one" } };
  assert.equal(isChanged(form, changed), true);
  assert.equal(toInput(changed).mealsImage, "");
});
