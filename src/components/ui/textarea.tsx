import * as React from "react";
import { cn } from "@/utils/cn";
import { fieldClassName } from "./input";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldClassName,
        "flex field-sizing-content min-h-20 px-2.5 py-2 leading-relaxed md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
