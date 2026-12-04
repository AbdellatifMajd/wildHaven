import type { ReactNode } from "react";

type DetailItem = { label: string; value: ReactNode; wide?: boolean };

/** Label/value pairs for detail dialogs. */
export function DetailList({ items }: { items: readonly DetailItem[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className={item.wide ? "sm:col-span-2" : undefined}>
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 text-13 break-words text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
