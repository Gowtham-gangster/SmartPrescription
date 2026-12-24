# Supabase Migrations

Apply migrations to your Supabase project using either method:

## Option 1: Supabase CLI
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

## Option 2: Supabase SQL Editor
Open **SQL Editor** in your Supabase Dashboard, paste the contents of `20261224000001_initial_schema.sql`, and run it.

## Regenerating TypeScript Types
After applying the migration:
```bash
npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
```

## Security Notes
- Row Level Security (RLS) is enabled on every table.
- Prescription uploads are stored in the private `prescriptions` bucket under `<user_id>/<filename>` with a 10 MB size limit and MIME type allow-list (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
- Caregiver linking is allowed only through the rate-limited `SECURITY DEFINER` function `public.link_caregiver_by_invite_code(text)`.
- Users cannot modify their own `role`.
