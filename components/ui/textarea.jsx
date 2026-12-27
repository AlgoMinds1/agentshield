import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[96px] w-full rounded-lg border border-[#E3E0D6] bg-[#FAF9F5] px-3.5 py-3 text-sm text-[#252A26] placeholder:text-[#777D75]/75 transition-all duration-150 focus-visible:border-[#315C48] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/20 disabled:cursor-not-allowed disabled:opacity-50 resize-y",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
