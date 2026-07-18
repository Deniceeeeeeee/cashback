"use client";

import { useMemo, useState } from "react";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExtractionUploader } from "@/components/extraction-uploader";
import { calculateProgressiveCashback } from "@/lib/finance/calculations";
import { coreCashbackRules } from "@/lib/finance/rules";
import type { AppName } from "@/lib/finance/types";

export function TransactionForm({ route }: { route: AppName }) {
  const [extracted, setExtracted] = useState<unknown>(null);
  const [spend, setSpend] = useState("0");
  const [priorSpend, setPriorSpend] = useState("0");
  const [status, setStatus] = useState<string | null>(null);
  const expected = useMemo(() => calculateProgressiveCashback(route, Number(priorSpend) || 0, Number(spend) || 0, coreCashbackRules), [priorSpend, route, spend]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    setStatus("Saving confirmed structured data...");
    const response = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        route_type: route,
        transaction_type: route === "plasma" ? "plasma_route" : "etherfi_route",
        card_spending_usd: Number(spend) || 0,
        expected_cashback_usd: expected.expectedCashbackUsd
      })
    });
    const result = await response.json();
    setStatus(response.ok ? `Saved transaction ${result.public_id}.` : result.error ?? "Save failed.");
    if (response.ok) form.reset();
  }

  return (
    <div className="space-y-5">
      <ExtractionUploader onExtracted={setExtracted} />
      {extracted ? (
        <Card className="border-warning/30 bg-warning/5">
          <div className="font-semibold text-warning">Review required</div>
          <pre className="mt-3 max-h-56 overflow-auto rounded-md bg-black/30 p-3 text-xs text-slate-300">{JSON.stringify(extracted, null, 2)}</pre>
        </Card>
      ) : null}
      <Card>
        <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Transaction date</Label>
            <Input name="transaction_date" type="date" required />
          </div>
          <div>
            <Label>Platform</Label>
            <select name="platform" className="h-11 w-full rounded-md border border-white/10 bg-white/[0.06] px-3 text-sm">
              <option>{route === "plasma" ? "Wise" : "Binance"}</option>
              <option>{route === "plasma" ? "Plasma One" : "ether.fi"}</option>
            </select>
          </div>
          <div>
            <Label>{route === "plasma" ? "MYR originally paid" : "USDT sent"}</Label>
            <Input name="input_amount" inputMode="decimal" placeholder="0.00" />
          </div>
          <div>
            <Label>{route === "plasma" ? "USD received in Plasma One" : "USDT received in ether.fi"}</Label>
            <Input name="output_amount" inputMode="decimal" placeholder="0.00" />
          </div>
          <div>
            <Label>Visible fee</Label>
            <Input name="fee_amount" inputMode="decimal" placeholder="0.00" />
          </div>
          <div>
            <Label>Actual exchange or conversion rate</Label>
            <Input name="actual_exchange_rate" inputMode="decimal" placeholder="Optional" />
          </div>
          <div>
            <Label>Monthly spend before this transaction</Label>
            <Input value={priorSpend} onChange={(event) => setPriorSpend(event.target.value)} inputMode="decimal" />
          </div>
          <div>
            <Label>Card spending for this transaction</Label>
            <Input value={spend} onChange={(event) => setSpend(event.target.value)} inputMode="decimal" />
          </div>
          <div>
            <Label>{route === "plasma" ? "Actual USD after selling XPL" : "USDT received after USDC conversion"}</Label>
            <Input name="realized_cashback_usd" inputMode="decimal" placeholder="0.00" />
          </div>
          <div>
            <Label>Additional manual fees</Label>
            <Input name="manual_fees_usd" inputMode="decimal" placeholder="0.00" />
          </div>
          <div className="md:col-span-2 rounded-md border border-cyan/20 bg-cyan/5 p-4">
            <div className="text-sm text-slate-400">Expected progressive cashback</div>
            <div className="mt-1 font-display text-3xl font-bold text-cyan">${expected.expectedCashbackUsd.toFixed(3)}</div>
            <div className="mt-2 space-y-1 text-xs text-slate-400">
              {expected.slices.map((slice) => (
                <div key={`${slice.from}-${slice.to}`}>${slice.spend.toFixed(2)} at {(slice.rate * 100).toFixed(2)}% = ${slice.cashback.toFixed(3)}</div>
              ))}
            </div>
          </div>
          <div className="flex gap-3 md:col-span-2">
            <Button type="submit"><Save className="h-4 w-4" /> Confirm transaction</Button>
            <Button type="reset" variant="secondary"><X className="h-4 w-4" /> Cancel</Button>
          </div>
          {status ? <div className="text-sm text-slate-300 md:col-span-2">{status}</div> : null}
        </form>
      </Card>
    </div>
  );
}
