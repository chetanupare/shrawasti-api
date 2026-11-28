# Shrawasti PWA — Notification System Remediation Report

**Date:** 2026-11-28  
**Scope:** End-to-end remediation of `shrawasti-api`, `shrawasti-pwa`, and Supabase notification schema/RLS based on [NOTIFICATION_AUDIT.md](./NOTIFICATION_AUDIT.md).

---

## 1. Executive Summary

All critical security, user-isolation, subscription-lifecycle, delivery-reliability, and foreground-duplication findings from the notification audit have been implemented, built, deployed, and verified on the API/PWA layer.

- **API (`shrawasti-api`):** Commit `399d1a7` deployed to `https://www.shrawasticare.com`.
- **PWA (`shrawasti-pwa`):** Commit `7b21e24` deployed to `https://app.shrawasticare.com`.
- **Database Migration:** `20261128000001_notification_remediation.sql` applied to Supabase PostgreSQL.

---

## 2. Issues Fixed (Mapped to NOTIF IDs)

| Finding ID | Status | Summary of Fix |
|---|---|---|
| **NOTIF-001** | **Fixed & Verified** | Secured `POST` and `DELETE` on `/api/notifications/tokens` with `requireAuthenticatedUser(request)`, enforced `user.id` ownership (returns `403` on mismatched `userId`, `401` when unauthenticated), and deactivated cross-account token reuse. |
| **NOTIF-002** | **Fixed (Code & FK)** | Fixed `POST /api/provider/push/subscribe` which previously inserted `provider.id` into `push_subscriptions.user_id` (`REFERENCES public.users(id)`), causing foreign-key failures when `provider.id !== user.id`. Now calls `ensureUserExists(user)` and stores under `user.id`. Real-device registration still requires physical device sign-in. |
| **NOTIF-003** | **Fixed & Verified** | Added `await unsubscribeFromPush()` inside `AuthContext.tsx` `signOut()` before clearing the auth token. Added cross-account `endpoint` cleanup in `/api/notifications/subscribe` and `/api/provider/push/subscribe` (`DELETE ... WHERE endpoint = $1 AND user_id != $2`) so shared devices never leak notifications across accounts. |
| **NOTIF-004** | **Fixed** | Enforced `notification_preferences` inside `sendToUser()` (`shouldSendPushForUser()`), separating mandatory transactional events (`BOOKING_CONFIRMED`, `TECHNICIAN_ASSIGNED`, `TECHNICIAN_ARRIVED`, `SERVICE_STARTED`, `SERVICE_COMPLETED`, `BOOKING_CANCELLED`, `NEW_JOB_ASSIGNED`, `NEW_JOB_AVAILABLE`, `PAYMENT_RECEIVED`, `SYSTEM_ALERT`) from user-configurable categories (`announcement`, `general`, etc.). |
| **NOTIF-005** | **Fixed** | Awaited `notifyBookingEvent()` inside `src/app/api/webhooks/razorpay/route.ts` within `try/catch` (isolating notification errors from payment verification) with an `idempotencyKey` (`BOOKING_CONFIRMED:<bookingId>:<userId>`). |
| **NOTIF-006** | **Fixed** | Consolidated foreground audio playback in `GlobalNotificationListener.tsx`. Removed duplicate `playTechnicianChime` calls from `ProviderDashboardPage.tsx`'s `SHRAWASTI_PUSH` handler and removed the misplaced `playCustomerChime('technician_assigned')` in `useNotifications.ts`. |
| **NOTIF-007** | **Fixed** | Removed the unauthenticated Supabase Realtime client in `useNotifications.ts` (which could not pass `auth.uid()` RLS with custom JWTs) and replaced it with `SHRAWASTI_PUSH` Service Worker message sync to refresh in-app notifications. |
| **NOTIF-008** | **Fixed** | Updated `POST /api/provider/jobs/accept` and `POST /api/provider/jobs/[id]/accept` to use `notifyProviderIds(provider.id, 'NEW_JOB_ASSIGNED', bookingId)` so both `provider.id` and matching `users.id` receive the notification. |
| **NOTIF-011** | **Fixed** | Created `notification_deliveries` durable outbox table with idempotency keys, delivery status tracking (`pending`, `sent`, `failed`, `permanent_failure`), immediate transient retry, and `POST /api/notifications/retry` (protected by `CRON_SECRET` or `requireAdminUser`) for exponential-backoff replay. |
| **NOTIF-012** | **Fixed** | Added `PAYMENT_RECEIVED` notifications on `qr_code.credited` in `webhooks/razorpay/route.ts` and added a `SYSTEM_ALERT` fallback to admin users in `autoAssign.ts` when `providers.length === 0`. |

---

## 3. Files Changed

