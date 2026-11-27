ALTER TABLE public.providers
  ADD COLUMN IF NOT EXISTS work_days TEXT[] DEFAULT ARRAY['mon','tue','wed','thu','fri','sat'],
  ADD COLUMN IF NOT EXISTS work_start TEXT DEFAULT '09:00',
  ADD COLUMN IF NOT EXISTS work_end TEXT DEFAULT '18:00',
  ADD COLUMN IF NOT EXISTS bank_account_name TEXT,
  ADD COLUMN IF NOT EXISTS bank_account_number TEXT,
  ADD COLUMN IF NOT EXISTS bank_ifsc TEXT,
  ADD COLUMN IF NOT EXISTS service_ids UUID[] DEFAULT '{}';

NOTIFY pgrst, 'reload schema';
