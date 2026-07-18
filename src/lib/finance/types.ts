export type AppName = "plasma" | "etherfi";

export type CashbackRule = {
  app: AppName;
  membershipTier: "core";
  lowerBound: number;
  upperBound: number | null;
  cashbackRate: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type TierSlice = {
  from: number;
  to: number;
  spend: number;
  rate: number;
  cashback: number;
};

export type CashbackResult = {
  expectedCashbackUsd: number;
  slices: TierSlice[];
  endingMonthlySpend: number;
};

export type FxSpreadInput = {
  actualPaidAmount: number;
  actualReceivedUsd: number;
  marketRateMyrPerUsd: number;
};

export type ProfitComponent = {
  label: string;
  amountUsd: number;
  amountMyr: number;
  kind: "cashback" | "gain" | "fee" | "loss" | "unrealized" | "pending";
};

export type ProfitSummary = {
  grossCashbackUsd: number;
  realizedCashbackUsd: number;
  unrealizedCashbackUsd: number;
  pendingCashbackUsd: number;
  totalFeesAndWearUsd: number;
  actualNetProfitUsd: number;
  actualNetProfitMyr: number;
  effectiveNetReturnPct: number;
  components: ProfitComponent[];
};
