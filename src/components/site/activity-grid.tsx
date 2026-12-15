"use client";

import { useState } from "react";
import Link from "next/link";
import { Photo } from "./parts";

export type Activity = {
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  /** "1 day", "4 days" */
  length: string;
  /** Difficulty label, empty when not set. */
  level: string;
  startPoint: string;
  /** "MAD 500" */
  price: string;
  photo: { src: string; alt: string; position: string } | null;
};

const TABS = [
  { key: "all", label: "All" },
  { key: "excursion", label: "Day excursions" },
  { key: "trek", label: "Treks and tours" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const detailsHref = (activity: Activity) =>
  `${activity.kind === "excursion" ? "/excursions" : "/treks"}#${activity.slug}`;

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
            <Link className="activity-photo" href={detailsHref(activity)} tabIndex={-1} aria-hidden="true">
              {activity.photo && (
                <Photo
                  src={activity.photo.src}
                  alt=""
                  position={activity.photo.position}
                  sizes="(min-width: 1100px) 30vw, (min-width: 640px) 46vw, 100vw"
                />
              )}
              <span className="activity-kind">{activity.kind === "excursion" ? "Day excursion" : "Trek"}</span>
            </Link>
            <div className="activity-body">
              <p className="activity-meta">
                {activity.length}
                {activity.level && <> · {activity.level}</>}
              </p>
              <h3>
                <Link href={detailsHref(activity)}>{activity.title}</Link>
              </h3>
              {activity.startPoint && <p className="activity-start">Starts: {activity.startPoint}</p>}
              <div className="activity-foot">
                <p className="activity-price">
                  from <strong>{activity.price}</strong>
                  <span>per person</span>
                </p>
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
