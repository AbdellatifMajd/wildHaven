import assert from "node:assert/strict";
import { test } from "node:test";
import nextConfig from "../../next.config";
import { UPLOAD_FOLDERS } from "@/lib/storage";
import { isShownAsIs, PERSONAL_FOLDERS } from "./personal-photos";

test("a folder of photos is either resized or shown as it is, never both", () => {
  const resized = nextConfig.images?.localPatterns?.map(({ pathname }) => pathname) ?? [];
  for (const folder of UPLOAD_FOLDERS) {
    const isPersonal = PERSONAL_FOLDERS.includes(folder);
    assert.equal(resized.includes(`/uploads/${folder}/**`), !isPersonal, folder);
    assert.equal(isShownAsIs(`/uploads/${folder}/photo.webp`), isPersonal, folder);
  }
  assert.ok(resized.includes("/images/**") && !resized.includes("/uploads/**"));
});

test("a photo that is not on the server yet is shown as it is", () => {
  assert.equal(isShownAsIs("blob:http://localhost/1"), true);
  assert.equal(isShownAsIs("/images/photos/ouirgane-hiking.jpg"), false);
});
