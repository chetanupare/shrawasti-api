-- Phase 2: Native FCM token type and delivery channel support
-- Preserves all existing device_tokens and notification_deliveries records.

-- 1. Add token_type to public.device_tokens (defaults legacy tokens to 'expo')
ALTER TABLE public.device_tokens
  ADD COLUMN IF NOT EXISTS token_type TEXT NOT NULL DEFAULT 'expo';

ALTER TABLE public.device_tokens
  DROP CONSTRAINT IF EXISTS device_tokens_token_type_check;

ALTER TABLE public.device_tokens
  ADD CONSTRAINT device_tokens_token_type_check
  CHECK (token_type IN ('expo', 'fcm', 'apns'));

CREATE INDEX IF NOT EXISTS idx_device_tokens_user_active_type
  ON public.device_tokens(user_id, is_active, token_type)
  WHERE is_active = true;

-- 2. Extend notification_deliveries.channel check constraint to include 'fcm'
ALTER TABLE public.notification_deliveries
  DROP CONSTRAINT IF EXISTS notification_deliveries_channel_check;

ALTER TABLE public.notification_deliveries
  ADD CONSTRAINT notification_deliveries_channel_check
  CHECK (channel IN ('web_push', 'expo_push', 'fcm'));
