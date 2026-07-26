"use client";

import { type Dispatch, type SetStateAction, useEffect, useMemo, useRef, useState } from "react";
import { Calculator, Camera, ChevronDown, Download, ImagePlus, Maximize2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateSimpleCashback, toNumber } from "@/lib/finance/simple-calculator";
import { cn, formatMyr, formatUsd } from "@/lib/utils";

type SavedRecord = {
  id: string;
  date: string;
  note: string;
  fundingMyrPaid: number;
  fundingUsdReceived: number;
  merchantMyrAmount: number;
  usdDeducted: number;
  cashbackUsd: number;
  referralBenefitPct: number;
  fixedTransferFeeUsd: number;
  networkFeeUsd: number;
  otherFeeUsd: number;
  feeRemark: string;
  createdAt: string;
};

type PhotoParseResult = {
  date?: string;
  myrAmount?: number;
  usdDeducted?: number;
  fundingMyrPaid?: number;
  fundingUsdReceived?: number;
  conversionFeeMyr?: number;
  cashbackUsd?: number;
  fixedTransferFeeUsd?: number;
  networkFeeUsd?: number;
  note?: string;
  rawText: string;
  confidence: number;
  detectedRates: number[];
  detectedAmounts: string[];
};

type PhotoKind = "funding" | "spending";
type ExpandedPhoto = { kind: "funding" } | { kind: "spending"; index: number };

type PhotoState = {
  name: string;
  preview: string;
  status: string;
  parsed: PhotoParseResult | null;
};

const storageKey = "true-cashback-simple-records-v5";

const emptyPhoto: PhotoState = {
  name: "",
  preview: "",
  status: "",
  parsed: null
};

