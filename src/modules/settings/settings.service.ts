import type { SiteSettings } from "@prisma/client";
import { readJson } from "@/modules/shared/content.schema";
import type { SettingsRepository } from "./settings.repository";
import {
  aboutSchema,
  DEFAULT_MEALS_IMAGE,
  legalSchema,
  profilesSchema,
  type SiteSettingsData,
  type SiteSettingsInput,
} from "./settings.schema";

const EMPTY_PROFILES = { google: "", tripadvisor: "", instagram: "", facebook: "", youtube: "" };
const EMPTY_ABOUT = { en: "", fr: "", es: "" };
const EMPTY_LEGAL = { name: "", address: "", cndp: "", hosting: "" };

const toData = (row: SiteSettings | null): SiteSettingsData => ({
  place: row?.place ?? "",
  email: row?.email ?? "",
  phones: Array.isArray(row?.phones) ? row.phones.filter((p): p is string => typeof p === "string") : [],
  whatsapp: row?.whatsapp ?? "",
  whatsapp2: row?.whatsapp2 ?? "",
  mealsImage: row?.mealsImage ?? DEFAULT_MEALS_IMAGE,
  mealsImageAlt: row?.mealsImageAlt ?? "",
  profiles: readJson(profilesSchema, row?.profiles, EMPTY_PROFILES),
  about: readJson(aboutSchema, row?.about, EMPTY_ABOUT),
  licence: row?.licence ?? "",
  legal: readJson(legalSchema, row?.legal, EMPTY_LEGAL),
  updatedAt: row?.updatedAt ?? null,
});

export class SettingsService {
  constructor(
    private readonly settings: SettingsRepository,
    private readonly deletePhotos: (urls: readonly string[]) => Promise<void>,
  ) {}

  /** Never throws for a missing row: the site renders without contact details instead. */
  async get() {
    return toData(await this.settings.find());
  }

  async update(input: SiteSettingsInput) {
    const former = await this.settings.find();
    const saved = await this.settings.save(input);
    if (former?.mealsImage && former.mealsImage !== saved.mealsImage) await this.deletePhotos([former.mealsImage]);
    return toData(saved);
  }
}
