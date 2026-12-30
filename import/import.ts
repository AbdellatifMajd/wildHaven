import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { createExperienceSchema, type CreateExperienceInput } from "@/modules/experiences/experience.schema";
import { experienceMapSchema, type ExperienceMapInput } from "@/modules/experiences/map.schema";
import { toFormData } from "@/utils/form-data";
import { normalizeSearch } from "@/utils/text";

/**
 * Imports the experiences and maps of this folder into a running app, through the dashboard's
 * API: same validation, storage and cache refresh as by hand (see README.md).
 *
 * It can be run again at any time. What is missing is added, never published; what exists is
 * never modified, only compared, unless `--force <slug>` names it.
 */

const { values: options } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    "dry-run": { type: "boolean", default: false },
    force: { type: "string", multiple: true, default: [] },
    "allow-remote": { type: "boolean", default: false },
  },
});

const FOLDER = path.join(process.cwd(), "import");
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
const IMAGE_TYPES: Record<string, string> = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };

type StoredExperience = Record<string, unknown> & { id: string; slug: string; title: string; images: string[] };
type ExperienceFile = { experience: CreateExperienceInput & { slug: string }; images: string[] };
type MapFile = { slug: string; text: string };

/* ---------- files ---------- */

const jsonFiles = async (folder: string) =>
  (await readdir(path.join(FOLDER, folder))).filter((name) => name.endsWith(".json")).sort();

async function readExperience(name: string): Promise<ExperienceFile> {
  const { experience, images } = JSON.parse(await readFile(path.join(FOLDER, "experiences", name), "utf8"));
  const input = createExperienceSchema.parse({ ...experience, published: false });
  return { experience: { ...input, slug: path.parse(name).name }, images };
}

/** The map of an experience; "gallery:2" stands for its second photo (left out if it has none). */
function parseMap({ text }: MapFile, gallery: readonly string[]): ExperienceMapInput {
  const json = text.replace(/"gallery:(\d+)"/g, (_, n) => JSON.stringify(gallery[Number(n) - 1] ?? null));
  const map = JSON.parse(json, (_, value) => value ?? undefined);
  return experienceMapSchema.parse({ ...map, visible: false });
}

async function readMap(name: string): Promise<MapFile> {
  const file = { slug: path.parse(name).name, text: await readFile(path.join(FOLDER, "maps", name), "utf8") };
  parseMap(file, []); // An invalid file stops the import before anything is written.
  return file;
}

async function readImage(name: string) {
  const content = await readFile(path.join(FOLDER, "media", name)).catch(() => {
    throw new Error(`Photo absente : import/media/${name} (dossier ignoré par git, voir import/README.md)`);
  });
  return new File([content], name, { type: IMAGE_TYPES[path.extname(name).toLowerCase()] });
}

/* ---------- API ---------- */

let token = "";

async function api<T>(route: string, method = "GET", body?: object): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(`${options.url}/api${route}`, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && !isForm && { "Content-Type": "application/json" }) },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const { data, error } = await response.json();
  if (!response.ok) throw new Error(`${method} ${route} : ${response.status} ${JSON.stringify(error)}`);
  return data;
}

/** The token comes back in the session cookie; the requests of this script then send it as a Bearer header. */
async function signIn(email: string, password: string) {
  const response = await fetch(`${options.url}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const cookie = response.headers.getSetCookie().find((value) => value.startsWith("token="));
  if (!response.ok || !cookie) throw new Error(`Connexion refusée (HTTP ${response.status})`);
  return cookie.slice("token=".length).split(";")[0];
}

async function login() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD requis (.env ou variables d'environnement)");
  token = await signIn(email, password);
}

/* ---------- import ---------- */

const isForced = (slug: string) => options.force.includes(slug);
const change = async (done: string, planned: string, write: () => Promise<unknown>) => {
  if (options["dry-run"]) return `[simulation] ${planned}`;
  await write();
  return done;
};

/** Empty, null and missing mean the same. */
const filled = (value: unknown) => (value === "" || value === null ? undefined : value);

/** Fields of the file that are not the same in the app (publication is the owner's own choice). */
const differences = (stored: StoredExperience, experience: ExperienceFile["experience"]) =>
  Object.entries(experience).filter(
    ([field, value]) => field !== "published" && !isDeepStrictEqual(filled(stored[field]), filled(value)),
  );

async function create({ experience, images }: ExperienceFile) {
  const files = await Promise.all(images.map(readImage));
  const fields = Object.entries(experience).map(([name, value]) => [
    name,
    typeof value === "object" ? JSON.stringify(value) : value,
  ]);
  return change("créée en brouillon", "à créer en brouillon", () =>
    api("/admin/experiences", "POST", toFormData(Object.fromEntries(fields), { images: files })),
  );
}

async function importExperience(file: ExperienceFile, catalogue: readonly StoredExperience[]) {
  const { experience } = file;
  const stored = catalogue.find((row) => row.slug === experience.slug);
  if (!stored) {
    const twin = catalogue.find((row) => normalizeSearch(row.title) === normalizeSearch(experience.title));
    if (twin) return `doublon possible de « ${twin.title} » (${twin.slug}) : rien n'est créé`;
    return create(file);
  }
  const changed = differences(stored, experience);
  if (changed.length === 0) return "déjà importée, identique";
  const fields = changed.map(([field]) => field).join(", ");
  if (!isForced(experience.slug)) return `déjà présente, conservée (différences : ${fields})`;
  return change(`textes remplacés (${fields})`, `textes à remplacer (${fields})`, () =>
    api(`/admin/experiences/${stored.id}`, "PATCH", Object.fromEntries(changed)),
  );
}

async function importMap(file: MapFile, catalogue: readonly StoredExperience[]) {
  const row = catalogue.find(({ slug }) => slug === file.slug);
  if (!row) return options["dry-run"] ? "[simulation] à ajouter après l'expérience" : "expérience absente, carte ignorée";

  const stored = await api<StoredExperience & { map: ExperienceMapInput | null }>(`/admin/experiences/${row.id}`);
  const map = parseMap(file, stored.images);
  const save = () => api(`/admin/experiences/${row.id}`, "PATCH", { map });
  if (!stored.map) return change("ajoutée, masquée et à relire", "à ajouter", save);
  if (isDeepStrictEqual(stored.map.stops, map.stops)) return "déjà importée, identique";
  if (!isForced(file.slug)) return "déjà présente et différente, conservée";
  return change("remplacée, masquée et à relire", "à remplacer", save);
}

async function main() {
  if (!LOCAL_HOST.test(new URL(options.url).hostname) && !options["allow-remote"]) {
    throw new Error(`${options.url} n'est pas un serveur local : ajoutez --allow-remote pour confirmer`);
  }
  const experiences = await Promise.all((await jsonFiles("experiences")).map(readExperience));
  const maps = await Promise.all((await jsonFiles("maps")).map(readMap));
  await login();
  const catalogue = () => api<StoredExperience[]>("/admin/experiences");

  console.log(`Expériences (${options.url})`);
  for (const file of experiences) {
    console.log(`  ${file.experience.slug} : ${await importExperience(file, await catalogue())}`);
  }
  console.log("Cartes");
  for (const file of maps) console.log(`  ${file.slug} : ${await importMap(file, await catalogue())}`);
}

try {
  process.loadEnvFile();
} catch {
  // No .env file: the variables come from the shell.
}
main().catch((error: Error) => {
  console.error(error.name === "ZodError" ? error : error.message);
  process.exitCode = 1;
});
