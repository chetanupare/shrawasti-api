-- Provider app reports its current Android alert channel id (per-sound channel,
-- e.g. shrawasti_urgent_jobs_v3_urgent_alert). Additive and nullable: devices that
-- never report one keep the legacy shrawasti_urgent_jobs_v2 channel.
ALTER TABLE public.device_tokens
  ADD COLUMN IF NOT EXISTS alert_channel_id TEXT NULL;
