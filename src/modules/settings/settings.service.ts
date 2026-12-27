import type { SiteSettings } from "@prisma/client";
import type { SettingsRepository } from "./settings.repository";
import { DEFAULT_MEALS_IMAGE, type SiteSettingsData, type SiteSettingsInput } from "./settings.schema";

const toData = (row: SiteSettings | null): SiteSettingsData => ({
  place: row?.place ?? "",
  email: row?.email ?? "",
  phones: Array.isArray(row?.phones) ? row.phones.filter((p): p is string => typeof p === "string") : [],
  whatsapp: row?.whatsapp ?? "",
  whatsapp2: row?.whatsapp2 ?? "",
  mealsImage: row?.mealsImage ?? DEFAULT_MEALS_IMAGE,
  mealsImageAlt: row?.mealsImageAlt ?? "",
  updatedAt: row?.updatedAt ?? null,
});

export class SettingsService {
  constructor(private readonly settings: SettingsRepository) {}

  /** Never throws for a missing row: the site renders without contact details instead. */
  async get() {
    return toData(await this.settings.find());
  }

  async update(input: SiteSettingsInput) {
    return toData(await this.settings.save(input));
  }
}
