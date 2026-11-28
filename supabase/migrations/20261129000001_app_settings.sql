-- Configurable admin dispatch settings (e.g. auto_accept_enabled)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (key, value)
VALUES ('auto_accept_enabled', 'true'::jsonb)
ON CONFLICT (key) DO NOTHING;
