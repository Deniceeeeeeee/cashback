import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-white/10 bg-panel p-5 shadow-glow backdrop-blur-xl", className)} {...props} />;
}
