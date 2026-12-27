import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap transition-colors duration-150",
  {
    variants: {
      variant: {
        default: "bg-[#E1EADF] text-[#315C48]",
        safe: "bg-[#DCEBDD] text-[#245C38]",
        success: "bg-[#DCEBDD] text-[#245C38]",
        blocked: "bg-[#F5DEDA] text-[#A3332C]",
        destructive: "bg-[#F5DEDA] text-[#A3332C]",
        warning: "bg-[#F5E9CE] text-[#8B5A16]",
        info: "bg-[#DFE9F3] text-[#315D85]",
        secondary: "bg-[#EFECE2] text-[#777D75]",
        outline: "border-[#E3E0D6] bg-white text-[#777D75]",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
