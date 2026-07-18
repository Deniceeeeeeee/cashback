import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireUser } from "@/lib/auth";
import { monthKey } from "@/lib/finance/rules";
import { transactionSchema } from "@/lib/validation/transaction";

export async function POST(request: Request) {
  const { supabase, user } = await requireUser();
  const raw = await request.json();
  const parsed = transactionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid transaction" }, { status: 400 });
  }

  const input = parsed.data;
  const publicId = randomUUID();
  const { error } = await supabase.from("transactions").insert({
    public_id: publicId,
    user_id: user.id,
    route_type: input.route_type,
    platform: input.platform,
    transaction_type: input.transaction_type,
    transaction_date: input.transaction_date,
    transaction_time: input.transaction_time,
    month_key: monthKey(input.transaction_date),
    input_amount: input.input_amount,
    input_currency: input.input_currency,
    output_amount: input.output_amount,
    output_currency: input.output_currency,
    fee_amount: input.fee_amount,
    fee_currency: input.fee_currency,
    actual_exchange_rate: input.actual_exchange_rate,
    network: input.network,
    status: input.status,
    confirmed: true,
    card_spending_usd: input.card_spending_usd,
    manual_fees_usd: input.manual_fees_usd,
    realized_cashback_usd: input.realized_cashback_usd,
    unrealized_cashback_usd: input.unrealized_cashback_usd,
    pending_cashback_usd: input.pending_cashback_usd
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ public_id: publicId });
}
