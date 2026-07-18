import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "good" | "bad" | "pending" }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase tracking-wider text-slate-400">{label}</div>
      <div className={cn("mt-2 font-display text-2xl font-bold", tone === "good" && "text-mint", tone === "bad" && "text-danger", tone === "pending" && "text-warning")}>{value}</div>
    </Card>
  );
}
