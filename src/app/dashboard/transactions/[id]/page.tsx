import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data: transaction } = await supabase.from("transactions").select("*").eq("public_id", id).single();
  if (!transaction) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-4xl font-bold">Transaction detail</h1>
      <p className="mt-2 text-slate-400">{transaction.route_type} route on {transaction.transaction_date}</p>
      <Card className="mt-6">
        <dl className="grid gap-4 md:grid-cols-2">
          {Object.entries(transaction).filter(([key]) => !["id", "user_id"].includes(key)).map(([key, value]) => (
            <div key={key} className="rounded-md bg-white/[0.04] p-3">
              <dt className="text-xs uppercase tracking-wider text-slate-500">{key.replaceAll("_", " ")}</dt>
              <dd className="mt-1 text-sm text-white">{String(value ?? "Not recorded")}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex gap-3">
          <Button asChild variant="secondary"><a href={`/dashboard/${transaction.route_type}`}>Edit via route form</a></Button>
          <form action={`/api/transactions/${transaction.public_id}`} method="post">
            <Button variant="danger" formAction={`/api/transactions/${transaction.public_id}`}>Delete record</Button>
          </form>
        </div>
      </Card>
      <Card className="mt-5">
        <h2 className="font-display text-2xl font-bold">Calculation explanation</h2>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Cashback Lens treats the purchase itself as normal spending. Profit only includes realized cashback and gains, minus visible fees, hidden FX losses, network wear, token price losses, conversion losses, and manual costs. Unsold rewards remain unrealized until conversion data is added.
        </p>
      </Card>
    </main>
  );
}
