"use client";

import { useState } from "react";
import Link from "next/link";
import { tripPath } from "./format";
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

const TABS = [
  { key: "all", label: "All" },
  { key: "excursion", label: "Day excursions" },
  { key: "trek", label: "Treks and tours" },
] as const;

type TabKey = (typeof TABS)[number]["key"];


/** Every activity of the site, filtered by kind with tabs. */
export function ActivityGrid({ activities }: { activities: readonly Activity[] }) {
  const [tab, setTab] = useState<TabKey>("all");
  const shown = tab === "all" ? activities : activities.filter((activity) => activity.kind === tab);
  const count = (key: TabKey) =>
    key === "all" ? activities.length : activities.filter((activity) => activity.kind === key).length;

  return (
    <>
      <div className="tabs" role="group" aria-label="Show activities">
        {TABS.filter((item) => count(item.key) > 0).map((item) => (
          <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>
            {item.label}
            <span className="tab-count">{count(item.key)}</span>
          </button>
        ))}
      </div>
      <ul className="activities" aria-live="polite">
        {shown.map((activity) => (
          <li key={activity.slug} className="activity">
            <Link className="activity-photo" href={tripPath(activity)} tabIndex={-1} aria-hidden="true">
              {activity.photo && (
                <Photo
                  src={activity.photo.src}
                  alt=""
                  position={activity.photo.position}
                  sizes="(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 100vw"
                />
              )}
              <span className="activity-kind">{activity.kind === "excursion" ? "Day excursion" : "Trek"}</span>
              <span className="photo-chip">{activity.length}</span>
            </Link>
            <div className="activity-body">
              <h3>
                <Link href={tripPath(activity)}>{activity.title}</Link>
              </h3>
              <Meter level={activity.level} />
              <Pin text={activity.startPoint} />
              <div className="activity-foot">
                <Link className="activity-details" href={tripPath(activity)}>
                  Details
                  <Arrow />
                </Link>
                <Link className="pill pill-dark" href={`/book?trip=${activity.slug}`}>
                  Book
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
