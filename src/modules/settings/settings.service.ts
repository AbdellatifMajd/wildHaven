import type { SiteSettings } from "@prisma/client";
import type { SettingsRepository } from "./settings.repository";
import type { SiteSettingsData, SiteSettingsInput } from "./settings.schema";

const toData = (row: SiteSettings | null): SiteSettingsData => ({
  place: row?.place ?? "",
  email: row?.email ?? "",
  phones: Array.isArray(row?.phones) ? row.phones.filter((p): p is string => typeof p === "string") : [],
  whatsapp: row?.whatsapp ?? "",
  whatsapp2: row?.whatsapp2 ?? "",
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
