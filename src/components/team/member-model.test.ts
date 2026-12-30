import assert from "node:assert/strict";
import { test } from "node:test";
import type { TeamMemberDTO } from "@/types/entities";
import { isChanged, memberIssues, missingTexts, needsOf, toChanges, toForm, untranslatedLocales, type MemberForm } from "./member-model";

const MEMBER = {
  id: "member",
  name: "Test member",
  role: "Test role",
  bio: "An English text.",
  photo: "/uploads/team/one.webp",
  languages: ["ber", "fr"],
  certifications: "First line\nSecond line",
  translations: { fr: { role: "Fonction d'essai", certifications: "Une ligne" } },
  hasConsent: true,
  published: true,
  sortOrder: 10,
  createdAt: "2026-01-02T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
  writtenGuides: [],
  reviewedGuides: [],
} satisfies TeamMemberDTO;

const edit = (change: (form: MemberForm) => Partial<MemberForm>) => {
  const opened = toForm(MEMBER);
  return { opened, form: { ...opened, ...change(opened) } };
};
const withText = (form: MemberForm, locale: "en" | "fr" | "es", text: Partial<MemberForm["texts"]["en"]>) => ({
  texts: { ...form.texts, [locale]: { ...form.texts[locale], ...text } },
});

test("a form that nobody touched sends nothing", () => {
  const { opened, form } = edit((current) => ({ name: `${current.name}  ` }));
  assert.deepEqual(toChanges(opened, form, MEMBER), {});
  assert.equal(isChanged(opened, form), false);
});

test("only what changed is sent, and what the form does not show goes back as it was", () => {
  const { opened, form } = edit((current) => withText(current, "fr", { bio: "Un texte." }));
  assert.deepEqual(toChanges(opened, form, MEMBER), {
    translations: { fr: { role: "Fonction d'essai", certifications: "Une ligne", bio: "Un texte." } },
  });
});

test("a language without any text left goes away", () => {
  const opened = toForm({ ...MEMBER, translations: { es: { bio: "Un texto." } } });
  assert.deepEqual(toChanges(opened, { ...opened, ...withText(opened, "es", { bio: " " }) }), { translations: {} });
});

test("a removed photo is sent as null, a new one travels as a file", () => {
  const removed = edit(() => ({ photo: null }));
  assert.deepEqual(toChanges(removed.opened, removed.form, MEMBER), { photo: null });

  const file = new File(["photo"], "photo.webp", { type: "image/webp" });
  const { opened, form } = edit(() => ({ photo: { kind: "new", file, previewUrl: "blob:one" } }));
  assert.equal(isChanged(opened, form), true);
});

test("a mistake is told on its own field", () => {
  const form = toForm();
  const paths = (values: MemberForm) => memberIssues(values).map(({ path }) => path);
  assert.deepEqual(paths(form), ["name"]);
  const long = "a".repeat(3001);
  assert.deepEqual(paths({ ...form, name: "Test", ...withText(form, "en", { bio: long }) }), ["texts.en.bio"]);
  assert.deepEqual(paths({ ...form, name: "Test", ...withText(form, "es", { bio: long }) }), ["texts.es.bio"]);
});

test("a French text without its English one prevents from publishing, a missing translation does not", () => {
  assert.deepEqual(needsOf(toForm(MEMBER)), []);
  const { form } = edit((current) => ({ hasConsent: false, ...withText(current, "en", { role: "" }) }));
  assert.deepEqual(needsOf(form), ["role", "hasConsent"]);
});

test("the languages that still wait for a text", () => {
  const { texts } = toForm(MEMBER);
  assert.deepEqual(missingTexts(texts, "en"), []);
  assert.deepEqual(missingTexts(texts, "fr"), ["bio"]);
  assert.deepEqual(missingTexts(texts, "es"), ["role", "bio"]);
  assert.deepEqual(untranslatedLocales(texts), ["fr", "es"]);
  assert.deepEqual(untranslatedLocales(toForm().texts), []);
});
