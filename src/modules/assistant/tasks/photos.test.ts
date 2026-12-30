import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { test } from "node:test";
import sharp from "sharp";
import { readPhoto, testPicture } from "./photos";

test("a photo of the site is sent small and without its file information", async () => {
  const [file] = (await readdir("public/images/photos")).filter((name) => name.endsWith(".jpg"));
  const base64 = await readPhoto("experience", `/images/photos/${file}`);
  const { width, height, format, exif } = await sharp(Buffer.from(base64 ?? "", "base64")).metadata();
  assert.equal(format, "jpeg");
  assert.ok(Math.max(width, height) <= 1024);
  assert.equal(exif, undefined);
});

test("only the photos of the pages can be read", async () => {
  const refused = [
    "/images/photos/unknown.jpg",
    "/images/photos/../logo.png",
    "/uploads/experiences/unknown.jpg",
    "/uploads/experiences/../../.env",
    "/uploads/reviews/00000000-0000-0000-0000-000000000000.jpg",
    "/uploads/destinations/00000000-0000-0000-0000-000000000000.jpg",
    "https://example.com/photo.jpg",
    "package.json",
  ];
  for (const path of refused) assert.equal(await readPhoto("experience", path), null, path);
});

test("the test picture shows the colours that it names", async () => {
  const PURE: Record<string, (rgb: Buffer) => boolean> = {
    red: ([r, g, b]) => r > 180 && g < 80 && b < 80,
    green: ([r, g, b]) => r < 80 && g > 110 && b < 90,
    blue: ([r, g, b]) => r < 80 && g < 100 && b > 180,
    yellow: ([r, g, b]) => r > 200 && g > 180 && b < 80,
    black: ([r, g, b]) => r < 40 && g < 40 && b < 40,
  };
  const { base64, colours } = await testPicture();
  assert.equal(colours.length, 3);
  for (const [index, name] of colours.entries()) {
    const pixel = await sharp(Buffer.from(base64, "base64")).extract({ left: index * 200 + 100, top: 100, width: 1, height: 1 }).raw().toBuffer();
    assert.ok(PURE[name](pixel), `${name}: ${[...pixel]}`);
  }
});
