import type { AppName, CashbackRule } from "./types";

export const coreCashbackRules: CashbackRule[] = [
  { app: "plasma", membershipTier: "core", lowerBound: 0, upperBound: 1000, cashbackRate: 0.03, effectiveFrom: "2024-01-01" },
  { app: "plasma", membershipTier: "core", lowerBound: 1000, upperBound: 2000, cashbackRate: 0.02, effectiveFrom: "2024-01-01" },
  { app: "plasma", membershipTier: "core", lowerBound: 2000, upperBound: 3000, cashbackRate: 0.01, effectiveFrom: "2024-01-01" },
  { app: "plasma", membershipTier: "core", lowerBound: 3000, upperBound: null, cashbackRate: 0.0025, effectiveFrom: "2024-01-01" },
  { app: "etherfi", membershipTier: "core", lowerBound: 0, upperBound: 2000, cashbackRate: 0.03, effectiveFrom: "2024-01-01" },
  { app: "etherfi", membershipTier: "core", lowerBound: 2000, upperBound: 3000, cashbackRate: 0.01, effectiveFrom: "2024-01-01" },
  { app: "etherfi", membershipTier: "core", lowerBound: 3000, upperBound: null, cashbackRate: 0.005, effectiveFrom: "2024-01-01" }
];

export function monthKey(date: string, timeZone = "Asia/Kuala_Lumpur") {
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit"
  }).format(new Date(`${date}T12:00:00Z`));
  return local;
}

export function rulesForDate(rules: CashbackRule[], app: AppName, date: string) {
  const at = new Date(`${date}T00:00:00Z`).getTime();
  return rules
    .filter((rule) => {
      if (rule.app !== app || rule.membershipTier !== "core") return false;
      const from = new Date(`${rule.effectiveFrom}T00:00:00Z`).getTime();
      const to = rule.effectiveTo ? new Date(`${rule.effectiveTo}T23:59:59Z`).getTime() : Number.POSITIVE_INFINITY;
      return from <= at && at <= to;
    })
    .sort((a, b) => a.lowerBound - b.lowerBound);
}
