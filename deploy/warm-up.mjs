// Run by ./deploy.sh inside the app container: opens each page of the sitemap, then asks for its photos in
// the sizes of phones and computers, the main ones first. Resized photos are kept in the volume
// "image-cache", so only new ones take time (a few seconds each).
const APP = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const STOP_AT = Date.now() + 5 * 60_000;

async function read(path) {
  const response = await fetch(new URL(path, APP), { headers: { Accept: "image/avif,*/*" }, signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${response.status} ${path}`);
  return Buffer.from(await response.arrayBuffer()).toString();
}

const sitemap = await read("/sitemap.xml");
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => new URL(address).pathname);

// A page or a photo that fails is only prepared later, at its first visit.
const failed = [];
const tryToRead = (path) =>
  read(path).catch((error) => {
    failed.push(error.message);
    return "";
  });

const addresses = (sizes, from, to) =>
  [...sizes.replaceAll("&amp;", "&").matchAll(/(\S+) (\d+)w/g)]
    .filter(([, , width]) => Number(width) >= from && Number(width) <= to)
    .map(([, address]) => address);

const main = [];
const others = [];
for (const page of pages) {
  const html = await tryToRead(page);
  const [, sizes = ""] = /<link rel="preload" as="image" imageSrcSet="([^"]+)"/.exec(html) ?? [];
  main.push(...addresses(sizes, 750, Infinity));
  // Cards and galleries: a phone or a column of a computer never needs more.
  for (const [, set] of html.matchAll(/<img\b[^>]*\bsrcSet="([^"]+)"/g)) others.push(...addresses(set, 640, 1080));
}
const photos = new Set([...main, ...others]);

let done = 0;
for (const photo of photos) {
  if (Date.now() > STOP_AT) break;
  await tryToRead(photo);
  done += 1;
}
console.log(`${pages.length} pages opened, ${done} of ${photos.size} photo sizes ready`);
if (failed.length > 0) console.log(`Not ready: ${failed.join(", ")}`);
