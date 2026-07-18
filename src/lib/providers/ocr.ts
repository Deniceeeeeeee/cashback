export type ExtractedField<T = string | number | null> = {
  value: T;
  confidence: number;
};

export type OcrExtraction = {
  platform: ExtractedField<"Wise" | "Plasma One" | "Binance" | "ether.fi" | null>;
  transactionDate: ExtractedField<string | null>;
  transactionTime: ExtractedField<string | null>;
  inputCurrency: ExtractedField<string | null>;
  outputCurrency: ExtractedField<string | null>;
  amountSent: ExtractedField<number | null>;
  amountReceived: ExtractedField<number | null>;
  visibleFee: ExtractedField<number | null>;
  feeCurrency: ExtractedField<string | null>;
  exchangeRate: ExtractedField<number | null>;
  network: ExtractedField<string | null>;
  cashbackAmount: ExtractedField<number | null>;
  cashbackToken: ExtractedField<string | null>;
  tokenAmount: ExtractedField<number | null>;
  conversionRate: ExtractedField<number | null>;
  transactionStatus: ExtractedField<string | null>;
  merchantSpendingAmount: ExtractedField<number | null>;
  merchantSpendingCurrency: ExtractedField<string | null>;
  rawText?: string;
};

export interface OcrProvider {
  extract(files: File[]): Promise<OcrExtraction>;
}

const empty = <T>(value: T, confidence = 0): ExtractedField<T> => ({ value, confidence });

export class MockOcrProvider implements OcrProvider {
  async extract(files: File[]): Promise<OcrExtraction> {
    return {
      platform: empty(null, files.length ? 0.2 : 0),
      transactionDate: empty(null),
      transactionTime: empty(null),
      inputCurrency: empty(null),
      outputCurrency: empty(null),
      amountSent: empty(null),
      amountReceived: empty(null),
      visibleFee: empty(null),
      feeCurrency: empty(null),
      exchangeRate: empty(null),
      network: empty(null),
      cashbackAmount: empty(null),
      cashbackToken: empty(null),
      tokenAmount: empty(null),
      conversionRate: empty(null),
      transactionStatus: empty(null),
      merchantSpendingAmount: empty(null),
      merchantSpendingCurrency: empty(null),
      rawText: "Mock provider configured. Enter or correct all fields before confirmation."
    };
  }
}

export class HttpVisionOcrProvider implements OcrProvider {
  async extract(files: File[]): Promise<OcrExtraction> {
    if (!process.env.OCR_API_KEY) throw new Error("OCR_API_KEY is not configured");
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const response = await fetch(process.env.OCR_PROVIDER_URL!, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OCR_API_KEY}` },
      body: formData
    });
    if (!response.ok) throw new Error(`OCR provider failed with ${response.status}`);
    return response.json();
  }
}

export function getOcrProvider(): OcrProvider {
  if (process.env.OCR_PROVIDER === "http") return new HttpVisionOcrProvider();
  return new MockOcrProvider();
}
