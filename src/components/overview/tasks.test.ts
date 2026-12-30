import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storedTrip } from "@/components/experiences/form/test-trip";
import { contentTask, experienceTasks, waitingTask } from "./tasks";

const texts = { title: "Trek du mont Toubkal", description: "Quatre jours.", itinerary: ["Route vers Imlil.", "Sommet."] };
const translated = storedTrip({ translations: { fr: texts, es: texts } });

describe("tasks of the overview", () => {
  it("says nothing when nothing is left to do", () => {
    assert.deepEqual([...waitingTask("messages", 0, "/x"), ...contentTask("guides", [], "/x"), ...experienceTasks([translated], "fr")], []);
  });

  it("opens the only draft, or the list of the drafts", () => {
    const draft = storedTrip({ published: false, translations: null });
    assert.deepEqual(experienceTasks([draft, translated], "en"), [
      { id: "experiences", count: 1, name: "Mount Toubkal Trek", href: "/admin/experiences/trip/edit" },
    ]);
    assert.deepEqual(experienceTasks([draft, { ...draft, id: "other" }], "en"), [{ id: "experiences", count: 2, href: "/admin/experiences?status=draft" }]);
  });

  it("names the online experience that visitors read partly in English", () => {
    assert.deepEqual(experienceTasks([storedTrip()], "en"), [
      { id: "translations", count: 1, name: "Mount Toubkal Trek", href: "/admin/experiences/trip/edit" },
    ]);
  });

  it("names a page in the language of whoever reads the list", () => {
    const [task] = experienceTasks([storedTrip({ published: false, translations: { fr: texts } })], "fr");
    assert.equal(task.name, "Trek du mont Toubkal");
  });
});
