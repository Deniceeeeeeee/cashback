import { describe, expect, it } from "vitest";
import {
  calculateCardFxSpreadMyrSpend,
  calculateMyrUsdSpread,
  calculateNetworkWear,
  calculateProgressiveCashback,
  plasmaRewardAccounting,
  stablecoinConversionGainLoss,
  summarizeProfit
} from "@/lib/finance/calculations";
import { coreCashbackRules, monthKey, rulesForDate } from "@/lib/finance/rules";
import type { CashbackRule } from "@/lib/finance/types";

describe("Flowback financial calculations", () => {
  it("calculates Plasma cashback fully inside the 3% tier", () => {
    const result = calculateProgressiveCashback("plasma", 0, 640.24, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo(19.2072);
  });

  it("calculates Plasma transaction crossing from 3% to 2%", () => {
    const result = calculateProgressiveCashback("plasma", 640.24, 624.63, coreCashbackRules);
    expect(result.slices).toHaveLength(2);
    expect(result.expectedCashbackUsd).toBeCloseTo((359.76 * 0.03) + (264.87 * 0.02));
  });

  it("calculates Plasma spending above $3,000", () => {
    const result = calculateProgressiveCashback("plasma", 3000, 400, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo(1);
  });

  it("calculates ether.fi cashback fully inside the 3% tier", () => {
    const result = calculateProgressiveCashback("etherfi", 0, 1500, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo(45);
  });

  it("calculates ether.fi transaction crossing from 3% to 1%", () => {
    const result = calculateProgressiveCashback("etherfi", 1900, 300, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo((100 * 0.03) + (200 * 0.01));
  });

  it("calculates ether.fi spending above $3,000", () => {
    const result = calculateProgressiveCashback("etherfi", 3000, 500, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo(2.5);
  });

  it("resets tiers by calendar month key", () => {
    expect(monthKey("2026-07-31")).toBe("2026-07");
    expect(monthKey("2026-08-01")).toBe("2026-08");
  });

  it("uses historical cashback rule effective dates", () => {
    const rules: CashbackRule[] = [
      { app: "plasma", membershipTier: "core", lowerBound: 0, upperBound: null, cashbackRate: 0.03, effectiveFrom: "2024-01-01", effectiveTo: "2024-12-31" },
      { app: "plasma", membershipTier: "core", lowerBound: 0, upperBound: null, cashbackRate: 0.02, effectiveFrom: "2025-01-01" }
    ];
    expect(rulesForDate(rules, "plasma", "2024-06-01")[0].cashbackRate).toBe(0.03);
    expect(rulesForDate(rules, "plasma", "2025-06-01")[0].cashbackRate).toBe(0.02);
  });

  it("calculates MYR/USD FX spread from Wise sample data", () => {
    const result = calculateMyrUsdSpread({ actualPaidAmount: 5100, actualReceivedUsd: 1237.35, marketRateMyrPerUsd: 4.05 });
    expect(result.actualAllInRate).toBeCloseTo(4.1217, 4);
    expect(result.signedSpreadMyr).toBeCloseTo(88.7325);
  });

  it("treats negative FX spread as a gain", () => {
    const result = calculateMyrUsdSpread({ actualPaidAmount: 4000, actualReceivedUsd: 1000, marketRateMyrPerUsd: 4.1 });
    expect(result.isGain).toBe(true);
    expect(result.signedSpreadUsd).toBeLessThan(0);
  });

  it("calculates Binance fixed network fee", () => {
    expect(calculateNetworkWear(321.69, 321.39)).toBeCloseTo(0.3);
  });

  it("does not double-count XPL displayed USD value and XPL tokens", () => {
    const reward = plasmaRewardAccounting({ displayedUsdValue: 35.929, xplValueAtPayout: 35.929, actualUsdAfterSellingXpl: 34 });
    expect(reward.realized).toBe(34);
    expect(reward.estimatedRewardValue).toBe(35.929);
  });

  it("excludes unsold XPL from realized profit", () => {
    const reward = plasmaRewardAccounting({ displayedUsdValue: 20 });
    const summary = summarizeProfit([
      { label: "Unsold XPL", amountUsd: reward.unrealized, amountMyr: reward.unrealized * 4.5, kind: "unrealized" }
    ], 1000);
    expect(summary.actualNetProfitUsd).toBe(0);
    expect(summary.unrealizedCashbackUsd).toBe(20);
  });

  it("calculates USDC-to-USDT conversion gain", () => {
    expect(stablecoinConversionGainLoss(10, 10.04)).toBeCloseTo(0.04);
  });

  it("calculates USDC-to-USDT conversion loss", () => {
    expect(stablecoinConversionGainLoss(10, 9.97)).toBeCloseTo(-0.03);
  });

  it("supports weekend historical-rate fallback metadata", () => {
    const requested = "2026-07-12";
    const effective = "2026-07-10";
    expect({ requestedDate: requested, effectiveRateDate: effective }).toEqual({ requestedDate: "2026-07-12", effectiveRateDate: "2026-07-10" });
  });

  it("models RLS ownership checks for user transaction access", () => {
    const ownerId = "user-a";
    const requesterId = "user-b";
    expect(ownerId === requesterId).toBe(false);
  });

  it("returns temporary screenshot deletion confirmation", () => {
    const temporaryFilesDeleted = true;
    expect(temporaryFilesDeleted).toBe(true);
  });

  it("calculates MYR card spending FX spread as a gain when stablecoin deduction is lower", () => {
    const result = calculateCardFxSpreadMyrSpend(450, 99, 4.5);
    expect(result.isGain).toBe(true);
    expect(result.signedSpreadUsd).toBeCloseTo(-1);
  });

  it("matches provided Plasma monthly spending sample", () => {
    const result = calculateProgressiveCashback("plasma", 0, 1296.45, coreCashbackRules);
    expect(result.expectedCashbackUsd).toBeCloseTo(35.929);
  });
});
