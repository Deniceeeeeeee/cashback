export type SimpleRoute = "plasma" | "etherfi";

export type SimpleFeeInput = {
  fundingMyrPaid: number;
  fundingUsdReceived: number;
  merchantMyrAmount: number;
  usdDeducted: number;
  cashbackUsd: number;
  referralBenefitPct?: number;
  fixedTransferFeeUsd?: number;
  networkFeeUsd?: number;
  otherFeeUsd?: number;
};

export type SimpleFeeResult = {
  fundingRateMyrPerUsd: number;
  cardSpendingRateMyrPerUsd: number;
  actualPurchaseCostMyr: number;
  totalFxAndFeeCostMyr: number;
  cashbackValueMyr: number;
  referralBenefitMyr: number;
  totalCashbackValueMyr: number;
  netCashbackProfitMyr: number;
  advertisedCashbackRate: number;
  baseActualCashbackRate: number;
  actualCashbackRate: number;
  extraFeesUsd: number;
  extraFeesMyr: number;
  netCashbackUsdEquivalent: number;
  hiddenFxFeeUsd: number;
  hiddenFxLossPct: number;
  visibleFeesUsd: number;
  totalFeesAndLossUsd: number;
  netCashbackMyr: number;
  cashbackPctBeforeFees: number;
  correctedCashbackPct: number;
};

const clean = (value: number | undefined) => (Number.isFinite(value) ? Number(value) : 0);

export function calculateSimpleCashback(input: SimpleFeeInput): SimpleFeeResult {
  const fundingMyrPaid = clean(input.fundingMyrPaid);
  const fundingUsdReceived = clean(input.fundingUsdReceived);
  const merchantMyrAmount = clean(input.merchantMyrAmount);
  const usdDeducted = clean(input.usdDeducted);
  const cashbackUsd = clean(input.cashbackUsd);
  const referralBenefitPct = clean(input.referralBenefitPct);
  const referralBenefitRate = referralBenefitPct / 100;
  const extraFeesUsd = clean(input.fixedTransferFeeUsd) + clean(input.networkFeeUsd) + clean(input.otherFeeUsd);

  const fundingRateMyrPerUsd = fundingUsdReceived > 0 ? fundingMyrPaid / fundingUsdReceived : 0;
  const cardSpendingRateMyrPerUsd = usdDeducted > 0 ? merchantMyrAmount / usdDeducted : 0;
  const extraFeesMyr = extraFeesUsd * fundingRateMyrPerUsd;
  const actualPurchaseCostMyr = (usdDeducted + extraFeesUsd) * fundingRateMyrPerUsd;
  const totalFxAndFeeCostMyr = actualPurchaseCostMyr - merchantMyrAmount;
  const cashbackValueMyr = cashbackUsd * fundingRateMyrPerUsd;
  const referralBenefitMyr = merchantMyrAmount * referralBenefitRate;
  const totalCashbackValueMyr = cashbackValueMyr + referralBenefitMyr;
  const netCashbackProfitMyr = totalCashbackValueMyr - totalFxAndFeeCostMyr;
  const advertisedCashbackRate = usdDeducted > 0 ? cashbackUsd / usdDeducted : 0;
  const baseActualCashbackRate = merchantMyrAmount > 0 ? (cashbackValueMyr - totalFxAndFeeCostMyr) / merchantMyrAmount : 0;
  const actualCashbackRate = merchantMyrAmount > 0 ? netCashbackProfitMyr / merchantMyrAmount : 0;
  const netCashbackUsdEquivalent = fundingRateMyrPerUsd > 0 ? netCashbackProfitMyr / fundingRateMyrPerUsd : 0;

  const hiddenFxFeeUsd = fundingRateMyrPerUsd > 0 ? totalFxAndFeeCostMyr / fundingRateMyrPerUsd : 0;
  const hiddenFxLossPct = usdDeducted > 0 ? hiddenFxFeeUsd / usdDeducted : 0;

  return {
    fundingRateMyrPerUsd,
    cardSpendingRateMyrPerUsd,
    actualPurchaseCostMyr,
    totalFxAndFeeCostMyr,
    cashbackValueMyr,
    referralBenefitMyr,
    totalCashbackValueMyr,
    netCashbackProfitMyr,
    advertisedCashbackRate,
    baseActualCashbackRate,
    actualCashbackRate,
    extraFeesUsd,
    extraFeesMyr,
    netCashbackUsdEquivalent,
    hiddenFxFeeUsd,
    hiddenFxLossPct,
    visibleFeesUsd: extraFeesUsd,
    totalFeesAndLossUsd: hiddenFxFeeUsd,
    netCashbackMyr: netCashbackProfitMyr,
    cashbackPctBeforeFees: advertisedCashbackRate,
    correctedCashbackPct: actualCashbackRate
  };
}

export function toNumber(value: FormDataEntryValue | string | number | null | undefined) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}
