import { NextResponse } from "next/server";

type FrankfurterRateRow = {
  date: string;
  base: string;
  quote: string;
  rate: number;
};

const defaultQuotes = ["USD", "SGD", "EUR", "GBP", "AUD", "CAD", "JPY", "CNY", "HKD", "THB"];

function normalizeCurrency(value: string) {
  return value.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const quotes = (searchParams.get("quotes") ?? defaultQuotes.join(","))
    .split(",")
    .map(normalizeCurrency)
    .filter((quote) => quote && quote !== "MYR");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "A valid date is required." }, { status: 400 });
  }

  if (!quotes.length) {
    return NextResponse.json({ error: "At least one non-MYR quote currency is required." }, { status: 400 });
  }

  const url = new URL("https://api.frankfurter.dev/v2/rates");
  url.searchParams.set("date", date);
  url.searchParams.set("base", "MYR");
  url.searchParams.set("quotes", Array.from(new Set(quotes)).join(","));

  const response = await fetch(url, { next: { revalidate: 60 * 30 } });
  if (!response.ok) {
    return NextResponse.json({ error: "Could not fetch currency rates from Frankfurter." }, { status: 502 });
  }

  const rows = (await response.json()) as FrankfurterRateRow[];
  const quoteOrder = new Map(Array.from(new Set(quotes)).map((quote, index) => [quote, index]));
  const rates = rows
    .filter((row) => Number.isFinite(row.rate) && row.rate > 0)
    .map((row) => ({
      currency: row.quote,
      rateDate: row.date,
      myrPerUnit: 1 / row.rate,
      unitPerMyr: row.rate
    }))
    .sort((a, b) => (quoteOrder.get(a.currency) ?? 999) - (quoteOrder.get(b.currency) ?? 999));

  if (!rates.length) {
    return NextResponse.json({ error: "Frankfurter did not return usable rates for those currencies." }, { status: 502 });
  }

  return NextResponse.json({
    base: "MYR",
    requestedDate: date,
    rateDate: rates[0]?.rateDate ?? date,
    rates,
    provider: "Frankfurter v2"
  });
}
