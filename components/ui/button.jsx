import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-medium transition-all duration-180 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#315C48]/20 focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F5EF] disabled:pointer-events-none disabled:opacity-45 active:translate-y-0 active:scale-[0.985] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#315C48] text-white shadow-[0_1px_2px_rgba(37,42,38,0.16),0_4px_12px_-4px_rgba(49,92,72,0.42)] hover:bg-[#254936] hover:-translate-y-[0.5px] hover:shadow-[0_2px_4px_rgba(37,42,38,0.18),0_6px_16px_-4px_rgba(49,92,72,0.48)]",
        destructive:
          "bg-[#A3332C] text-white shadow-sm hover:bg-[#8A2923]",
        outline:
          "border border-[#E3E0D6] bg-white text-[#252A26] shadow-[0_1px_2px_rgba(37,42,38,0.03)] hover:bg-[#EFECE2]/70 hover:border-[#D2CEC0]",
        secondary:
          "bg-[#EFECE2] text-[#252A26] hover:bg-[#E4E0D3]",
        ghost:
          "text-[#777D75] hover:bg-[#EFECE2]/80 hover:text-[#252A26]",
        link: "text-[#315C48] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-[10px] px-6",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
