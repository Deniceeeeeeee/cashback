import { z } from "zod";

export const routeTypeSchema = z.enum(["plasma", "etherfi"]);
export const platformSchema = z.enum(["Wise", "Plasma One", "Binance", "ether.fi"]);

export const transactionSchema = z.object({
  route_type: routeTypeSchema,
  platform: platformSchema.optional(),
  transaction_type: z.string().min(2).max(80),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  transaction_time: z.string().optional().nullable(),
  input_amount: z.coerce.number().nonnegative().optional().nullable(),
  input_currency: z.string().max(12).optional().nullable(),
  output_amount: z.coerce.number().nonnegative().optional().nullable(),
  output_currency: z.string().max(12).optional().nullable(),
  fee_amount: z.coerce.number().nonnegative().optional().nullable(),
  fee_currency: z.string().max(12).optional().nullable(),
  actual_exchange_rate: z.coerce.number().positive().optional().nullable(),
  network: z.string().max(80).optional().nullable(),
  status: z.string().max(80).optional().nullable(),
  manual_fees_usd: z.coerce.number().nonnegative().default(0),
  card_spending_usd: z.coerce.number().nonnegative().default(0),
  realized_cashback_usd: z.coerce.number().nonnegative().default(0),
  unrealized_cashback_usd: z.coerce.number().nonnegative().default(0),
  pending_cashback_usd: z.coerce.number().nonnegative().default(0)
});

export type TransactionInput = z.infer<typeof transactionSchema>;
