"use client";

import { useState, type ReactNode } from "react";

type Group = { key: string; label: string; title: string; intro: string; content: ReactNode };

/** Length filter buttons and the trek groups they show or hide. */
export function TrekFilters({
  groups,
  allLabel,
  filterLabel,
}: {
  groups: readonly Group[];
  /** "All treks and tours" */
  allLabel: string;
  /** Name of the button group: "Filter by length" */
  filterLabel: string;
}) {
  const [active, setActive] = useState("all");
  const buttons = [{ key: "all", label: allLabel }, ...groups];

  return (
    <>
      <div className="tabs filters" role="group" aria-label={filterLabel}>
        {buttons.map((button) => (
          <button
            key={button.key}
            type="button"
            aria-pressed={active === button.key}
            onClick={() => setActive(button.key)}
          >
            {button.label}
          </button>
        ))}
      </div>
      {groups.map((group) => (
        <section
          key={group.key}
          className="section group"
          data-group={group.key}
          hidden={active !== "all" && active !== group.key}
        >
          <h2 className="group-title">{group.title}</h2>
          <p className="group-intro">{group.intro}</p>
          {group.content}
        </section>
      ))}
    </>
  );
}
