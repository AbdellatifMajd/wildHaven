import type { ReactNode } from "react";
import Link from "next/link";
import { AppImage } from "./app-image";

type ContentRowProps = {
  photo: string | null | undefined;
  /** CSS object-position of the photo. */
  position?: string;
  name: string;
  /** Level of the name: `h3` under a title of the page. */
  heading?: "h2" | "h3";
  /** Where it is edited; absent for a role that only reads it. */
  href?: string;
  /** Online or not. */
  badge: ReactNode;
  /** What it is, next to its state: "Trek · 4 jours". */
  details?: string;
  /** What is left to do, a line each. */
  notes?: readonly string[];
  /** The most useful actions, when there is room: `menu` has them all. */
  shortcuts?: ReactNode;
  menu?: ReactNode;
};

/** One content in a list: its photo, its name, its state, what is left to do, and what can be done with it. */
export function ContentRow({ photo, position, name, heading: Heading = "h2", href, badge, details, notes = [], shortcuts, menu }: ContentRowProps) {
  return (
    <li className="flex items-start gap-3 p-3 sm:gap-4">
      <div className="relative aspect-3/2 w-18 shrink-0 overflow-hidden rounded-sm border bg-muted sm:w-27">
        <AppImage src={photo} alt="" sizes="108px" position={position} />
      </div>
      <div className="min-w-0 flex-1">
        <Heading className="text-sm leading-snug font-semibold break-words">
          {href ? (
            <Link
              href={href}
              className="-my-1 inline-block rounded-sm py-1 outline-none hover:underline hover:underline-offset-2 focus-visible:ring-[3px] focus-visible:ring-ring/40 touch:-my-3 touch:py-3"
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </Heading>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-13 text-foreground-secondary">
          {badge}
          {details && <span className="min-w-0 break-words">{details}</span>}
        </div>
        {notes.length > 0 && (
          <ul className="mt-1.5 grid grid-cols-1 gap-0.5 text-13 text-foreground-secondary">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {shortcuts && <div className="hidden gap-1.5 md:flex">{shortcuts}</div>}
        {menu}
      </div>
    </li>
  );
}
