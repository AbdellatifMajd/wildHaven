import * as React from "react";
import { cn } from "@/utils/cn";

/** Shared look of text fields (Input, Textarea, Select trigger). */
export const fieldClassName = cn(
  "w-full min-w-0 rounded-md border border-input bg-background text-base text-foreground transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-muted-foreground",
  "hover:border-border-strong focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/15",
  "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/15",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
);

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClassName, "flex h-8.5 px-2.5 md:text-13", className)}
      {...props}
    />
  );
}

export { Input };
