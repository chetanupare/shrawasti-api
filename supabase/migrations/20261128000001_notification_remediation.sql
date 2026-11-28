-- Notification System Remediation Migration
-- 1. Tighten overly permissive RLS policies (backend uses service_role which bypasses RLS)
DROP POLICY IF EXISTS "Backend can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Backend can read all push subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Backend can read all notification preferences" ON public.notification_preferences;

-- 2. Durable notification delivery outbox for retries, status tracking, and idempotency
CREATE TABLE IF NOT EXISTS public.notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID REFERENCES public.notifications(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    idempotency_key TEXT UNIQUE,
    channel TEXT NOT NULL CHECK (channel IN ('web_push', 'expo_push')),
    event TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'permanent_failure')),
    attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 3,
    next_retry_at TIMESTAMPTZ DEFAULT now(),
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_retry
    ON public.notification_deliveries(status, next_retry_at)
    WHERE status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_user_id
    ON public.notification_deliveries(user_id, created_at DESC);

ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;