function formatPct(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

function emptyForm() {
  return {
    date: new Date().toISOString().slice(0, 10),
    note: "",
    fundingMyrPaid: "",
    fundingUsdReceived: "",
    merchantMyrAmount: "",
    usdDeducted: "",
    cashbackUsd: "",
    referralBenefitPct: "0",
    fixedTransferFeeUsd: "0",
    extraFeesUsd: "0",
    feeRemark: ""
  };
}

function extractCurrencyValues(amounts: string[], currency: "myr" | "usd") {
  const matcher = currency === "myr" ? /^(RM|MYR)/i : /^(US\$|USD|USDT|USDC|\$)/i;
  return amounts
    .filter((amount) => matcher.test(amount.trim()))
    .map((amount) => toNumber(amount.replace(/^(RM|MYR|US\$|USD|USDT|USDC|\$)\s*/i, "")))
    .filter((value) => value > 0);
}

function largestValue(values: number[]) {
  return values.length ? Math.max(...values) : undefined;
}

function addNumberText(currentValue: string, nextValue: number | undefined) {
  if (!nextValue) return currentValue;
  const nextTotal = toNumber(currentValue) + nextValue;
  return nextTotal > 0 ? String(Number(nextTotal.toFixed(2))) : currentValue;
}

function subtractNumberText(currentValue: string, nextValue: number | undefined) {
  if (!nextValue) return currentValue;
  const nextTotal = Math.max(0, toNumber(currentValue) - nextValue);
  return nextTotal > 0 ? String(Number(nextTotal.toFixed(2))) : "";
}

function confirmedAmounts(parsed: PhotoParseResult, kind: PhotoKind) {
  const items =
    kind === "funding"
      ? [
          parsed.fundingMyrPaid ? `MYR paid ${formatMyr(parsed.fundingMyrPaid)}` : "",
          parsed.fundingUsdReceived ? `USD received ${formatUsd(parsed.fundingUsdReceived)}` : "",
          parsed.conversionFeeMyr ? `Fee ${formatMyr(parsed.conversionFeeMyr)}` : ""
        ]
      : [
          parsed.myrAmount ? `Spent ${formatMyr(parsed.myrAmount)}` : "",
          parsed.usdDeducted ? `USD deducted ${formatUsd(parsed.usdDeducted)}` : "",
          parsed.cashbackUsd ? `Cashback ${formatUsd(parsed.cashbackUsd)}` : "",
          parsed.fixedTransferFeeUsd ? `Fee ${formatUsd(parsed.fixedTransferFeeUsd)}` : "",
          parsed.networkFeeUsd ? `Network fee ${formatUsd(parsed.networkFeeUsd)}` : ""
        ];

  const summary = items.filter(Boolean).join(", ");
  return summary || (parsed.detectedAmounts.length ? parsed.detectedAmounts.join(", ") : "none");
}

function spendingInputFromParsed(parsed: PhotoParseResult, fallbackDate: string, fallbackNote: string) {
  return {
    date: parsed.date ?? fallbackDate,
    note: parsed.note ?? fallbackNote,
    merchantMyrAmount: parsed.myrAmount ?? 0,
    usdDeducted: parsed.usdDeducted ?? 0,
    cashbackUsd: parsed.cashbackUsd ?? 0
  };
}

export function SimpleFlowbackCalculator() {
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [showRecords, setShowRecords] = useState(false);
  const [fundingPhoto, setFundingPhoto] = useState<PhotoState>(emptyPhoto);
  const [spendingPhotos, setSpendingPhotos] = useState<PhotoState[]>([]);
  const fundingPhotoRef = useRef(fundingPhoto);
  const spendingPhotosRef = useRef(spendingPhotos);
  const [expandedPhoto, setExpandedPhoto] = useState<ExpandedPhoto | null>(null);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoPan, setPhotoPan] = useState({ x: 0, y: 0 });
  const [photoDrag, setPhotoDrag] = useState<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;
    try {
      setRecords(JSON.parse(saved));
    } catch {
      window.localStorage.removeItem(storageKey);
      setRecords([]);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    fundingPhotoRef.current = fundingPhoto;
  }, [fundingPhoto]);

  useEffect(() => {
    spendingPhotosRef.current = spendingPhotos;
  }, [spendingPhotos]);

  useEffect(() => {
    return () => {
      if (fundingPhotoRef.current.preview) URL.revokeObjectURL(fundingPhotoRef.current.preview);
      spendingPhotosRef.current.forEach((photo) => {
        if (photo.preview) URL.revokeObjectURL(photo.preview);
      });
    };
  }, []);

  const currentInput = {
    fundingMyrPaid: toNumber(form.fundingMyrPaid),
    fundingUsdReceived: toNumber(form.fundingUsdReceived),
    merchantMyrAmount: toNumber(form.merchantMyrAmount),
    usdDeducted: toNumber(form.usdDeducted),
    cashbackUsd: toNumber(form.cashbackUsd),
    referralBenefitPct: toNumber(form.referralBenefitPct),
    fixedTransferFeeUsd: toNumber(form.fixedTransferFeeUsd),
    networkFeeUsd: 0,
    otherFeeUsd: toNumber(form.extraFeesUsd)
  };

  const result = calculateSimpleCashback(currentInput);
  const monthRecords = records.filter((record) => record.date.startsWith(month));
  const monthSummary = useMemo(() => {
    return monthRecords.reduce(
      (summary, record) => {
        const item = calculateSimpleCashback(record);
        summary.cashbackValue += item.totalCashbackValueMyr;
        summary.cost += item.totalFxAndFeeCostMyr;
        summary.net += item.netCashbackProfitMyr;
        summary.spend += record.merchantMyrAmount;
        return summary;
      },
      { cashbackValue: 0, cost: 0, net: 0, spend: 0 }
    );
  }, [monthRecords]);
  const monthNetRate = monthSummary.spend > 0 ? monthSummary.net / monthSummary.spend : 0;
  const expandedPreview = expandedPhoto
    ? expandedPhoto.kind === "funding"
      ? fundingPhoto.preview
      : spendingPhotos[expandedPhoto.index]?.preview ?? ""
    : "";

  function update(field: keyof ReturnType<typeof emptyForm>, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function patchFundingPhoto(patch: Partial<PhotoState>) {
    setFundingPhoto((current) => ({ ...current, ...patch }));
  }

  function patchSpendingPhoto(index: number, patch: Partial<PhotoState>) {
    setSpendingPhotos((current) => current.map((photo, photoIndex) => photoIndex === index ? { ...photo, ...patch } : photo));
  }

  function applyParsedPhoto(kind: PhotoKind, parsed: PhotoParseResult) {
    const myrValues = extractCurrencyValues(parsed.detectedAmounts, "myr");
    const usdValues = extractCurrencyValues(parsed.detectedAmounts, "usd");

    setForm((current) => {
      if (kind === "funding") {
        const baseFundingMyrPaid = parsed.fundingMyrPaid ?? parsed.myrAmount ?? largestValue(myrValues);
        const fundingMyrPaid = baseFundingMyrPaid;
        const fundingUsdReceived = parsed.fundingUsdReceived ?? parsed.usdDeducted ?? largestValue(usdValues);
        return {
          ...current,
          date: parsed.date ?? current.date,
          fundingMyrPaid: fundingMyrPaid ? String(fundingMyrPaid) : current.fundingMyrPaid,
          fundingUsdReceived: fundingUsdReceived ? String(fundingUsdReceived) : current.fundingUsdReceived,
          note: current.note || "Funding + spending"
        };
      }

      return {
        ...current,
        date: parsed.date ?? current.date,
        note: parsed.note ?? current.note,
        merchantMyrAmount: addNumberText(current.merchantMyrAmount, parsed.myrAmount),
        usdDeducted: addNumberText(current.usdDeducted, parsed.usdDeducted),
        cashbackUsd: addNumberText(current.cashbackUsd, parsed.cashbackUsd),
        fixedTransferFeeUsd: addNumberText(current.fixedTransferFeeUsd, parsed.fixedTransferFeeUsd),
        extraFeesUsd: addNumberText(current.extraFeesUsd, parsed.networkFeeUsd),
        feeRemark: parsed.networkFeeUsd ? "Network fee" : current.feeRemark
      };
    });
  }

  function saveRecord() {
    const parsedSpending = spendingPhotos
      .map((photo) => photo.parsed)
      .filter((parsed): parsed is PhotoParseResult => Boolean(parsed && (parsed.myrAmount || parsed.usdDeducted || parsed.cashbackUsd)));
    const createdAt = new Date().toISOString();
    const funding = {
      fundingMyrPaid: currentInput.fundingMyrPaid,
      fundingUsdReceived: currentInput.fundingUsdReceived,
      referralBenefitPct: currentInput.referralBenefitPct
    };
    const feeTotalUsd = currentInput.fixedTransferFeeUsd + currentInput.otherFeeUsd;
    const parsedUsdTotal = parsedSpending.reduce((sum, parsed) => sum + (parsed.usdDeducted ?? 0), 0);
    const recordsToSave = parsedSpending.length
      ? parsedSpending.map((parsed) => {
          const spending = spendingInputFromParsed(parsed, form.date, form.note);
          const feeShareUsd = parsedUsdTotal > 0 ? feeTotalUsd * (spending.usdDeducted / parsedUsdTotal) : 0;
          return {
            id: crypto.randomUUID(),
            ...funding,
            ...spending,
            fixedTransferFeeUsd: 0,
            networkFeeUsd: 0,
            otherFeeUsd: Number(feeShareUsd.toFixed(2)),
            feeRemark: form.feeRemark,
            createdAt
          };
        })
      : [{
          id: crypto.randomUUID(),
          date: form.date,
          note: form.note,
          ...currentInput,
          feeRemark: form.feeRemark,
          createdAt
        }];

    setRecords((current) => [...recordsToSave, ...current]);
    setMonth(recordsToSave[0].date.slice(0, 7));
    setForm(emptyForm());
    clearPhoto("funding");
    clearAllSpendingPhotos();
  }

  async function selectPhoto(kind: PhotoKind, file: File | undefined) {
    if (!file) return;
    if (fundingPhoto.preview) URL.revokeObjectURL(fundingPhoto.preview);
    patchFundingPhoto({
      name: file.name,
      preview: URL.createObjectURL(file),
      parsed: null,
      status: "Reading conversion photo..."
    });

    const data = new FormData();
    data.append("photo", file);

    try {
      const response = await fetch("/api/read-transaction", { method: "POST", body: data });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not read this photo.");
      const parsed = payload.parsed as PhotoParseResult;
      patchFundingPhoto({
        parsed,
        status: "Conversion photo read. Confirm MYR paid and USD received below."
      });
      applyParsedPhoto(kind, parsed);
    } catch (error) {
      patchFundingPhoto({
        status: error instanceof Error ? `${error.message} You can still type the details manually.` : "Could not read this photo. You can still type manually."
      });
    }
  }

  function clearPhoto(kind: PhotoKind) {
    if (kind !== "funding") return;
    if (fundingPhoto.preview) URL.revokeObjectURL(fundingPhoto.preview);
    setFundingPhoto(emptyPhoto);
    if (expandedPhoto?.kind === kind) {
      setExpandedPhoto(null);
      setPhotoZoom(1);
      setPhotoPan({ x: 0, y: 0 });
      setPhotoDrag(null);
    }
  }

  async function selectSpendingPhotos(files: FileList | null | undefined) {
    const selectedFiles = Array.from(files ?? []);
    if (!selectedFiles.length) return;

    const startIndex = spendingPhotos.length;
    const newPhotos = selectedFiles.map((file) => ({
      name: file.name,
      preview: URL.createObjectURL(file),
      parsed: null,
      status: "Reading spending photo..."
    }));
    setSpendingPhotos((current) => [...current, ...newPhotos]);

    selectedFiles.forEach(async (file, fileIndex) => {
      const index = startIndex + fileIndex;
      const data = new FormData();
      data.append("photo", file);

      try {
        const response = await fetch("/api/read-transaction", { method: "POST", body: data });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not read this photo.");
        const parsed = payload.parsed as PhotoParseResult;
        patchSpendingPhoto(index, {
          parsed,
          status: "Spending photo read and added to totals. Confirm below."
        });
        applyParsedPhoto("spending", parsed);
      } catch (error) {
        patchSpendingPhoto(index, {
          status: error instanceof Error ? `${error.message} You can still type the details manually.` : "Could not read this photo. You can still type manually."
        });
      }
    });
  }

  function removeSpendingPhoto(index: number) {
    const photo = spendingPhotos[index];
    if (photo?.preview) URL.revokeObjectURL(photo.preview);
    if (photo?.parsed) {
      setForm((current) => ({
        ...current,
        merchantMyrAmount: subtractNumberText(current.merchantMyrAmount, photo.parsed?.myrAmount),
        usdDeducted: subtractNumberText(current.usdDeducted, photo.parsed?.usdDeducted),
        cashbackUsd: subtractNumberText(current.cashbackUsd, photo.parsed?.cashbackUsd),
        fixedTransferFeeUsd: subtractNumberText(current.fixedTransferFeeUsd, photo.parsed?.fixedTransferFeeUsd) || "0",
        extraFeesUsd: subtractNumberText(current.extraFeesUsd, photo.parsed?.networkFeeUsd) || "0"
      }));
    }
    setSpendingPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
    if (expandedPhoto?.kind === "spending") closeExpandedPhoto();
  }

  function clearAllSpendingPhotos() {
    spendingPhotos.forEach((photo) => {
      if (photo.preview) URL.revokeObjectURL(photo.preview);
    });
    setSpendingPhotos([]);
    if (expandedPhoto?.kind === "spending") closeExpandedPhoto();
  }

  function openExpandedPhoto(photo: ExpandedPhoto) {
    setExpandedPhoto(photo);
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
  }

  function closeExpandedPhoto() {
    setExpandedPhoto(null);
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
  }

  function exportCsv() {
    const header = ["date", "funding_myr_paid", "funding_usd_received", "merchant_myr_amount", "usd_deducted", "cashback_usd", "referral_benefit_pct", "money_spent_myr", "funding_rate", "actual_purchase_cost_myr", "fx_fee_cost_myr", "cashback_value_myr", "referral_benefit_myr", "total_cashback_value_myr", "net_profit_myr", "actual_cashback_rate", "fee_remark", "note"];
    const rows = records.map((record) => {
      const item = calculateSimpleCashback(record);
      return [
        record.date,
        record.fundingMyrPaid,
        record.fundingUsdReceived,
        record.merchantMyrAmount,
        record.usdDeducted,
        record.cashbackUsd,
        record.referralBenefitPct ?? 0,
        record.merchantMyrAmount,
        item.fundingRateMyrPerUsd.toFixed(6),
        item.actualPurchaseCostMyr.toFixed(6),
        item.totalFxAndFeeCostMyr.toFixed(6),
        item.cashbackValueMyr.toFixed(6),
        item.referralBenefitMyr.toFixed(6),
        item.totalCashbackValueMyr.toFixed(6),
        item.netCashbackProfitMyr.toFixed(6),
        (item.actualCashbackRate * 100).toFixed(6),
        record.feeRemark,
        record.note
      ];
    });
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll("\"", "\"\"")}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `true-cashback-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6">
      <header className="flex flex-col justify-between gap-5 pb-6 md:flex-row md:items-end">
        <div className="flex items-center gap-5">
          <img src="/flowback-logo.png" alt="Cashback Lens logo" className="h-16 w-16 rounded-[20px] object-cover shadow-glow" />
          <div>
            <h1 className="font-display text-4xl font-bold leading-tight text-white">Cashback Lens</h1>
            <p className="mt-1 text-lg text-slate-500">Upload funding + spending photos to see your real cashback.</p>
          </div>
        </div>
        <Button variant="secondary" onClick={() => setShowRecords((current) => !current)}>
          Monthly records ({monthRecords.length})
        </Button>
      </header>

      <Card className="rounded-[32px] border-white/12 bg-white/[0.025] p-7 shadow-none">
        <div className="text-sm uppercase tracking-[0.18em] text-slate-500">This month · Net profit</div>
        <div className={cn("mt-3 font-display text-6xl font-bold", monthSummary.net >= 0 ? "text-mint" : "text-danger")}>{formatMyr(monthSummary.net)}</div>
        <div className="mt-2 text-xl text-slate-400">{formatPct(monthNetRate)} actual cashback rate</div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Summary label="Money spent" value={formatMyr(monthSummary.spend)} />
          <Summary label="Cashback value" value={formatMyr(monthSummary.cashbackValue)} tone="good" />
          <Summary label="FX + fee cost" value={formatMyr(monthSummary.cost)} tone={monthSummary.cost >= 0 ? "bad" : "good"} />
        </div>
      </Card>

      <section className="grid gap-5 py-6 lg:grid-cols-2">
        <PhotoUploadCard
          title="1. Conversion photo"
          description="Upload the screenshot where you convert MYR to USD."
          helper="Fills MYR paid and USD received."
          photo={fundingPhoto}
          onSelect={(file) => selectPhoto("funding", file)}
          onClear={() => clearPhoto("funding")}
          onExpand={() => openExpandedPhoto({ kind: "funding" })}
        />
        <SpendingUploadCard
          title="2. Spending photos"
          description="Upload one or more card transactions paid from this conversion."
          helper="Adds each purchase MYR, USD deducted, and cashback into totals."
          photos={spendingPhotos}
          onSelect={selectSpendingPhotos}
          onClear={removeSpendingPhoto}
          onExpand={(index) => openExpandedPhoto({ kind: "spending", index })}
        />
      </section>

      {expandedPhoto && expandedPreview ? (
        <div
          className="fixed inset-0 z-50 flex cursor-grab items-center justify-center overflow-hidden bg-black/90 p-4 backdrop-blur-sm active:cursor-grabbing"
          onWheel={(event) => {
            event.preventDefault();
            const direction = event.deltaY > 0 ? -0.12 : 0.12;
            setPhotoZoom((current) => Math.min(4, Math.max(0.5, Number((current + direction).toFixed(2)))));
          }}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button")) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setPhotoDrag({ startX: event.clientX, startY: event.clientY, baseX: photoPan.x, baseY: photoPan.y });
          }}
          onPointerMove={(event) => {
            if (!photoDrag) return;
            setPhotoPan({ x: photoDrag.baseX + event.clientX - photoDrag.startX, y: photoDrag.baseY + event.clientY - photoDrag.startY });
          }}
          onPointerUp={() => setPhotoDrag(null)}
          onPointerCancel={() => setPhotoDrag(null)}
        >
          <button
            className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            onClick={closeExpandedPhoto}
            title="Close expanded photo"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute left-5 top-5 rounded-md border border-white/15 bg-white/10 px-3 py-2 text-sm text-white">
            Scroll to zoom · Drag to move · {Math.round(photoZoom * 100)}%
          </div>
          <img src={expandedPreview} alt="Expanded transaction reference" className="max-h-[92vh] max-w-[96vw] select-none rounded-lg object-contain transition-transform" draggable={false} style={{ transform: `translate(${photoPan.x}px, ${photoPan.y}px) scale(${photoZoom})` }} />
        </div>
      ) : null}

      <section className="grid gap-5 py-6 lg:grid-cols-[1fr_.85fr]">
        <Card>
          <div className="flex items-center gap-3">
            <Calculator className="h-5 w-5 text-cyan" />
            <div>
              <h2 className="font-display text-2xl font-bold">Confirm details</h2>
              <p className="text-sm text-slate-400">Check both photos filled the right numbers before saving.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Spending date" type="date" value={form.date} onChange={(value) => update("date", value)} />
            <Field label="Note" value={form.note} placeholder="Example: groceries, insurance, dining" onChange={(value) => update("note", value)} />
            <Field label="MYR paid to convert/fund card" value={form.fundingMyrPaid} onChange={(value) => update("fundingMyrPaid", value)} />
            <Field label="USD received after conversion fees" value={form.fundingUsdReceived} onChange={(value) => update("fundingUsdReceived", value)} />
            <Field label="Merchant purchase amount (MYR)" value={form.merchantMyrAmount} onChange={(value) => update("merchantMyrAmount", value)} />
            <Field label="USD deducted by card" value={form.usdDeducted} onChange={(value) => update("usdDeducted", value)} />
            <Field label="Cashback received or expected (USD)" value={form.cashbackUsd} onChange={(value) => update("cashbackUsd", value)} />
            <Field label="Referral benefit (%)" value={form.referralBenefitPct} placeholder="Example: 1" onChange={(value) => update("referralBenefitPct", value)} />
            <Field label="Other fees total (USD)" value={form.extraFeesUsd} onChange={(value) => update("extraFeesUsd", value)} />
            <Field label="Fee remarks" value={form.feeRemark} placeholder="Example: network fee $0.30" onChange={(value) => update("feeRemark", value)} />
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Button onClick={saveRecord}>Save transaction(s)</Button>
            <Button variant="secondary" onClick={exportCsv} disabled={!records.length}><Download className="h-4 w-4" /> Export CSV</Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="border-mint/20 bg-mint/5">
            <div className="text-sm uppercase tracking-wider text-slate-400">Real cashback percentage</div>
            <div className={cn("mt-2 font-display text-5xl font-bold", result.actualCashbackRate >= 0 ? "text-mint" : "text-danger")}>{formatPct(result.actualCashbackRate)}</div>
            <div className="mt-2 text-slate-300">{formatMyr(result.netCashbackProfitMyr)} net earned</div>
            <div className="mt-1 text-sm text-slate-400">Money spent: {formatMyr(currentInput.merchantMyrAmount)}</div>
          </Card>
          <Card>
            <h2 className="font-display text-xl font-bold">Formula result</h2>
            <div className="mt-4 space-y-3 text-sm">
              <Breakdown label="Real funding rate" value={`${result.fundingRateMyrPerUsd.toFixed(4)} MYR/USD`} />
              <Breakdown label="Cashback value" value={formatMyr(result.cashbackValueMyr)} tone="good" />
              <Breakdown label="Referral benefit" value={`${formatMyr(result.referralBenefitMyr)} (${toNumber(form.referralBenefitPct).toFixed(2)}%)`} tone="good" />
              <Breakdown label="Total cashback value" value={formatMyr(result.totalCashbackValueMyr)} tone="good" />
              <Breakdown label="Actual purchase cost" value={formatMyr(result.actualPurchaseCostMyr)} />
              <Breakdown label={result.totalFxAndFeeCostMyr >= 0 ? "FX + fee cost" : "FX/fee gain"} value={formatMyr(Math.abs(result.totalFxAndFeeCostMyr))} tone={result.totalFxAndFeeCostMyr >= 0 ? "bad" : "good"} />
              <Breakdown label="Net cashback earned" value={formatMyr(result.netCashbackProfitMyr)} tone={result.netCashbackProfitMyr >= 0 ? "good" : "bad"} />
              <Breakdown label="Real cashback percentage" value={formatPct(result.actualCashbackRate)} tone={result.actualCashbackRate >= 0 ? "good" : "bad"} />
            </div>
          </Card>
        </div>
      </section>

      {showRecords ? (
        <section className="pb-10">
          <MonthlyRecords month={month} setMonth={setMonth} monthSummary={monthSummary} monthRecords={monthRecords} setRecords={setRecords} />
        </section>
      ) : null}
    </main>
  );
}

function PhotoUploadCard({
  title,
  description,
  helper,
  photo,
  onSelect,
  onClear,
  onExpand
}: {
  title: string;
  description: string;
  helper: string;
  photo: PhotoState;
  onSelect: (file: File | undefined) => void;
  onClear: () => void;
  onExpand: () => void;
}) {
  return (
    <Card className={cn("overflow-hidden", photo.name ? "border-cyan/20" : "border-mint/20 bg-mint/5")}>
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-cyan/15 text-cyan">
          <ImagePlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>

      <label className="mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-cyan/35 bg-white/[0.04] px-4 py-6 text-center transition hover:bg-white/[0.07]">
        <Camera className="mb-3 h-7 w-7 text-cyan" />
        <span className="font-semibold text-white">{photo.name ? "Replace photo" : "Choose photo"}</span>
        <span className="mt-1 text-sm text-slate-400">{helper}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(event) => onSelect(event.target.files?.[0])} />
      </label>

      {photo.preview ? (
        <div className="relative mt-4 rounded-lg border border-white/10 bg-black/20 p-3">
          <img src={photo.preview} alt={`${title} preview`} className="max-h-72 w-full rounded-md object-contain" />
          <div className="absolute right-5 top-5 flex gap-2">
            <Button variant="secondary" onClick={onExpand} title="Expand photo">
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button variant="secondary" onClick={onClear} title="Remove photo">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-3 truncate text-sm text-slate-400">{photo.name}</div>
        </div>
      ) : null}

      {photo.status ? <div className="mt-4 rounded-md border border-cyan/20 bg-cyan/5 p-3 text-sm text-slate-300">{photo.status}</div> : null}
      {photo.parsed ? (
        <div className="mt-3 grid gap-2 text-xs text-slate-400">
          <div className="rounded-md bg-white/[0.04] p-2">OCR confidence: {Math.round(photo.parsed.confidence)}%</div>
          <div className="rounded-md bg-white/[0.04] p-2">Amounts found: {confirmedAmounts(photo.parsed, "funding")}</div>
          <details className="rounded-md bg-white/[0.04] p-2">
            <summary className="cursor-pointer text-slate-300">Text read from photo</summary>
            <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap font-sans text-[11px] leading-4 text-slate-400">{photo.parsed.rawText || "No readable text found."}</pre>
          </details>
        </div>
      ) : null}
    </Card>
  );
}

function SpendingUploadCard({
  title,
  description,
  helper,
  photos,
  onSelect,
  onClear,
  onExpand
}: {
  title: string;
  description: string;
  helper: string;
  photos: PhotoState[];
  onSelect: (files: FileList | null | undefined) => void;
  onClear: (index: number) => void;
  onExpand: (index: number) => void;
}) {
  return (
    <Card className={cn("overflow-hidden", photos.length ? "border-cyan/20" : "border-mint/20 bg-mint/5")}>
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-md bg-cyan/15 text-cyan">
          <ImagePlus className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>

      <label className="mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-cyan/35 bg-white/[0.04] px-4 py-6 text-center transition hover:bg-white/[0.07]">
        <Camera className="mb-3 h-7 w-7 text-cyan" />
        <span className="font-semibold text-white">{photos.length ? "Add more spending photos" : "Choose spending photos"}</span>
        <span className="mt-1 text-sm text-slate-400">{helper}</span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            onSelect(event.target.files);
            event.currentTarget.value = "";
          }}
        />
      </label>

      {photos.length ? (
        <div className="mt-4 space-y-3">
          {photos.map((photo, index) => (
            <div key={`${photo.name}-${index}`} className="relative rounded-lg border border-white/10 bg-black/20 p-3">
              <img src={photo.preview} alt={`Spending photo ${index + 1}`} className="max-h-52 w-full rounded-md object-contain" />
              <div className="absolute right-5 top-5 flex gap-2">
                <Button variant="secondary" onClick={() => onExpand(index)} title="Expand photo">
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button variant="secondary" onClick={() => onClear(index)} title="Remove photo">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 truncate text-sm text-slate-400">{index + 1}. {photo.name}</div>
              {photo.status ? <div className="mt-3 rounded-md border border-cyan/20 bg-cyan/5 p-3 text-sm text-slate-300">{photo.status}</div> : null}
              {photo.parsed ? (
                <div className="mt-3 grid gap-2 text-xs text-slate-400">
                  <div className="rounded-md bg-white/[0.04] p-2">OCR confidence: {Math.round(photo.parsed.confidence)}%</div>
                  <div className="rounded-md bg-white/[0.04] p-2">Amounts found: {confirmedAmounts(photo.parsed, "spending")}</div>
                  <details className="rounded-md bg-white/[0.04] p-2">
                    <summary className="cursor-pointer text-slate-300">Text read from photo</summary>
                    <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap font-sans text-[11px] leading-4 text-slate-400">{photo.parsed.rawText || "No readable text found."}</pre>
                  </details>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

function Field({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} inputMode={type === "date" ? undefined : "decimal"} />
    </div>
  );
}

function Breakdown({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-slate-400">{label}</span>
      <span className={cn("text-right", tone === "good" ? "text-mint" : tone === "bad" ? "text-danger" : "text-white")}>{value}</span>
    </div>
  );
}

function Summary({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-[20px] bg-black/30 p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className={cn("mt-2 font-display text-3xl font-bold", tone === "good" ? "text-mint" : tone === "bad" ? "text-danger" : "text-white")}>{value}</div>
    </div>
  );
}

function recordToEditForm(record: SavedRecord) {
  return {
    date: record.date,
    note: record.note,
    fundingMyrPaid: String(record.fundingMyrPaid),
    fundingUsdReceived: String(record.fundingUsdReceived),
    merchantMyrAmount: String(record.merchantMyrAmount),
    usdDeducted: String(record.usdDeducted),
    cashbackUsd: String(record.cashbackUsd),
    referralBenefitPct: String(record.referralBenefitPct ?? 0),
    otherFeeUsd: String(record.otherFeeUsd ?? 0),
    feeRemark: record.feeRemark
  };
}

function editFormToRecord(record: SavedRecord, form: ReturnType<typeof recordToEditForm>): SavedRecord {
  return {
    ...record,
    date: form.date,
    note: form.note,
    fundingMyrPaid: toNumber(form.fundingMyrPaid),
    fundingUsdReceived: toNumber(form.fundingUsdReceived),
    merchantMyrAmount: toNumber(form.merchantMyrAmount),
    usdDeducted: toNumber(form.usdDeducted),
    cashbackUsd: toNumber(form.cashbackUsd),
    referralBenefitPct: toNumber(form.referralBenefitPct),
    otherFeeUsd: toNumber(form.otherFeeUsd),
    feeRemark: form.feeRemark
  };
}

function MonthlyRecords({
  month,
  setMonth,
  monthSummary,
  monthRecords,
  setRecords
}: {
  month: string;
  setMonth: (month: string) => void;
  monthSummary: { cashbackValue: number; cost: number; net: number; spend: number };
  monthRecords: SavedRecord[];
  setRecords: Dispatch<SetStateAction<SavedRecord[]>>;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ReturnType<typeof recordToEditForm> | null>(null);

  function beginEdit(record: SavedRecord) {
    setEditingId(record.id);
    setEditForm(recordToEditForm(record));
  }

  function updateEdit(field: keyof ReturnType<typeof recordToEditForm>, value: string) {
    setEditForm((current) => current ? { ...current, [field]: value } : current);
  }

  function discardEdit() {
    setEditingId(null);
    setEditForm(null);
  }

  function saveEdit(record: SavedRecord) {
    if (!editForm) return;
    const updated = editFormToRecord(record, editForm);
    setRecords((current) => current.map((row) => row.id === record.id ? updated : row));
    setEditingId(null);
    setEditForm(null);
  }

  return (
    <>
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-2xl font-bold">Monthly records</h2>
          <p className="text-sm text-slate-400">Saved in this browser for quick tracking.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setRecords([])} disabled={!monthRecords.length}>
            Clear records
          </Button>
          <Input className="sm:w-48" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        </div>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        <Summary label="Money spent" value={formatMyr(monthSummary.spend)} />
        <Summary label="Cashback value" value={formatMyr(monthSummary.cashbackValue)} tone="good" />
        <Summary label="FX + fee cost" value={formatMyr(monthSummary.cost)} tone={monthSummary.cost >= 0 ? "bad" : "good"} />
        <Summary label="Real cashback rate" value={formatPct(monthSummary.spend > 0 ? monthSummary.net / monthSummary.spend : 0)} tone={monthSummary.net >= 0 ? "good" : "bad"} />
      </div>

      <div className="space-y-3">
	        {monthRecords.length ? monthRecords.map((record) => {
	          const item = calculateSimpleCashback(record);
	          const isExpanded = expandedId === record.id;
	          const isEditing = editingId === record.id && editForm;
	          return (
            <Card key={record.id} className="p-0">
              <div
                role="button"
                tabIndex={0}
                className="flex w-full flex-col justify-between gap-3 p-4 text-left transition hover:bg-white/[0.03] md:flex-row md:items-center"
                onClick={() => setExpandedId((current) => current === record.id ? null : record.id)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  setExpandedId((current) => current === record.id ? null : record.id);
                }}
              >
                <div>
                  <div className="font-semibold">{record.date}{record.note ? ` · ${record.note}` : ""}</div>
                  <div className="mt-1 text-sm text-slate-400">Spent {formatMyr(record.merchantMyrAmount)} · {formatUsd(record.usdDeducted)} deducted</div>
                  {record.feeRemark ? <div className="mt-1 text-xs text-slate-500">Fees: {record.feeRemark}</div> : null}
                </div>
                <div className="flex items-center gap-4 self-end md:self-auto">
                  <div className="text-right">
                    <div className={cn("font-display text-xl font-bold", item.netCashbackProfitMyr >= 0 ? "text-mint" : "text-danger")}>{formatMyr(item.netCashbackProfitMyr)}</div>
                    <div className="text-xs text-slate-500">real cashback {formatPct(item.actualCashbackRate)}</div>
                  </div>
                  <ChevronDown className={cn("h-5 w-5 text-slate-500 transition", isExpanded ? "rotate-180 text-slate-200" : "")} />
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation();
                      setRecords((current) => current.filter((row) => row.id !== record.id));
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      event.stopPropagation();
                      setRecords((current) => current.filter((row) => row.id !== record.id));
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition hover:bg-white/10 hover:text-white"
                    title="Delete record"
                  >
                    <Trash2 className="h-4 w-4" />
                  </span>
                </div>
              </div>
	              {isExpanded ? (
	                <div className="border-t border-white/10 px-4 pb-4 pt-3">
	                  {isEditing ? (
	                    <div className="space-y-4">
	                      <div className="grid gap-4 md:grid-cols-2">
	                        <Field label="Spending date" type="date" value={editForm.date} onChange={(value) => updateEdit("date", value)} />
	                        <Field label="Note" value={editForm.note} onChange={(value) => updateEdit("note", value)} />
	                        <Field label="MYR paid to convert/fund card" value={editForm.fundingMyrPaid} onChange={(value) => updateEdit("fundingMyrPaid", value)} />
	                        <Field label="USD received after conversion fees" value={editForm.fundingUsdReceived} onChange={(value) => updateEdit("fundingUsdReceived", value)} />
	                        <Field label="Merchant purchase amount (MYR)" value={editForm.merchantMyrAmount} onChange={(value) => updateEdit("merchantMyrAmount", value)} />
	                        <Field label="USD deducted by card" value={editForm.usdDeducted} onChange={(value) => updateEdit("usdDeducted", value)} />
	                        <Field label="Cashback received or expected (USD)" value={editForm.cashbackUsd} onChange={(value) => updateEdit("cashbackUsd", value)} />
	                        <Field label="Referral benefit (%)" value={editForm.referralBenefitPct} onChange={(value) => updateEdit("referralBenefitPct", value)} />
	                        <Field label="Other fees total (USD)" value={editForm.otherFeeUsd} onChange={(value) => updateEdit("otherFeeUsd", value)} />
	                        <Field label="Fee remarks" value={editForm.feeRemark} onChange={(value) => updateEdit("feeRemark", value)} />
	                      </div>
	                      <div className="flex flex-col gap-3 sm:flex-row">
	                        <Button onClick={() => saveEdit(record)}>Save changes</Button>
	                        <Button variant="secondary" onClick={discardEdit}>Discard changes</Button>
	                      </div>
	                    </div>
	                  ) : (
	                    <div className="space-y-4">
	                      <div className="grid gap-3 text-sm md:grid-cols-2">
	                        <Breakdown label="MYR paid to fund" value={formatMyr(record.fundingMyrPaid)} />
	                        <Breakdown label="USD received" value={formatUsd(record.fundingUsdReceived)} />
	                        <Breakdown label="Real funding rate" value={`${item.fundingRateMyrPerUsd.toFixed(4)} MYR/USD`} />
	                        <Breakdown label="Merchant amount" value={formatMyr(record.merchantMyrAmount)} />
	                        <Breakdown label="USD deducted" value={formatUsd(record.usdDeducted)} />
	                        <Breakdown label="Cashback USD" value={formatUsd(record.cashbackUsd)} tone="good" />
	                        <Breakdown label="Cashback value" value={formatMyr(item.cashbackValueMyr)} tone="good" />
	                        <Breakdown label="Referral benefit" value={`${formatMyr(item.referralBenefitMyr)} (${(record.referralBenefitPct ?? 0).toFixed(2)}%)`} tone="good" />
	                        <Breakdown label="Total cashback value" value={formatMyr(item.totalCashbackValueMyr)} tone="good" />
	                        <Breakdown label="FX + fee cost" value={formatMyr(item.totalFxAndFeeCostMyr)} tone={item.totalFxAndFeeCostMyr >= 0 ? "bad" : "good"} />
	                        <Breakdown label="Visible fees" value={formatUsd(item.visibleFeesUsd)} tone={item.visibleFeesUsd > 0 ? "bad" : undefined} />
	                        <Breakdown label="Net cashback earned" value={formatMyr(item.netCashbackProfitMyr)} tone={item.netCashbackProfitMyr >= 0 ? "good" : "bad"} />
	                      </div>
	                      <Button variant="secondary" onClick={() => beginEdit(record)}>Edit details</Button>
	                    </div>
	                  )}
	                </div>
	              ) : null}
            </Card>
          );
        }) : (
          <Card className="text-center text-slate-400">No records saved for this month yet.</Card>
        )}
      </div>
    </>
  );
}
