"use client";

import { useState } from "react";
import Link from "next/link";
import { bookPath, tripPath } from "./format";
import { getDictionary, type Locale } from "./i18n";
import { Arrow, Meter, Photo, Pin } from "./parts";

export type Activity = {
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  /** "1 day", "4 days" */
  length: string;
  /** Difficulty, 0 (not set) to 4: shown with the triangle meter. */
  level: number;
  startPoint: string;
  photo: { src: string; alt: string; position: string } | null;
};

/** Tabs, with the key of their label in the dictionary's `activities`. */
const TABS = [
  { key: "all", label: "all" },
  { key: "excursion", label: "excursions" },
  { key: "trek", label: "treks" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

/** Every activity of the site, filtered by kind with tabs. */
export function ActivityGrid({ activities, locale }: { activities: readonly Activity[]; locale: Locale }) {
  const dict = getDictionary(locale);
  const [tab, setTab] = useState<TabKey>("all");
  const shown = tab === "all" ? activities : activities.filter((activity) => activity.kind === tab);
  const count = (key: TabKey) =>
    key === "all" ? activities.length : activities.filter((activity) => activity.kind === key).length;

  return (
    <>
      {/* Tabs only when there is something to choose: two kinds of trips. */}
      {count("all") > Math.max(count("excursion"), count("trek")) && (
        <div className="tabs" role="group" aria-label={dict.activities.groupLabel}>
          {TABS.filter((item) => count(item.key) > 0).map((item) => (
            <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>
              {dict.activities[item.label]}
              <span className="tab-count">{count(item.key)}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="activities" aria-live="polite">
        {shown.map((activity) => (
          <li key={activity.slug} className="activity">
            <Link className="activity-photo" href={tripPath(activity, locale)} tabIndex={-1} aria-hidden="true">
              {activity.photo && (
                <Photo
                  src={activity.photo.src}
                  alt=""
                  position={activity.photo.position}
                  sizes="(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 100vw"
                />
              )}
              <span className="activity-kind">{dict.activities[activity.kind]}</span>
              <span className="photo-chip">{activity.length}</span>
            </Link>
            <div className="activity-body">
              <h3>
                <Link href={tripPath(activity, locale)}>{activity.title}</Link>
              </h3>
              <Meter level={activity.level} labels={dict.levels} />
              <Pin text={activity.startPoint} label={dict.starts} />
              <div className="activity-foot">
                <Link className="activity-details" href={tripPath(activity, locale)}>
                  {dict.activities.details}
                  <Arrow />
                </Link>
                <Link className="pill pill-dark" href={bookPath(locale, activity.slug)}>
                  {dict.activities.book}
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
