# SmartPrescription

**Live Demo:** [https://smart-prescription.vercel.app](https://smart-prescription.vercel.app) · **Repository:** [GitHub](https://github.com/Gowtham-gangster/SmartPrescription)

A calm, accessible medication reminder and prescription management web application built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS / Radix UI**, **Zustand**, and **Supabase** (PostgreSQL, Auth, Row Level Security, and private Storage).

Designed for **patients**, **elderly users**, and **caregivers**, with an optional Elderly Mode (18px+ typography, 56px touch targets, visible icon labels), full **Light / Dark / System** theming, and a built-in **Local Demo Mode** so the UI can be explored before connecting a Supabase project.

> **Medical Disclaimer:** SmartPrescription is for informational and reminder purposes only and is **not medical advice**. Automatic OCR prescription extraction can be inaccurate — always verify every extracted medicine name, strength, frequency, and instruction against your physical prescription before saving. Always consult a qualified healthcare professional before starting, stopping, or changing any medication.

---

## Features

### Core Medication Tracking
- **Dashboard** — Above-the-fold **Next Dose** hero card (Take / Skip / Speak), compact missed-dose notice, Today's schedule timeline grouped by Morning, Afternoon, Evening, and Night, 4-up adherence & stock stats, and quick links.
- **Medicines & Schedules** — Responsive 1/2/3-column grid with search, stock filters (`All` / `Low stock` / `Out of stock`), form filter, compact cards showing remaining supply and estimated days left (`28 left, about 14 days`) with a transparent refill-alert scale bar, and a 4-step **Add / Edit Medicine** wizard (`Medicine → Schedule → Stock → Review`).
- **History & Adherence** — Filterable dose log table (converts to stacked cards on mobile), daily **Adherence Bar Chart** (`Recharts`), and interactive **Dose Calendar** highlighting taken and missed days.
- **Orders Tracking** — Track medication orders and automatically update linked medicine stock counts.

### Smart Assistance & Care
- **OCR Prescription Upload** — Drag-and-drop or mobile camera capture with Tesseract.js / PDF.js text extraction, side-by-side image/text and editable medicine review, and schedule preset selection. Files are stored in a **private** Supabase Storage bucket (`prescriptions`) scoped to `<user_id>/` with a 10 MB limit and signed URLs.
- **Voice Reminders & Player** — Web Speech API spoken dose reminders, test voice settings, and a dedicated Prescription Voice player.
- **Chronic Disease Profiles** — Create, edit, and delete disease profiles with generated PDF guideline downloads.
- **Caregiver Sharing** — Patients receive a unique 8-character invite code. Caregivers link via a rate-limited `SECURITY DEFINER` Postgres function (`link_caregiver_by_invite_code`) and receive **read-only** access to that patient's medicines, schedules, and dose logs. Either side can remove the link.
- **Video Consultation Appointments** — Save appointments to Supabase and generate open Jitsi Meet demo room links.

### Accessibility & Theming
- **Light, Dark, and System** theme modes persisted in browser storage with WCAG 2.1 AA contrast tokens.
- **Elderly Mode** with larger text (`18px+`), `56px` touch targets, and visible text labels on icons.
- **Responsive App Shell** with a grouped desktop sidebar (`Today`, `My health`, `Services`, `Settings`), tablet slide-over drawer, and a 5-slot mobile bottom bar (`Today`, `Medicines`, `Add`, `History`, `More`).
- **Reduced Motion & Keyboard Focus** honoring `prefers-reduced-motion` with clear 2px focus-visible rings. Status is never conveyed by color alone (always paired with an icon and label).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite 5, Tailwind CSS, Radix UI, Zustand, TanStack Query |
| Media & Docs | Tesseract.js (OCR), PDF.js, jsPDF, pdf-lib, Recharts, Lucide Icons, Framer Motion |
| Backend | Supabase (PostgreSQL, Auth, Row Level Security, Storage, PL/pgSQL RPC) |
| Testing | Vitest, Testing Library, fast-check, jsdom |
| Hosting | Vercel (`vercel.json` SPA rewrites) |

---

## Getting Started

### 1. Clone and install
```bash
git clone https://github.com/Gowtham-gangster/SmartPrescription.git
cd SmartPrescription
npm install
```

### 2. Run immediately with Local Demo Mode (no Supabase required)
```bash
npm run dev
```
Open `http://localhost:8080` (or pass `--port 7505` if desired). When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set, SmartPrescription automatically starts in **Local Demo Mode** using browser `localStorage` and these sample accounts:

| Role | Email | Password | Invite Code |
|---|---|---|---|
| **Patient** | `patient.demo@example.com` | `DemoPass!123` | `DEMO2026` |
| **Caregiver** | `caregiver.demo@example.com` | `DemoPass!123` | — |

As soon as you add real Supabase keys to `.env.local`, Local Demo Mode disables automatically and all requests go strictly to Supabase.

### 3. Connect Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Apply the migration in [`supabase/migrations/20261224000001_initial_schema.sql`](supabase/migrations/20261224000001_initial_schema.sql):
   - **Option A — Supabase CLI:**
     ```bash
     npx supabase link --project-ref <your-project-ref>
     npx supabase db push
     ```
   - **Option B — SQL Editor:** Paste and run the contents of `supabase/migrations/20261224000001_initial_schema.sql` in your Supabase Dashboard.
3. Verify the private Storage bucket `prescriptions` exists (created by the migration) with a 10 MB limit and MIME allow-list: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
4. *(Optional)* Regenerate TypeScript schema types:
   ```bash
   npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
   ```
5. Copy `.env.example` to `.env.local` and set your **public** Supabase values:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

> **Security:** Never place a `service_role` key or any private secret in frontend code, `.env.example`, or version control. `.gitignore` excludes all `.env*` files except `.env.example`.

---

## Project Structure

```text
SmartPrescription/
├── supabase/
│   └── migrations/
│       ├── 20261224000001_initial_schema.sql  # Postgres schema, triggers, RLS, RPC & Storage
│       └── README.md
├── src/
│   ├── components/
│   │   ├── layout/Layout.tsx                  # Unified AppShell (desktop sidebar, drawer, mobile bar)
│   │   ├── dashboard/                         # QuickStats, TodayScheduleList, DoseActionModal
│   │   ├── medicines/                         # Compact MedicineCard, 4-step MedicineForm
│   │   ├── history/                           # Adherence chart, calendar & responsive table/cards
│   │   ├── chronic-diseases/                  # Disease selection, form, guidelines & saved profiles
│   │   ├── notifications/                     # NotificationBell popover & empty state
│   │   ├── ui/                                # Flat calm base primitives & StatusBadge
│   │   ├── ThemeProvider.tsx                  # Light / Dark / System theme context
│   │   ├── ThemeToggle.tsx                    # Compact & segmented theme controls
│   │   └── MedicalDisclaimer.tsx              # Reusable disclaimer banner
│   ├── data/                                  # Static sample catalogs (doctors, vendors, diseases)
│   ├── hooks/                                 # Voice reminders, mobile & toast hooks
│   ├── lib/                                   # Supabase client, demo-mode store, utilities
│   ├── pages/                                 # Route pages
│   ├── services/
│   │   ├── api/                               # Typed Supabase services + snake/camel mappers
│   │   ├── appointment-service.ts             # Supabase-backed appointment scheduling
│   │   ├── ocr-service.ts                     # Tesseract.js / PDF.js extraction
│   │   └── pdf-generator.ts                   # jsPDF chronic-disease guide generator
│   ├── store/useStore.ts                      # Zustand store with optimistic rollback
│   ├── styles/design-system.ts                # Design tokens (palette, type, radius, motion)
│   └── types/                                 # App & generated Supabase Database types
├── tests/
│   └── rls.test.ts                            # Live Supabase Row Level Security integration tests
├── vercel.json                                # SPA rewrite configuration
└── vite.config.ts                             # Vite & Vitest jsdom configuration
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npx tsc -p tsconfig.app.json --noEmit` | Run strict TypeScript checking |
| `npx eslint .` | Run ESLint across the repository |
| `npm run test:run` | Run unit and component tests with Vitest |
| `npm run test:rls` | Run live Supabase RLS tests (`tests/rls.test.ts`) |

---

## Security Architecture

- **Row Level Security (RLS)** is enabled on every table: `profiles`, `medicines`, `schedules`, `dose_logs`, `disease_profiles`, `prescriptions`, `notifications`, `caregiver_links`, `caregiver_link_attempts`, `orders`, and `appointments`.
- **`schedules` Ownership** is enforced via the parent `medicines.user_id`.
- **Role Protection:** A `BEFORE UPDATE` trigger prevents `anon` and `authenticated` callers from changing their own `role`.
- **Caregiver Linking:** Direct `INSERT`/`UPDATE` on `caregiver_links` is revoked. Linking occurs solely through `public.link_caregiver_by_invite_code(text)` (`SECURITY DEFINER`, fixed `search_path`, max 5 attempts per 15 minutes per user). Linked caregivers receive `SELECT`-only access to that patient's `medicines`, `schedules`, and `dose_logs`.
- **Private Prescription Storage:** Objects are isolated by folder (`(storage.foldername(name))[1] = auth.uid()::text`) and accessed via short-lived signed URLs.

---

## Sample Data & Known Limits

- **Sample Doctor Directory** (`src/data/doctors.ts`): Doctor profiles, ratings, fees, and availability on Video Consultation are static sample data. Booking persists an appointment record in Supabase with a Jitsi demo room link; no real doctor booking, billing, or payments occur.
- **Sample Medicine Store** (`src/data/vendors.ts`): Vendor listings, prices, delivery fees, and ratings are static sample data linking to external pharmacy websites. No real payments or pharmacy fulfillment happen inside the app.
- **External Integrations** (`/integrations`): Truepill, FDB, Surescripts, and Twilio are **not configured** because they require server-side credentials (e.g., Supabase Edge Functions).
- **Reminders & Voice:** Browser Notification API reminders and Web Speech API synthesis run while the app is open in the browser (no background push server or SMS gateway configured).
- **Live RLS Suite:** `npm run test:rls` requires a configured Supabase project with the migration applied and email confirmation disabled for the test run.

---

## Deployment (Vercel)

1. Import `https://github.com/Gowtham-gangster/SmartPrescription.git` into Vercel.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` handles client-side SPA routing automatically.

---

## License

MIT
