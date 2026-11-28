import { toNumber } from "@/lib/finance/simple-calculator";

export type ParsedTransactionPhoto = {
  date?: string;
  currencyCode?: string;
  myrAmount?: number;
  usdDeducted?: number;
  fundingMyrPaid?: number;
  fundingUsdReceived?: number;
  appMyrPerUsd?: number;
  cashbackUsd?: number;
  fixedTransferFeeUsd?: number;
  networkFeeUsd?: number;
  conversionFeeMyr?: number;
  note?: string;
  rawText: string;
  confidence: number;
  detectedRates: number[];
  detectedAmounts: string[];
};

function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

const foreignCurrencyCodes = ["USD", "USDT", "USDC", "SGD", "EUR", "GBP", "AUD", "CAD", "JPY", "CNY", "HKD", "THB", "IDR", "TWD", "KRW", "PHP", "VND"];
const foreignCurrencySymbol = `(?:US\\$|S\\$|€|£|¥|${foreignCurrencyCodes.join("|")}|\\$)`;

function normalizeCurrencyCode(value: string | undefined) {
  const code = (value || "USD").toUpperCase();
  if (code === "RM" || code === "MYR") return "MYR";
  if (code === "US$" || code === "$") return "USD";
  if (code === "S$") return "SGD";
  if (code === "€") return "EUR";
  if (code === "£") return "GBP";
  if (code === "¥") return "JPY";
  return foreignCurrencyCodes.includes(code) ? code : "USD";
}

function parseCurrencyCode(text: string) {
  const explicit = text.match(new RegExp(`\\b(${foreignCurrencyCodes.join("|")})\\b`, "i"));
  if (explicit) return normalizeCurrencyCode(explicit[1]);
  if (text.includes("S$")) return "SGD";
  if (text.includes("€")) return "EUR";
  if (text.includes("£")) return "GBP";
  if (text.includes("¥")) return "JPY";
  return "USD";
}

