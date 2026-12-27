import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-blue-400/25 bg-blue-500/10 text-blue-300",
        secondary:
          "border-slate-700/80 bg-slate-800/70 text-slate-300",
        success:
          "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
        warning:
          "border-amber-400/25 bg-amber-500/10 text-amber-300",
        destructive:
          "border-rose-400/25 bg-rose-500/10 text-rose-300",
        purple:
          "border-violet-400/25 bg-violet-500/10 text-violet-300",
        outline:
          "border-border bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
