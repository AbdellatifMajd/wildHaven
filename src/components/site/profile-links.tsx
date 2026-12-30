import { PROFILE_KEYS, type ProfileKey, type SiteSettingsData } from "@/modules/settings/settings.schema";
import { PROFILE_NAMES } from "./content";

/** The official pages of the business on other sites: those whose address is in the dashboard's settings. */
export const officialPages = (profiles: SiteSettingsData["profiles"], keys: readonly ProfileKey[] = PROFILE_KEYS) =>
  keys.flatMap((key) => {
    const url = profiles[key];
    return url ? [{ name: PROFILE_NAMES[key], url }] : [];
  });

export const ProfileLinks = ({ pages }: { pages: ReturnType<typeof officialPages> }) => (
  <ul className="jumps">
    {pages.map(({ name, url }) => (
      <li key={name}>
        <a href={url} target="_blank" rel="noopener">
          {name}
        </a>
      </li>
    ))}
  </ul>
);
