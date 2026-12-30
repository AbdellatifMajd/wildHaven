import type { ReactNode } from "react";
import Link from "next/link";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

type PanelProps = {
  title: string;
  description?: string;
  /** Page that shows everything. */
  link?: { href: string; label: string };
  children: ReactNode;
};

/** Titled block of a page made of several ones. */
export function Panel({ title, description, link, children }: PanelProps) {
  return (
    <Card className="min-w-0">
      <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {link && (
          <Link
            href={link.href}
            className="shrink-0 rounded-sm text-13 font-medium whitespace-nowrap text-foreground-secondary underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}

/** What a panel says when it has nothing to show. */
export const PanelNote = ({ children }: { children: ReactNode }) => (
  <p className="px-4 py-6 text-13 text-muted-foreground">{children}</p>
);
