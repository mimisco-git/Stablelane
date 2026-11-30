import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold outline-none transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-bold text-primary-foreground hover:-translate-y-0.5 hover:shadow-[0_0_50px_rgba(208,251,103,.3)]",
        outline:
          "border border-white/10 bg-white/[0.04] text-foreground hover:border-white/20 hover:bg-white/[0.07]",
        ghost: "text-muted-foreground hover:bg-white/5 hover:text-foreground",
        link: "text-muted-foreground underline-offset-4 hover:text-primary hover:underline",
      },
      size: {
        sm: "h-9 px-4 text-[0.83rem] [&_svg]:size-3.5",
        default: "h-11 px-6 text-[0.92rem] [&_svg]:size-4",
        lg: "h-14 px-8 text-[1rem] [&_svg]:size-[18px]",
        xl: "h-16 px-11 text-[1.08rem] [&_svg]:size-5",
        icon: "size-9 [&_svg]:size-4",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
