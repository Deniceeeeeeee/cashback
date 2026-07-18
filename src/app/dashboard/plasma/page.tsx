import { TransactionForm } from "@/components/transaction-form";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PlasmaPage() {
  await requireUser();
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-4xl font-bold">Plasma Route</h1>
      <p className="mt-2 text-slate-400">MYR {"->"} Wise {"->"} Lead Bank {"->"} Plasma One</p>
      <div className="mt-6"><TransactionForm route="plasma" /></div>
    </main>
  );
}
