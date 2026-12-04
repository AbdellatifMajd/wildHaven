import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

/** Neutral badges only: colour is carried by StatusBadge's dot, never by the badge itself. */
const badgeVariants = cva(
  "inline-flex h-5.5 w-fit shrink-0 items-center gap-1.5 rounded-sm border px-1.5 text-xs leading-none font-medium whitespace-nowrap [&>svg]:size-3 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        outline: "border-border bg-background text-foreground-secondary",
        muted: "border-transparent bg-muted text-foreground-secondary",
        solid: "border-transparent bg-primary text-primary-foreground",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
