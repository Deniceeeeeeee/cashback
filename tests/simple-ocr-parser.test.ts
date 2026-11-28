import { describe, expect, it } from "vitest";
import { parseTransactionPhotoText } from "@/lib/ocr/simple-transaction-parser";

describe("simple transaction OCR parser", () => {
  it("extracts date, MYR amount, app rate, cashback, and fees from transaction text", () => {
    const parsed = parseTransactionPhotoText(`
      ether.fi Card
      Transaction date 2026-07-13
      Merchant spend RM402.00
      Exchange rate 4.02 MYR / USD
      Cashback USD 12.00
      Network fee USD 0.30
    `, 88);

    expect(parsed.date).toBe("2026-07-13");
    expect(parsed.myrAmount).toBeCloseTo(402);
    expect(parsed.appMyrPerUsd).toBeCloseTo(4.02);
    expect(parsed.cashbackUsd).toBeCloseTo(12);
    expect(parsed.networkFeeUsd).toBeCloseTo(0.3);
    expect(parsed.confidence).toBe(88);
  });

  it("extracts day-month-year dates", () => {
    const parsed = parseTransactionPhotoText("Wise transfer 13/07/2026 RM5100 fee RM30.92 rate 4.12", 70);
    expect(parsed.date).toBe("2026-07-13");
    expect(parsed.conversionFeeMyr).toBeCloseTo(30.92);
    expect(parsed.detectedRates).toContain(4.12);
  });

  it("extracts funding conversion amounts with suffix currencies", () => {
    const parsed = parseTransactionPhotoText(`
      Wise
      You paid 4,150.00 MYR
      Recipient gets 1,000.00 USD
      Total paid 4,150.00 MYR
      Exchange rate 4.15 MYR/USD
    `, 81);

    expect(parsed.fundingMyrPaid).toBeCloseTo(4150);
    expect(parsed.fundingUsdReceived).toBeCloseTo(1000);
    expect(parsed.detectedAmounts).toContain("MYR 4,150.00");
    expect(parsed.detectedAmounts).toContain("USD 1,000.00");
  });

  it("prefers converted-to USD over generic To USD labels", () => {
    const parsed = parseTransactionPhotoText(`
      Moved
      To USD
      88 General
      Transaction details
      Converted from 3,000 MYR
      Fee 18.19 MYR
      Exchange rate 1MYR = 0.2457 USD
      Converted to 732.63 USD
      Completed Tuesday, 30 June 2026
    `, 87);

    expect(parsed.fundingMyrPaid).toBeCloseTo(3000);
    expect(parsed.conversionFeeMyr).toBeCloseTo(18.19);
    expect(parsed.fundingUsdReceived).toBeCloseTo(732.63);
    expect(parsed.date).toBe("2026-06-30");
  });

  it("extracts the July 11 screenshot style text", () => {
    const parsed = parseTransactionPhotoText(`
      RESTORAN HWA WEI XUAN -$31.08 Jul 11, 8:38 PM
      Cashback Base +$0.62
      Merchant charge MYR 124.30
      Exchange rate $1 = MYR 4.00
      Your total $31.08
    `, 92);

    expect(parsed.date).toBe("2026-07-11");
    expect(parsed.myrAmount).toBeCloseTo(124.3);
    expect(parsed.cashbackUsd).toBeCloseTo(0.62);
    expect(parsed.appMyrPerUsd).toBeCloseTo(4);
  });

  it("repairs a missing USD thousands prefix when MYR pair makes the rate impossible", () => {
    const parsed = parseTransactionPhotoText(`
      Transaction Details
      - RM4,474.85 MYR
      - $116.84 USD
      ZURICH MTR EPAYMENT
      Cashback + $33.50 USD
      Transaction Amount 4474.85 MYR
    `, 83);

    expect(parsed.myrAmount).toBeCloseTo(4474.85);
    expect(parsed.usdDeducted).toBeCloseTo(1116.84);
    expect(parsed.appMyrPerUsd).toBeCloseTo(4.0067, 4);
    expect(parsed.cashbackUsd).toBeCloseTo(33.5);
  });

  it("detects a non-USD foreign currency beside MYR", () => {
    const parsed = parseTransactionPhotoText(`
      Converted from 1,000 MYR
      Converted to 285.71 SGD
      Merchant charge MYR 350.00
      Total 100.00 SGD
      Cashback 3.00 SGD
    `, 84);

    expect(parsed.currencyCode).toBe("SGD");
    expect(parsed.fundingMyrPaid).toBeCloseTo(1000);
    expect(parsed.fundingUsdReceived).toBeCloseTo(285.71);
    expect(parsed.usdDeducted).toBeCloseTo(100);
    expect(parsed.cashbackUsd).toBeCloseTo(3);
  });

  it("does not mistake a cashback percentage for the USD transaction amount", () => {
    const parsed = parseTransactionPhotoText(`
      Transaction Details
      - RM 118.80 MYR
      - $29.57 USD
      SURREAL BY SCOBY
      Oct 22, 2026 at 1:40:41 PM
      Cashback + $0.88 USD 3%
      Transaction Amount 118.80 MYR
    `, 82);

    expect(parsed.date).toBe("2026-10-22");
    expect(parsed.myrAmount).toBeCloseTo(118.8);
    expect(parsed.usdDeducted).toBeCloseTo(29.57);
    expect(parsed.cashbackUsd).toBeCloseTo(0.88);
    expect(parsed.detectedAmounts).not.toContain("USD 3");
  });

  it("does not treat the card total as a fee when the screenshot says zero fees", () => {
    const parsed = parseTransactionPhotoText(`
      JPJ-UTC MELAKA
      -$139.87
      Today, 3:32 PM
      Cashback - Base +$5.59
      Merchant charge MYR 575.20
      Exchange rate $1 = MYR 4.11239
      FX fee Zero fees
      Your total $139.87
    `, 84);

    expect(parsed.myrAmount).toBeCloseTo(575.2);
    expect(parsed.usdDeducted).toBeCloseTo(139.87);
    expect(parsed.cashbackUsd).toBeCloseTo(5.59);
    expect(parsed.fixedTransferFeeUsd).toBeUndefined();
    expect(parsed.appMyrPerUsd).toBeCloseTo(4.11239, 4);
  });
});
