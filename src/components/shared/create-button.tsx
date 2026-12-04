"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type CreateButtonProps = { label: string } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

/**
 * Primary "create" action of a page header. On phones only the icon is shown (the
 * label stays available to screen readers), so the action keeps its place on the
 * title row.
 */
export function CreateButton({ label, href, onClick }: CreateButtonProps) {
  const content = (
    <>
      <Plus aria-hidden="true" />
      <span className="max-sm:sr-only">{label}</span>
    </>
  );
  const compact = "max-sm:size-8.5 max-sm:px-0";

  if (href !== undefined) {
    return (
      <Button asChild className={compact}>
        <Link href={href}>{content}</Link>
      </Button>
    );
  }
  return (
    <Button onClick={onClick} className={compact}>
      {content}
    </Button>
  );
}
