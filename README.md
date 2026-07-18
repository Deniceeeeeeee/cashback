# Cashback Lens

Cashback Lens is a production-ready Next.js app for calculating the real profit behind two cashback routes:

- Plasma One Core: `MYR -> Wise -> Lead Bank -> Plasma One`
- ether.fi Core: `Plasma One -> Binance -> ether.fi`

Tagline: **See what your cashback really earned.**

## What is built

- Email/password Supabase authentication
- Supabase PostgreSQL schema, seed data, and RLS policies
- Separate Plasma and ether.fi transaction entry flows
- Temporary screenshot upload endpoint with file type and size validation
- Configurable OCR provider abstraction
- Historical exchange-rate provider abstraction with database caching
- Progressive Core cashback tiers with effective-date support
- Monthly dashboard with realized, unrealized, pending, fees, wear, and net profit summaries
- Transaction detail page with structured values and calculation explanation
- Admin panel protected by profile role
- Unit tests for the financial calculation engine

## Project structure

```text
src/app                    Next.js App Router pages and API routes
src/components             UI, auth, uploader, transaction form
src/lib/finance            Cashback, FX spread, conversion, profit logic
src/lib/providers          OCR and exchange-rate provider abstractions
src/lib/supabase           Browser/server/middleware Supabase clients
supabase/migrations        Database schema and RLS
supabase/seed.sql          Initial Core cashback tiers
tests                      Vitest financial tests
```

## Environment variables

Copy `.env.example` to `.env.local` and fill:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_EMAIL=
OCR_PROVIDER=mock
OCR_API_KEY=
OCR_PROVIDER_URL=
EXCHANGE_RATE_PROVIDER=exchangerate_host
EXCHANGE_RATE_API_KEY=
UPLOAD_MAX_BYTES=8388608
UPLOAD_RATE_LIMIT_PER_HOUR=20
```

`OCR_PROVIDER=mock` returns an empty low-confidence extraction so the review/manual flow can be tested locally without storing screenshots. Set `OCR_PROVIDER=http` and `OCR_PROVIDER_URL` for a custom server-side vision/OCR service.

## Supabase setup

1. Create a Supabase project.
2. Add the values from Supabase Project Settings to `.env.local`.
3. Run the migration in `supabase/migrations/001_initial_schema.sql`.
4. Run `supabase/seed.sql`.
5. Set the initial admin email before users are created:

```sql
alter database postgres set app.admin_email = 'you@example.com';
```

If the admin user already exists, update their profile manually:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Local development

```bash
npm install
npm run dev
npm run test
```

Open [http://localhost:3000](http://localhost:3000).

## Deployment

1. Push this repository to GitHub or your Vercel-connected git provider.
2. Create a Vercel project from the repository.
3. Add all environment variables in Vercel Project Settings.
4. Apply Supabase migrations and seed data in the target Supabase project.
5. Deploy.

All OCR and exchange-rate keys are used only from server routes. Supabase RLS limits user data access to the owning user, while admin pages require the `admin` profile role.

## Screenshot extraction limitations

The app includes a provider interface and secure upload/extraction endpoint. The default mock provider intentionally does not perform OCR. Connect a production OCR provider through `OCR_PROVIDER=http` and return the structured extraction shape defined in `src/lib/providers/ocr.ts`.

Screenshots are treated as temporary: the API validates images, sends them to the provider, returns structured fields for review, and does not persist the files. Users must confirm structured data before it is saved.
