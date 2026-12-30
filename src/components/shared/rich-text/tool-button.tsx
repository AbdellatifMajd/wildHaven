"use client";

import type { ComponentProps } from "react";
import { Toolbar } from "radix-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type ToolButtonProps = Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  /** Its name, when it only shows an icon. */
  label?: string;
  /** Whether the text at the cursor has this format; nothing for a button that is not a format. */
  isOn?: boolean;
};

export function ToolButton({ label, isOn, className, ...props }: ToolButtonProps) {
  return (
    <Toolbar.Button asChild>
      <Button
        type="button"
        variant="ghost"
        size={label ? "icon-sm" : "sm"}
        aria-label={label}
        title={label}
        aria-pressed={isOn}
        className={cn(isOn && "bg-selected text-foreground hover:bg-selected", className)}
        {...props}
      />
    </Toolbar.Button>
  );
}
