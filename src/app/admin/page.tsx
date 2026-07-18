import { requireAdmin } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { coreCashbackRules } from "@/lib/finance/rules";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { supabase } = await requireAdmin();
  const { data: rules } = await supabase.from("cashback_rules").select("*").order("app").order("lower_bound");
  const displayRules = rules?.length ? rules : coreCashbackRules;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-4xl font-bold">Admin panel</h1>
      <p className="mt-2 text-slate-400">Manage effective-dated Core cashback tiers, provider configuration, extraction failures, and system logs.</p>
      <section className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_.6fr]">
        <Card>
          <h2 className="font-display text-2xl font-bold">Cashback rules</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400"><tr><th>App</th><th>Lower</th><th>Upper</th><th>Rate</th><th>From</th><th>To</th></tr></thead>
              <tbody>
                {displayRules.map((rule: any, index: number) => (
                  <tr key={rule.id ?? index} className="border-t border-white/10">
                    <td className="py-3">{rule.app}</td>
                    <td>{rule.lower_bound ?? rule.lowerBound}</td>
                    <td>{rule.upper_bound ?? rule.upperBound ?? "Infinity"}</td>
                    <td>{Number(rule.cashback_rate ?? rule.cashbackRate) * 100}%</td>
                    <td>{rule.effective_from ?? rule.effectiveFrom}</td>
                    <td>{rule.effective_to ?? rule.effectiveTo ?? "Open"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button className="mt-5" asChild><a href="#new-rule">Add effective-dated rule</a></Button>
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 className="font-display text-xl font-bold">Exchange-rate provider</h2>
            <p className="mt-2 text-sm text-slate-400">{process.env.EXCHANGE_RATE_PROVIDER ?? "exchangerate_host"}</p>
          </Card>
          <Card>
            <h2 className="font-display text-xl font-bold">Extraction failures</h2>
            <p className="mt-2 text-sm text-slate-400">Stored in system_error_logs with category extraction_failure.</p>
          </Card>
          <Card>
            <h2 className="font-display text-xl font-bold">System logs</h2>
            <p className="mt-2 text-sm text-slate-400">Admins can query error logs through Supabase with RLS-protected service policies.</p>
          </Card>
        </div>
      </section>
    </main>
  );
}
