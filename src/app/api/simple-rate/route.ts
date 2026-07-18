import { NextResponse } from "next/server";

type FrankfurterResponse = {
  amount?: number;
  base?: string;
  date?: string;
  provider?: string;
  providers?: string[];
  quote?: string;
  rate?: number;
  rates?: Record<string, number>;
};

type FrankfurterV2Row = {
  date: string;
  base: string;
  quote: string;
  rate: number;
  providers?: { key: string; date: string; rate: number }[];
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "A valid date is required." }, { status: 400 });
  }

  const url = new URL("https://api.frankfurter.dev/v2/rates");
  url.searchParams.set("date", date);
  url.searchParams.set("base", "USD");
  url.searchParams.set("quotes", "MYR");
  url.searchParams.set("expand", "providers");
  const response = await fetch(url, { next: { revalidate: 60 * 60 * 12 } });

  if (!response.ok) {
    return NextResponse.json({ error: "Could not fetch historical USD/MYR rate." }, { status: 502 });
  }

  const payload = (await response.json()) as FrankfurterResponse | FrankfurterV2Row[];
  const row = Array.isArray(payload) ? payload[0] : undefined;
  const rate = row?.rate ?? (!Array.isArray(payload) ? payload.rates?.MYR : undefined);
  const rateDate = row?.date ?? (!Array.isArray(payload) ? payload.date : undefined) ?? date;

  if (!Number.isFinite(rate) || !rate) {
    return NextResponse.json({ error: "The rate provider did not return USD/MYR for this date." }, { status: 502 });
  }

  return NextResponse.json({
    from: "USD",
    to: "MYR",
    requestedDate: date,
    rateDate,
    myrPerUsd: rate,
    provider: "Frankfurter v2"
  });
}
