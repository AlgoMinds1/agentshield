import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315C48]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F5EF] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#315C48] text-white shadow-[0_1px_2px_rgba(37,42,38,0.12)] hover:bg-[#254936]",
        destructive:
          "bg-[#A3332C] text-white shadow-sm hover:bg-[#8A2923]",
        outline:
          "border border-[#E3E0D6] bg-white text-[#252A26] hover:bg-[#EFECE2] hover:border-[#D5D1C5]",
        secondary:
          "bg-[#EFECE2] text-[#252A26] hover:bg-[#E5E1D4]",
        ghost: "text-[#777D75] hover:bg-[#EFECE2] hover:text-[#252A26]",
        link: "text-[#315C48] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6",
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
