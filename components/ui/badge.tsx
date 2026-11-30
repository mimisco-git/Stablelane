import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-bold uppercase tracking-[0.08em] [&_svg]:size-3 [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        live: "bg-[rgba(86,214,139,.15)] text-[var(--accent-2)]",
        soft: "border border-[rgba(208,251,103,.2)] bg-[rgba(208,251,103,.06)] text-primary",
        outline: "border border-white/10 text-muted-foreground",
      },
      size: {
        sm: "px-2.5 py-1 text-[0.66rem]",
        default: "px-4 py-2 text-[0.72rem] tracking-[0.12em]",
      },
    },
    defaultVariants: { variant: "default", size: "sm" },
  },
);

function Badge({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}

export { Badge, badgeVariants };