function parseDate(text: string) {
  if (/\btoday\b/i.test(text)) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const iso = text.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
  if (iso) {
    const [, year, month, day] = iso;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const dmy = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b/);
  if (dmy) {
    const [, day, month, year] = dmy;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const monthNames: Record<string, string> = {
    jan: "01",
    january: "01",
    feb: "02",
    february: "02",
    mar: "03",
    march: "03",
    apr: "04",
    april: "04",
    may: "05",
    jun: "06",
    june: "06",
    jul: "07",
    july: "07",
    aug: "08",
    august: "08",
    sep: "09",
    sept: "09",
    september: "09",
    oct: "10",
    october: "10",
    nov: "11",
    november: "11",
    dec: "12",
    december: "12"
  };
  const namedDayFirst = text.match(/\b([0-9]{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(20\d{2})\b/i);
  if (namedDayFirst) {
    const [, day, monthName, year] = namedDayFirst;
    return `${year}-${monthNames[monthName.toLowerCase()]}-${day.padStart(2, "0")}`;
  }

  const named = text.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+([0-9]{1,2})(?:,\s*(20\d{2}))?\b/i);
  if (named) {
    const [, monthName, day, year] = named;
    const currentYear = new Date().getFullYear();
    return `${year ?? currentYear}-${monthNames[monthName.toLowerCase()]}-${day.padStart(2, "0")}`;
  }

  return undefined;
}

function nearbyAmount(text: string, keywords: string[], currency: "myr" | "usd") {
  const escaped = keywords.join("|");
  const symbol = currency === "myr" ? "(?:RM|MYR)" : foreignCurrencySymbol;
  const after = new RegExp(`(?:${escaped})[^\\d]{0,35}${symbol}\\s*([0-9][0-9,.]*)`, "i");
  const before = new RegExp(`${symbol}\\s*([0-9][0-9,.]*)[^A-Za-z0-9]{0,35}(?:${escaped})`, "i");
  const suffixAfter = new RegExp(`(?:${escaped})[^\\d]{0,35}([0-9][0-9,.]*)\\s*${symbol}`, "i");
  const suffixBefore = new RegExp(`([0-9][0-9,.]*)\\s*${symbol}[^A-Za-z0-9]{0,35}(?:${escaped})`, "i");
  const match = text.match(after) ?? text.match(before) ?? text.match(suffixAfter) ?? text.match(suffixBefore);
  if (!match) return undefined;
  const value = toNumber(match[1]);
  return value > 0 ? value : undefined;
}

function allCurrencyAmounts(text: string) {
  const amountText = withoutPercentageLabels(text);
  const prefix = Array.from(amountText.matchAll(new RegExp(`\\b(RM|MYR|${foreignCurrencySymbol})\\s*[-+]?([0-9][0-9,.]*)`, "gi"))).map((match) => `${normalizeCurrencyCode(match[1])} ${match[2]}`);
  const suffix = Array.from(amountText.matchAll(new RegExp(`\\b[-+]?([0-9][0-9,.]*)\\s*(MYR|${foreignCurrencyCodes.join("|")})\\b`, "gi"))).map((match) => `${normalizeCurrencyCode(match[2])} ${match[1]}`);
  return Array.from(new Set([...prefix, ...suffix]));
}

function withoutPercentageLabels(text: string) {
  return text
    .replace(new RegExp(`\\b(?:${foreignCurrencyCodes.join("|")})\\s+\\d+(?:\\.\\d+)?\\s*%`, "gi"), " ")
    .replace(/\b\d+(?:\.\d+)?\s*%/g, " ");
}

function parseRates(text: string) {
  const rateMatches = Array.from(text.matchAll(/\b([3-6]\.\d{2,6})\b/g))
    .map((match) => Number(match[1]))
    .filter((rate) => Number.isFinite(rate));
  return Array.from(new Set(rateMatches));
}

function guessMyrAmount(text: string) {
  const direct = nearbyAmount(text, ["merchant charge", "merchant purchase", "purchase", "amount", "paid", "spend", "spent", "transaction", "merchant", "deducted", "total"], "myr");
  if (direct) return direct;
  const match = text.match(/\b(?:RM|MYR)\s*([0-9][0-9,.]*)/i);
  const value = match ? toNumber(match[1]) : 0;
  return value > 0 ? value : undefined;
}

function guessFundingMyrPaid(text: string) {
  return nearbyAmount(text, ["you pay", "you paid", "paid", "send", "you send", "from", "total paid", "total to pay", "source amount", "debit", "fund"], "myr");
}

function guessFundingUsdReceived(text: string) {
  const direct = nearbyAmount(text, ["converted to", "you receive", "you received", "received", "recipient gets", "recipient receives", "gets", "receive", "funded", "credited"], "usd");
  if (direct) return direct;
  if (!new RegExp(`\\b(converted|receive|received|recipient|funded|credited|moved|to\\s+(?:${foreignCurrencyCodes.join("|")}))\\b`, "i").test(text)) return undefined;
  const usdAmounts = Array.from(text.matchAll(new RegExp(`\\b(?:${foreignCurrencySymbol})\\s*[-+]?([0-9][0-9,.]*)|[-+]?([0-9][0-9,.]*)\\s*(?:${foreignCurrencyCodes.join("|")})\\b`, "gi")))
    .map((match) => toNumber(match[1] ?? match[2]))
    .filter((value) => value > 1);
  return usdAmounts.length ? Math.max(...usdAmounts) : undefined;
}

function guessCashback(text: string) {
  return nearbyAmount(text, ["cashback", "reward", "rewards"], "usd");
}

function guessUsdDeducted(text: string, cashbackUsd?: number) {
  const amountText = withoutPercentageLabels(text);
  const direct = nearbyAmount(amountText, ["your total", "total", "deducted", "charged", "transaction amount", "amount", "spent"], "usd");
  if (direct && direct !== cashbackUsd) return direct;
  const usdAmounts = Array.from(amountText.matchAll(new RegExp(`\\b(?:${foreignCurrencySymbol})\\s*[-+]?([0-9][0-9,.]*)|[-+]?([0-9][0-9,.]*)\\s*(?:${foreignCurrencyCodes.join("|")})\\b`, "gi")))
    .map((match) => toNumber(match[1] ?? match[2]))
    .filter((value) => value > 0 && value !== cashbackUsd && (!cashbackUsd || value > cashbackUsd));
  return usdAmounts.length ? Math.max(...usdAmounts) : undefined;
}

function repairUsdAmountFromMyrPair(myrAmount?: number, usdAmount?: number) {
  if (!myrAmount || !usdAmount) return usdAmount;

  const currentRate = myrAmount / usdAmount;
  if (currentRate >= 3 && currentRate <= 6) return usdAmount;

  for (let thousands = 1; thousands <= 20; thousands += 1) {
    const candidate = usdAmount + thousands * 1000;
    const candidateRate = myrAmount / candidate;
    if (candidateRate >= 3 && candidateRate <= 6) return candidate;
  }

  return usdAmount;
}

function guessUsdFee(text: string) {
  const explicitlyZero = /\b(?:fx|network|transfer|conversion|withdrawal)?\s*fees?\s*(?:[:=\-]\s*)?(?:zero|none|no\s+fees?|0(?:\.0+)?)\b/i.test(text);
  if (explicitlyZero) return undefined;
  return nearbyAmount(text, ["fee", "transfer fee", "network fee", "withdrawal fee"], "usd");
}

function guessMyrFee(text: string) {
  return nearbyAmount(text, ["fee", "conversion fee"], "myr");
}

export function parseTransactionPhotoText(rawText: string, confidence = 0): ParsedTransactionPhoto {
  const text = normalizeText(rawText);
  const detectedRates = parseRates(text);
  const lower = text.toLowerCase();
  const platform =
    lower.includes("ether.fi") || lower.includes("etherfi") ? "ether.fi" :
    lower.includes("plasma") ? "Plasma" :
    lower.includes("wise") ? "Wise" :
    lower.includes("binance") ? "Binance" :
    "transaction";

  const usdFee = guessUsdFee(text);
  const cashbackUsd = guessCashback(text);
  const fundingMyrPaid = guessFundingMyrPaid(text);
  const fundingUsdReceived = guessFundingUsdReceived(text);
  const myrAmount = guessMyrAmount(text);
  const usdDeducted = repairUsdAmountFromMyrPair(myrAmount, guessUsdDeducted(text, cashbackUsd));
  const derivedRate = myrAmount && usdDeducted ? myrAmount / usdDeducted : undefined;

  return {
    date: parseDate(text),
    currencyCode: parseCurrencyCode(text),
    myrAmount,
    usdDeducted,
    fundingMyrPaid,
    fundingUsdReceived,
    appMyrPerUsd: derivedRate ?? detectedRates[0],
    cashbackUsd,
    fixedTransferFeeUsd: usdFee,
    networkFeeUsd: lower.includes("network") ? usdFee : undefined,
    conversionFeeMyr: guessMyrFee(text),
    note: `${platform} screenshot`,
    rawText,
    confidence,
    detectedRates,
    detectedAmounts: allCurrencyAmounts(text)
  };
}
