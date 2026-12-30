import assert from "node:assert/strict";
import { test } from "node:test";
import { isTeamTranslated, localizeMember, spokenLanguages, teamPresentation, toMemberSource } from "./team";

test("languages are named in the language of the page, those of Morocco too", () => {
  assert.equal(spokenLanguages(["ber", "ary", "fr"], "en"), "Berber, Moroccan Arabic and French");
  assert.equal(spokenLanguages(["ber", "ary", "fr"], "fr"), "berbère, arabe marocain et français");
  assert.equal(spokenLanguages(["ber", "ary", "fr"], "es"), "bereber, árabe marroquí y francés");
  assert.equal(spokenLanguages(["en"], "fr"), "anglais");
});

test("a word that is not a language code is shown as it was written", () => {
  assert.equal(spokenLanguages(["Tachelhit (Souss)", "fr"], "en"), "Tachelhit (Souss) and French");
});

test("a member keeps English for what is not translated, and says which texts", () => {
  const source = toMemberSource({
    id: "1",
    name: "A member",
    role: "Mountain guide",
    bio: "Born in the valley.",
    photo: null,
    languages: ["ber"],
    certifications: "First line\n\nSecond line",
    translations: { fr: { role: "Guide de montagne" } },
    updatedAt: "2026-01-02T00:00:00.000Z",
  });
  const member = localizeMember(source, "fr");
  assert.equal(member.role, "Guide de montagne");
  assert.equal(member.bio, "Born in the valley.");
  assert.deepEqual(member.certifications, ["First line", "Second line"]);
  assert.deepEqual(member.english, ["bio", "certifications"]);
});

test("the presentation is the owner's, in English while it is not translated", () => {
  const about = { en: "We are guides.", fr: "Nous sommes guides.", es: "" };
  assert.deepEqual(teamPresentation(about, "fr"), { text: "Nous sommes guides." });
  assert.deepEqual(teamPresentation(about, "es"), { text: "We are guides.", lang: "en" });
  assert.equal(isTeamTranslated(about, [], "fr"), true);
  assert.equal(isTeamTranslated(about, [], "es"), false);
  assert.equal(isTeamTranslated(about, [{ english: ["bio"] }], "fr"), false);
  assert.equal(isTeamTranslated(about, [{ english: ["certifications"] }], "fr"), true);
});

test("without any presentation, the page has the site's own words in every language", () => {
  const about = { en: "", fr: "", es: "" };
  for (const locale of ["en", "fr", "es"] as const) {
    assert.ok(teamPresentation(about, locale).text.includes("Ouirgane"));
    assert.equal(isTeamTranslated(about, [], locale), true);
  }
  assert.equal(teamPresentation({ ...about, fr: "Nous." }, "en").lang, undefined);
});