### `shrawasti-api`
- `supabase/migrations/20261128000001_notification_remediation.sql` (new)
- `src/app/api/notifications/tokens/route.ts`
- `src/app/api/notifications/subscribe/route.ts`
- `src/app/api/provider/push/subscribe/route.ts`
- `src/app/api/notifications/retry/route.ts` (new)
- `src/lib/notifications.ts`
- `src/lib/autoAssign.ts`
- `src/app/api/webhooks/razorpay/route.ts`
- `src/app/api/provider/jobs/accept/route.ts`
- `src/app/api/provider/jobs/[id]/accept/route.ts`

### `shrawasti-pwa`
- `src/context/AuthContext.tsx`
- `src/hooks/useNotifications.ts`
- `src/pages/ProviderDashboardPage.tsx`
- `src/pages/LatestBookingPage.tsx`
- `src/App.tsx`

---

## 4. Database Migrations Created & Applied

- **`20261128000001_notification_remediation.sql`** (applied cleanly to Supabase):
  - Dropped overly permissive `USING (true)` / `WITH CHECK (true)` RLS policies on `notifications`, `push_subscriptions`, and `notification_preferences`.
  - Created `public.notification_deliveries` with `idempotency_key` unique constraint, retry index `(status, next_retry_at)`, and RLS enabled.

---

## 5. Security & Delivery Reliability Improvements

- **Security:**
  - `/api/notifications/tokens` enforces JWT auth and `user.id` ownership.
  - Cross-account `push_subscriptions` and `device_tokens` sharing on a single device is prevented by disassociating prior `user_id` rows for the same `endpoint` / `token` on login/subscribe and on logout.
  - Removed public `SELECT` RLS policies on `push_subscriptions` and `notification_preferences`.
- **Reliability & Deep Links:**
  - `pwaOrigin` default updated from `shrawasti-pwa.vercel.app` to `https://app.shrawasticare.com`.
  - `LatestBookingPage.tsx` preserves `?auto_sound=1` when redirecting to `/bookings/:id`.
  - `PrivateRoute` in `App.tsx` preserves the intended deep-link path + query in `?redirect=...` when redirecting expired sessions to `/login`.

---

## 6. Tests Executed & Build Results

### Automated Builds
- `shrawasti-api`: `npx tsc --noEmit && npm run build` (Next.js 16.3.6 Turbopack) — **PASSED (exit code 0)**.
- `shrawasti-pwa`: `npx tsc --noEmit && npm run build` (Vite 5.4.21 + `vite-plugin-pwa` `generateSW`, 108 precached entries) — **PASSED (exit code 0)**.

### Live Production Verification (`https://www.shrawasticare.com`)
- `POST /api/notifications/tokens` (unauthenticated): **401** ✅
- `DELETE /api/notifications/tokens` (unauthenticated): **401** ✅
- `POST /api/notifications/retry` (unauthenticated): **401** ✅
- `POST /api/notifications/tokens` (authenticated, mismatched `userId`): **403** ✅
- `POST /api/notifications/tokens` (authenticated, test account): **200** ✅
- `DELETE /api/notifications/tokens` (authenticated, test account): **200** ✅
- `POST /api/notifications/subscribe` (authenticated, test account): **200** ✅
- `DELETE /api/notifications/unsubscribe` (authenticated, test account): **200** ✅

*(Test records created during verification were cleaned up immediately after.)*

---

## 7. Remaining Blockers, Platform Limitations & Real-Device Testing Required

- **Browser/OS Platform Limitations (unchanged):**
  - Closed-PWA Service Workers cannot invoke Web Audio or HTML5 `<audio>`; custom `.wav` sounds only play reliably when a PWA window is open/focused or reopened via `?auto_sound=1`. When closed, the OS plays the browser/OS default notification sound and respects device Silent Mode / DND.
  - `pushsubscriptionchange` cannot make authenticated API calls when the PWA is completely closed; recovery sync runs automatically on next app open.
  - `periodicsync` service reminders are Chrome-only and unsupported on iOS/Firefox.
- **Real-Device Testing Still Required:**
  - Sign in as a technician and customer on physical **Android (Chrome installed PWA)** and **iOS 16.4+ (Safari Add to Home Screen PWA)** devices, verify `push_subscriptions` row creation, lock the screen/close the PWA, and verify OS notification delivery + deep-link tap (`?auto_sound=1`).
- **Recommended Deployment Order:**
  1. Database migration `20261128000001_notification_remediation.sql` (already applied).
  2. `shrawasti-api` production deploy (already deployed at `399d1a7`).
  3. `shrawasti-pwa` production deploy (`7b21e24`).
  4. Optional: Configure a Vercel Cron (or external scheduler) to `POST /api/notifications/retry` with `Authorization: Bearer $CRON_SECRET` every 5 minutes to replay transient outbox failures.
