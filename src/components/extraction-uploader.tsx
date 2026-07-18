"use client";

import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ExtractionUploader({ onExtracted }: { onExtracted: (data: unknown) => void }) {
  const [message, setMessage] = useState("Upload one or two screenshots.");
  const [busy, setBusy] = useState(false);

  async function submit(formData: FormData) {
    setBusy(true);
    setMessage("Extracting transaction fields...");
    const response = await fetch("/api/extract", { method: "POST", body: formData });
    const payload = await response.json();
    setBusy(false);
    if (!response.ok) {
      setMessage(payload.error ?? "Extraction failed. Continue manually.");
      return;
    }
    onExtracted(payload.extraction);
    const lowConfidence = payload.extraction?.platform?.confidence < 0.7;
    setMessage(lowConfidence ? "Platform confidence is low. Select the platform before confirming." : "Extraction complete. Review every field before saving.");
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-3">
        <UploadCloud className="h-5 w-5 text-cyan" />
        <div>
          <div className="font-semibold">Screenshot extraction</div>
          <p className="text-sm text-slate-400">{message}</p>
        </div>
      </div>
      <form action={submit} className="flex flex-col gap-3 sm:flex-row">
        <input name="screenshots" type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" multiple className="w-full rounded-md border border-white/10 bg-white/[0.06] p-2 text-sm text-slate-300" />
        <Button disabled={busy} type="submit">{busy ? "Extracting" : "Extract"}</Button>
      </form>
    </Card>
  );
}
