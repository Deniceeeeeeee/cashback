# Cashback Lens

**See what your cashback really earned.**

Cashback Lens is a simple Next.js app that helps compare advertised cashback with the real profit left after currency spread, funding cost, transfer fees, and referral benefits.

The main workflow is built around screenshots: upload the photo where you converted MYR into another card currency, upload one or more spending transaction photos, confirm the extracted numbers, then save the record for monthly tracking.

## Features

- Photo upload for funding/conversion screenshots.
- Photo upload for one or more spending screenshots from the same conversion.
- OCR extraction using Tesseract.js, with manual confirmation before saving.
- Supports MYR plus a detected card currency such as USD, SGD, EUR, GBP, AUD, or other currency codes.
- Calculates real cashback percentage after FX spread and visible fees.
- Optional referral benefit percentage, such as an extra 1%.
- Monthly records saved in the browser with expandable/editable transaction details.
- Monthly totals for money spent, cashback value, FX + fee cost, and net profit.
- Clickable MYR/USD display toggle for monthly totals.
- Financial Planning section for target profit, spending needed, and cards required.
- Currency Rates section powered by Frankfurter for daily MYR reference rates.

## Main Sections

### Cashback

Use this when you want to calculate real cashback from actual transactions.

Required inputs:

- MYR paid to fund or convert.
- Card currency received after conversion fees.
- Merchant purchase amount in MYR.
- Card currency deducted.
- Cashback received or expected.
- Optional referral benefit percentage.
- Optional other fee remarks.

You can upload multiple spending photos. Each spending photo can become its own saved monthly record while sharing the same funding/conversion details.

### Financial Planning

Use this when you want to estimate how much spending is needed to hit a target monthly profit.

Built-in card rules:

- Plasma One Core: first $1,000 at 3%, next $1,000 at 2%, next $1,000 at 1%, rest at 0.25%.
- ether.fi: first $2,000 at 3%, next $1,000 at 1%, rest at 0.5%.

There is also an Other card option where you can key in your own cashback rate and spend limit.

### Currency Rates

Use this when you want to check reference exchange rates for a day.

The app fetches MYR rates from Frankfurter and shows them as:

```text
1 USD = RM 4.xx
1 SGD = RM 3.xx
```

If the chosen date is not available yet, the app shows the latest available rate date instead of hiding it.

## Calculation

The cashback calculation uses this idea:

```text
Real funding rate = MYR paid / card currency received

Actual purchase cost in MYR =
  (card currency deducted + visible fees) * real funding rate

FX + fee cost =
  actual purchase cost in MYR - merchant purchase amount in MYR

Cashback value in MYR =
  cashback received * real funding rate

Referral benefit in MYR =
  merchant purchase amount in MYR * referral benefit %

Net cashback profit =
  cashback value + referral benefit - FX + fee cost

Actual cashback rate =
  net cashback profit / merchant purchase amount in MYR
```

This means the app values cashback based on the real rate you paid to get the card currency, not only the advertised card cashback rate.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Tesseract.js OCR
- Frankfurter exchange-rate API
- Vitest

## Local Development

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Run tests:

```bash
npm run test
```

## Environment Variables

Create `.env.local` from `.env.example` when needed.

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_EMAIL=
OCR_PROVIDER=mock
OCR_API_KEY=
EXCHANGE_RATE_PROVIDER=exchangerate_host
EXCHANGE_RATE_API_KEY=
UPLOAD_MAX_BYTES=8388608
UPLOAD_RATE_LIMIT_PER_HOUR=20
```

The current simple homepage does not require Supabase to calculate cashback locally. Some older dashboard/auth routes are still in the project and may require Supabase variables if you open those routes.

## OCR Notes

OCR is helpful, but screenshots can still be misread. Always confirm the extracted figures before saving.

The app shows:

- OCR confidence.
- Amounts found.
- Raw text read from the photo.
- A button to read the photo again.

If OCR fails, you can still type the details manually.

## Currency Rate Notes

Currency rates come from Frankfurter. These are daily reference rates, not second-by-second trading prices.

Historical dates are useful for comparing app transaction rates against a neutral daily benchmark. If a rate is not published for the selected date, the app displays the latest available rate date clearly.

## Data Storage

The simple monthly records are saved in the browser's local storage. They stay on the same browser/device unless cleared.

Use Export CSV if you want a file copy of your records.
