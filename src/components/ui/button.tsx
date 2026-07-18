import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-cyan text-slate-950 shadow-glow hover:bg-mint",
        variant === "secondary" && "border border-white/12 bg-white/8 text-white hover:bg-white/14",
        variant === "ghost" && "text-slate-200 hover:bg-white/10",
        variant === "danger" && "bg-danger text-white hover:bg-red-400",
        className
      )}
      {...props}
    />
  );
}
