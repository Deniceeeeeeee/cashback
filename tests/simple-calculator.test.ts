import { describe, expect, it } from "vitest";
import { calculateSimpleCashback } from "@/lib/finance/simple-calculator";

describe("simple Flowback funding-rate calculator", () => {
  it("calculates actual cashback rate from the funding-rate example", () => {
    const result = calculateSimpleCashback({
      fundingMyrPaid: 4150,
      fundingUsdReceived: 1000,
      merchantMyrAmount: 412,
      usdDeducted: 102,
      cashbackUsd: 3.06
    });

    expect(result.fundingRateMyrPerUsd).toBeCloseTo(4.15);
    expect(result.cardSpendingRateMyrPerUsd).toBeCloseTo(4.0392);
    expect(result.actualPurchaseCostMyr).toBeCloseTo(423.3);
    expect(result.totalFxAndFeeCostMyr).toBeCloseTo(11.3);
    expect(result.cashbackValueMyr).toBeCloseTo(12.699);
    expect(result.netCashbackProfitMyr).toBeCloseTo(1.399);
    expect(result.advertisedCashbackRate).toBeCloseTo(0.03);
    expect(result.actualCashbackRate).toBeCloseTo(0.0034, 3);
  });

  it("includes extra transfer fees in actual purchase cost", () => {
    const result = calculateSimpleCashback({
      fundingMyrPaid: 4150,
      fundingUsdReceived: 1000,
      merchantMyrAmount: 412,
      usdDeducted: 102,
      cashbackUsd: 3.06,
      fixedTransferFeeUsd: 1,
      otherFeeUsd: 0.5
    });

    expect(result.extraFeesUsd).toBeCloseTo(1.5);
    expect(result.extraFeesMyr).toBeCloseTo(6.225);
    expect(result.actualPurchaseCostMyr).toBeCloseTo(429.525);
    expect(result.netCashbackProfitMyr).toBeCloseTo(-4.826);
  });

  it("handles a card FX gain when actual funded cost is lower than merchant MYR amount", () => {
    const result = calculateSimpleCashback({
      fundingMyrPaid: 4000,
      fundingUsdReceived: 1000,
      merchantMyrAmount: 412,
      usdDeducted: 100,
      cashbackUsd: 3
    });

    expect(result.totalFxAndFeeCostMyr).toBeCloseTo(-12);
    expect(result.netCashbackProfitMyr).toBeCloseTo(24);
    expect(result.actualCashbackRate).toBeCloseTo(24 / 412);
  });

  it("adds referral benefit percentage on top of real cashback", () => {
    const result = calculateSimpleCashback({
      fundingMyrPaid: 4150,
      fundingUsdReceived: 1000,
      merchantMyrAmount: 412,
      usdDeducted: 102,
      cashbackUsd: 3.06,
      referralBenefitPct: 1
    });

    expect(result.referralBenefitMyr).toBeCloseTo(4.12);
    expect(result.totalCashbackValueMyr).toBeCloseTo(16.819);
    expect(result.baseActualCashbackRate).toBeCloseTo(0.0034, 3);
    expect(result.actualCashbackRate).toBeCloseTo(result.baseActualCashbackRate + 0.01);
  });

  it("calculates the JPJ transaction using the net USD received after the funding fee", () => {
    const result = calculateSimpleCashback({
      fundingMyrPaid: 6000,
      fundingUsdReceived: 1449.06,
      merchantMyrAmount: 575.2,
      usdDeducted: 139.87,
      cashbackUsd: 5.59
    });

    expect(result.fundingRateMyrPerUsd).toBeCloseTo(4.140615, 6);
    expect(result.actualPurchaseCostMyr).toBeCloseTo(579.147861, 6);
    expect(result.totalFxAndFeeCostMyr).toBeCloseTo(3.947861, 6);
    expect(result.cashbackValueMyr).toBeCloseTo(23.14604, 5);
    expect(result.netCashbackProfitMyr).toBeCloseTo(19.198178, 6);
    expect(result.advertisedCashbackRate).toBeCloseTo(0.03996, 4);
    expect(result.actualCashbackRate).toBeCloseTo(0.0333765, 6);
  });
});
