import { NextResponse } from "next/server";
import { getExchangeRateProvider } from "@/lib/providers/exchange-rates";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") ?? "USD";
  const to = searchParams.get("to") ?? "MYR";
  const date = searchParams.get("date");
  if (!date) return NextResponse.json({ error: "date is required" }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { data: cached } = await supabase
    .from("exchange_rates")
    .select("*")
    .eq("from_currency", from)
    .eq("to_currency", to)
    .eq("requested_date", date)
    .maybeSingle();

  if (cached) return NextResponse.json({ rate: cached, cached: true });

  const rate = await getExchangeRateProvider().getHistoricalRate(from, to, date);
  await supabase.from("exchange_rates").insert({
    from_currency: rate.fromCurrency,
    to_currency: rate.toCurrency,
    requested_date: rate.requestedDate,
    effective_rate_date: rate.effectiveRateDate,
    rate: rate.rate,
    provider: rate.provider,
    retrieved_at: rate.retrievedAt
  });

  return NextResponse.json({ rate, cached: false });
}
