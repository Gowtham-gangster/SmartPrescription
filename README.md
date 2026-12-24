# SmartPrescription

A full-stack medication reminder and prescription management web app built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS / Radix UI**, **Zustand**, and **Supabase** (Postgres, Auth, Row Level Security, and private Storage).

> **Medical Disclaimer:** SmartPrescription is for informational and reminder purposes only and is **not medical advice**. OCR prescription extraction can be inaccurate — always verify every extracted medicine name, strength, frequency, and instruction against your physical prescription before saving. Always consult a qualified healthcare professional before starting, stopping, or changing any medication.

## Features

- **Authentication & Profiles** — Sign up, sign in, sign out, session restore via `onAuthStateChange`, password reset, and editable profile settings (role cannot be self-modified).
- **Medicines & Schedules** — Add, edit, delete, and track stock counts, refill thresholds, color tags, custom schedules, and safety limits.
- **Today's Doses & History** — Mark doses as taken/skipped/missed, automatic stock decrement, refill warnings, dose history filtering, and 7-day adherence stats.
- **Notifications & Voice Reminders** — In-app notifications persisted in Supabase, browser Notification API alerts, and Web Speech API voice reminders + prescription voice player.
- **OCR Prescription Upload** — Client-side Tesseract.js / PDF.js extraction with editable review before saving. Uploaded files are stored in a **private** Supabase Storage bucket (`prescriptions`) under `<user_id>/` with 10 MB / MIME limits and signed URLs.
- **Chronic Disease Profiles** — Create, edit, delete disease profiles and download generated PDF guidelines.
- **Caregiver Linking** — Patients receive a unique 8-character invite code. Caregivers link via a rate-limited `SECURITY DEFINER` Postgres function (`link_caregiver_by_invite_code`) and get **read-only** access to linked patients' medicines, schedules, and dose logs. Either side can remove the link.
- **Orders Tracking** — Track medication orders in Supabase and automatically update linked medicine stock counts.
- **Video Consultation Appointments** — Persist demo appointments in Supabase and generate Jitsi Meet demo room links.
- **Accessibility** — Elderly mode (larger text and touch targets), dark theme, keyboard navigation, and responsive desktop/tablet/mobile layouts.

## Sample Data & Known Limits

- **Sample Doctor Directory** (`src/data/doctors.ts`): Doctor names, ratings, fees, and contact info on the Video Consultation page are static sample data. Booking stores an appointment row in Supabase with a Jitsi demo room link; no real doctor booking, billing, or payments occur.
- **Sample Medicine Store** (`src/data/vendors.ts`): Pharmacy vendor listings, prices, delivery times, and ratings are static sample data with external links only. No real payments or pharmacy fulfillment happen in this app.
- **External Integrations** (`/integrations`): Truepill, FDB, Surescripts, and Twilio integrations are **not configured** because they require server-side credentials (e.g., Supabase Edge Functions).
- **Browser Reminders & Voice**: Dose reminder notifications and speech synthesis operate inside the browser session (no background push service or SMS gateway configured).
- **EmailJS Notifications**: Optional client-side email notifications use EmailJS if enabled in Settings.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Radix UI, Zustand, TanStack Query, Framer Motion, Tesseract.js, PDF.js, jsPDF
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, Storage, PL/pgSQL RPC)
- **Testing:** Vitest, Testing Library, fast-check
- **Hosting:** Vercel (`vercel.json` SPA rewrites)

## Getting Started

### 1. Clone and install
```bash
git clone https://github.com/Gowtham-gangster/WebReminder.git
cd WebReminder
npm install
```

### 2. Configure Supabase
1. Create a new project at [supabase.com](https://supabase.com).
2. Apply the database migration in [`supabase/migrations/20261224000001_initial_schema.sql`](supabase/migrations/20261224000001_initial_schema.sql) using either:
   - **Supabase CLI:**
     ```bash
     npx supabase link --project-ref <your-project-ref>
     npx supabase db push
     ```
   - **SQL Editor:** Paste and run the contents of `20261224000001_initial_schema.sql` in the Supabase Dashboard.
3. Verify the private Storage bucket `prescriptions` exists (created automatically by the migration) with 10 MB limit and MIME types `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
4. (Optional) Regenerate TypeScript types:
   ```bash
   npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
   ```

### 3. Environment variables
Copy `.env.example` to `.env.local` and fill in your **public** Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```
> **Never** put a `service_role` key or any private secret in frontend code or commit `.env.local`.

### 4. Run locally
```bash
npm run dev
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server (`http://localhost:8080`) |
| `npm run build` | Production build to `dist/` |
| `npx tsc -p tsconfig.app.json --noEmit` | TypeScript check |
| `npx eslint .` | ESLint check |
| `npm run test:run` | Run unit & component tests with Vitest |
| `npm run test:rls` | Run live Supabase RLS integration tests (`tests/rls.test.ts`) |

## Security Architecture

- Row Level Security (RLS) is enabled on every table: `profiles`, `medicines`, `schedules`, `dose_logs`, `disease_profiles`, `prescriptions`, `notifications`, `caregiver_links`, `caregiver_link_attempts`, `orders`, and `appointments`.
- `schedules` policies check ownership through their parent `medicines` row.
- `profiles` prevents users from changing their own `role` via a `BEFORE UPDATE` trigger.
- `caregiver_links` forbids direct `INSERT`; linking only succeeds through `public.link_caregiver_by_invite_code(text)` (`SECURITY DEFINER`, fixed `search_path`, max 5 attempts per 15 minutes per user).
- Linked caregivers receive `SELECT`-only access to that patient's `medicines`, `schedules`, and `dose_logs`.
- Prescription files live in a private bucket scoped by `(storage.foldername(name))[1] = auth.uid()::text` and are accessed via short-lived signed URLs.

## Deployment (Vercel)

1. Import `https://github.com/Gowtham-gangster/WebReminder.git` into Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
3. `vercel.json` is configured with SPA rewrites to `/index.html`.
