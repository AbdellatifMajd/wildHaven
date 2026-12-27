import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createExperienceSchema } from "@/modules/experiences/experience.schema";
import { experienceMapSchema } from "@/modules/experiences/map.schema";

const read = (folder: string) =>
  readdirSync(`import/${folder}`).map((name) => ({
    slug: name.replace(".json", ""),
    text: readFileSync(`import/${folder}/${name}`, "utf8").replace(/"gallery:\d+"/g, '"/images/photos/x.jpg"'),
  }));

for (const { slug, text } of read("experiences")) {
  test(`${slug} is a complete draft, without an invented price or level`, () => {
    const { experience, images } = JSON.parse(text);
    const input = createExperienceSchema.parse(experience);
    assert.equal(experience.slug, slug);
    assert.ok(images.length > 0);
    assert.deepEqual([input.published, input.priceFrom, input.level, input.pricing], [false, 0, 0, undefined]);
    // The steps of one day stay together: never one day per step.
    assert.deepEqual([input.days, input.itinerary?.length], [1, 1]);
    for (const translation of [input.translations?.fr, input.translations?.es]) {
      assert.equal(translation?.formulas?.length, input.formulas?.length);
      assert.equal(translation?.itinerary?.[0].split("\n").length, input.itinerary?.[0].split("\n").length);
    }
  });
}

for (const { slug, text } of read("maps")) {
  test(`map of ${slug}: valid, hidden and sourced`, () => {
    const map = experienceMapSchema.parse(JSON.parse(text));
    assert.deepEqual([map.visible, map.status], [false, "REVIEW"]);
    for (const { verified, source, leg } of map.stops) {
      assert.ok(source);
      if (verified) assert.match(source, /OpenStreetMap|Wikidata/);
      if (leg?.verified) assert.match(leg.source ?? "", /OpenStreetMap/);
    }
  });
}
