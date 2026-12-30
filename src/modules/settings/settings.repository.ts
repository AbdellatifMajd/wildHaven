import type { PrismaClient, SiteSettings } from "@prisma/client";
import { DEFAULT_MEALS_IMAGE, type SiteSettingsInput } from "./settings.schema";

/** The settings table holds a single row. */
const ID = 1;

export interface SettingsRepository {
  find(): Promise<SiteSettings | null>;
  save(data: SiteSettingsInput): Promise<SiteSettings>;
}

export class PrismaSettingsRepository implements SettingsRepository {
  constructor(private readonly db: PrismaClient) {}

  find() {
    return this.db.siteSettings.findUnique({ where: { id: ID } });
  }

  /** What `data` leaves out is unchanged. */
  save({ whatsapp, whatsapp2, licence, mealsImage, ...data }: SiteSettingsInput) {
    const row = {
      ...data,
      whatsapp: whatsapp || null,
      whatsapp2: whatsapp2 || null,
      licence: licence === undefined ? undefined : licence || null,
      // Null: the photo of the site, whatever it becomes.
      mealsImage: mealsImage === DEFAULT_MEALS_IMAGE ? null : mealsImage,
    };
    return this.db.siteSettings.upsert({
      where: { id: ID },
      create: { id: ID, ...row },
      update: row,
    });
  }
}
