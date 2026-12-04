import { useId, type ReactNode } from "react";
import { cn } from "@/utils/cn";

type FormSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
};

/** A bordered group of related fields with a compact heading (one frame, no inner separator). */
export function FormSection({ title, description, children, className }: FormSectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="rounded-md border p-4 sm:p-5">
      <div className="mb-4">
        <h2 id={headingId} className="text-15 font-semibold">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-13 text-muted-foreground">{description}</p>}
      </div>
      <div className={cn("grid gap-4", className)}>{children}</div>
    </section>
  );
}
