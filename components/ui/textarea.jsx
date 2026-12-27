import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[100px] w-full rounded-[10px] border border-[#E3E0D6] bg-[#FAF9F5] px-4 py-3 text-sm leading-relaxed text-[#252A26] placeholder:text-[#777D75]/70 shadow-[inset_0_1px_2px_rgba(37,42,38,0.03)] transition-all duration-180 focus-visible:border-[#315C48] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/15 disabled:cursor-not-allowed disabled:opacity-50 resize-y",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
