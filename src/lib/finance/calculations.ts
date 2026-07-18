import type { AppName, CashbackResult, CashbackRule, FxSpreadInput, ProfitComponent, ProfitSummary } from "./types";

export function calculateProgressiveCashback(
  app: AppName,
  monthlySpendBefore: number,
  transactionSpend: number,
  rules: CashbackRule[]
): CashbackResult {
  const appRules = rules.filter((rule) => rule.app === app).sort((a, b) => a.lowerBound - b.lowerBound);
  let remaining = Math.max(0, transactionSpend);
  let cursor = monthlySpendBefore;
  const slices = [];

  for (const rule of appRules) {
    if (remaining <= 0) break;
    const tierEnd = rule.upperBound ?? Number.POSITIVE_INFINITY;
    if (cursor >= tierEnd) continue;
    const sliceStart = Math.max(cursor, rule.lowerBound);
    const available = tierEnd - sliceStart;
    if (available <= 0) continue;
    const spend = Math.min(remaining, available);
    slices.push({
      from: sliceStart,
      to: sliceStart + spend,
      spend,
      rate: rule.cashbackRate,
      cashback: spend * rule.cashbackRate
    });
    remaining -= spend;
    cursor += spend;
  }

  return {
    expectedCashbackUsd: slices.reduce((sum, slice) => sum + slice.cashback, 0),
    slices,
    endingMonthlySpend: monthlySpendBefore + transactionSpend
  };
}

export function calculateMyrUsdSpread(input: FxSpreadInput) {
  const actualAllInRate = input.actualPaidAmount / input.actualReceivedUsd;
  const theoreticalMyrCost = input.actualReceivedUsd * input.marketRateMyrPerUsd;
  const signedSpreadMyr = input.actualPaidAmount - theoreticalMyrCost;
  const signedSpreadUsd = signedSpreadMyr / input.marketRateMyrPerUsd;
  return {
    actualAllInRate,
    theoreticalMyrCost,
    signedSpreadMyr,
    signedSpreadUsd,
    isGain: signedSpreadMyr < 0
  };
}

export function calculateCardFxSpreadMyrSpend(
  merchantMyrAmount: number,
  stablecoinDeductedUsd: number,
  marketRateMyrPerUsd: number
) {
  const theoreticalUsdCost = merchantMyrAmount / marketRateMyrPerUsd;
  const signedSpreadUsd = stablecoinDeductedUsd - theoreticalUsdCost;
  return {
    theoreticalUsdCost,
    signedSpreadUsd,
    isGain: signedSpreadUsd < 0
  };
}

export function calculateNetworkWear(sent: number, received: number) {
  return Math.max(0, sent - received);
}

export function summarizeProfit(components: ProfitComponent[], totalSpendingUsd: number): ProfitSummary {
  const grossCashbackUsd = components
    .filter((component) => component.kind === "cashback" || component.kind === "unrealized" || component.kind === "pending")
    .reduce((sum, component) => sum + Math.max(0, component.amountUsd), 0);
  const realizedCashbackUsd = components
    .filter((component) => component.kind === "cashback")
    .reduce((sum, component) => sum + component.amountUsd, 0);
  const unrealizedCashbackUsd = components
    .filter((component) => component.kind === "unrealized")
    .reduce((sum, component) => sum + component.amountUsd, 0);
  const pendingCashbackUsd = components
    .filter((component) => component.kind === "pending")
    .reduce((sum, component) => sum + component.amountUsd, 0);
  const totalFeesAndWearUsd = components
    .filter((component) => component.kind === "fee" || component.kind === "loss")
    .reduce((sum, component) => sum + Math.abs(component.amountUsd), 0);
  const actualNetProfitUsd = components
    .filter((component) => component.kind !== "unrealized" && component.kind !== "pending")
    .reduce((sum, component) => sum + component.amountUsd, 0);
  const actualNetProfitMyr = components
    .filter((component) => component.kind !== "unrealized" && component.kind !== "pending")
    .reduce((sum, component) => sum + component.amountMyr, 0);

  return {
    grossCashbackUsd,
    realizedCashbackUsd,
    unrealizedCashbackUsd,
    pendingCashbackUsd,
    totalFeesAndWearUsd,
    actualNetProfitUsd,
    actualNetProfitMyr,
    effectiveNetReturnPct: totalSpendingUsd > 0 ? actualNetProfitUsd / totalSpendingUsd : 0,
    components
  };
}

export function plasmaRewardAccounting(input: {
  displayedUsdValue: number;
  xplValueAtPayout?: number;
  actualUsdAfterSellingXpl?: number;
  pendingXplUsd?: number;
}) {
  const estimatedRewardValue = input.xplValueAtPayout ?? input.displayedUsdValue;
  const sold = typeof input.actualUsdAfterSellingXpl === "number";
  const realized = sold ? input.actualUsdAfterSellingXpl ?? 0 : 0;
  const unrealized = sold ? 0 : estimatedRewardValue;
  const xplPriceGainLoss = sold ? realized - estimatedRewardValue : 0;
  return {
    estimatedRewardValue,
    realized,
    unrealized,
    pending: input.pendingXplUsd ?? 0,
    xplPriceGainLoss
  };
}

export function stablecoinConversionGainLoss(usdcAmount: number, usdtReceived: number) {
  return usdtReceived - usdcAmount;
}
