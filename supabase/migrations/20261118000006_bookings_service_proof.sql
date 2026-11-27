ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS service_proof JSONB;

NOTIFY pgrst, 'reload schema';
