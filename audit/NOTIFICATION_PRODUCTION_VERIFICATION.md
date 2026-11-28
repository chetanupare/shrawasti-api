# Shrawasti — Production Notification Verification

**Verification Date:** 2026-11-28  
**Production Targets:**
- API: `https://www.shrawasticare.com`
- PWA: `https://app.shrawasticare.com`

---

## 1. Overall Production Readiness Verdict

**Verdict:** **PARTIALLY VERIFIED**

- **API, Database, Security, Outbox Persistence, Preferences, and PWA/Service Worker Assets:** **VERIFIED** in production using the dedicated test customer account (`9552205033`), synthetic endpoints, and read-only DB/HTTP inspection.
- **Retry Automation (Cron/Scheduler):** **PARTIALLY VERIFIED** — `POST /api/notifications/retry` and `notification_deliveries` outbox/retry scheduling work, **but no Vercel Cron or external scheduler is configured** in `vercel.json`, so failed deliveries are not automatically replayed after the initial 2 inline attempts.
- **Real-Device Background, Lock-Screen & Closed-PWA Delivery:** **NOT TESTED** — `push_subscriptions` currently has `0` real device rows in production, and no physical Android or iOS device test was executed in this session.

---

## 2. Tests Actually Performed (Evidence Log)

| # | Check / Test | Scope | Result | Verdict |
|---|---|---|---|---|
| 1 | `vercel.json` cron inspection | Config | No `crons` array configured; only `framework`, `regions`, `buildCommand`, `installCommand` present. | **PARTIALLY VERIFIED** |
| 2 | Production DB baseline counts | DB | `push_subscriptions: 0`, `device_tokens: 0`, `notification_preferences: 0`, `notification_deliveries: 0`, `notifications: 48`. | **VERIFIED** |
| 3 | PWA static & SW assets (`https://app.shrawasticare.com`) | Browser/CDN | `/`, `/sw.js`, `/push-sw.js`, `/manifest.webmanifest`, and all 4 `.wav` files returned `HTTP 200`; `/sw.js` includes `importScripts("/push-sw.js")` and precaches `sounds/urgent-alert.wav`; `/push-sw.js` includes `pushsubscriptionchange`. | **VERIFIED** |
| 4 | Customer subscription registration & DB persistence | API + DB | `POST /api/notifications/subscribe` with test customer JWT returned `200`; `push_subscriptions` row confirmed with matching `user_id`; `DELETE /api/notifications/unsubscribe` cleaned it up (`200`). | **VERIFIED** |
| 5 | Notification outbox & inline retry (`POST /api/notifications/test`) | API + DB | Triggered test notification to synthetic invalid endpoint (`delaySeconds: 1`). Returned `200`; `notification_deliveries` recorded `status: "failed"`, `attempts: 2`, `max_attempts: 3`, `next_retry_at` (+60s), and `last_error`. | **VERIFIED** |
| 6 | Notification preference enforcement (`push_enabled: false`) | API + DB | `PATCH /api/notifications/preferences` returned `200`; subsequent `POST /api/notifications/test` returned `200` with `suppressedByPreferences: true` (`attempted: 0`). | **VERIFIED** |
| 7 | Retry endpoint authentication (`POST /api/notifications/retry`) | Security | Unauthenticated request returned `401`; customer JWT returned `403`. | **VERIFIED** |
| 8 | Device token security (`POST/DELETE /api/notifications/tokens`) | Security | Unauthenticated `POST`/`DELETE` returned `401`; mismatched `userId` returned `403`; authenticated test account `POST`/`DELETE` returned `200`. | **VERIFIED** |
| 9 | Real booking lifecycle events (assign/accept/arrive/start/complete/cancel/payment) | End-to-End | Not triggered against real bookings or real technicians/customers per testing rules; verified by code inspection only. | **NOT TESTED** |
| 10 | Physical device background / lock-screen / closed-PWA delivery | Physical Device | No real device has registered a live FCM/APNs subscription in `push_subscriptions` yet. | **NOT TESTED** |

*(All synthetic test rows created in `push_subscriptions`, `notification_deliveries`, `notification_preferences`, `device_tokens`, and `notifications` were cleaned up after verification.)*

---

## 3. Results by Verification Area

### 3.1 Customer vs Technician Results
- **Customer Subscription & Preferences:** **VERIFIED** via API + DB (`POST /subscribe`, `PATCH /preferences`, `POST /test`, `DELETE /unsubscribe`).
- **Technician Subscription (`POST /api/provider/push/subscribe`):** **PARTIALLY VERIFIED** — code & FK fix (`user.id` + `ensureUserExists`) deployed in `399d1a7`, not live-tested with a real technician login to avoid touching the active technician account (`7304243144`).
- **Account Switching & Logout Cleanup:** **PARTIALLY VERIFIED** — backend cross-account `endpoint` disassociation is deployed in `subscribe` routes and `unsubscribeFromPush()` is in `AuthContext.tsx` `signOut()`, but multi-account browser switching was not executed in a live browser session.

### 3.2 Results by Notification Event
- `Test Notification` (`POST /api/notifications/test`): **VERIFIED** (API + DB outbox + preference suppression).
- `BOOKING_CONFIRMED`, `NEW_JOB_AVAILABLE`, `NEW_JOB_ASSIGNED`, `TECHNICIAN_ASSIGNED`, `TECHNICIAN_ARRIVED`, `SERVICE_STARTED`, `SERVICE_COMPLETED`, `BOOKING_CANCELLED`, `PAYMENT_RECEIVED`, `SYSTEM_ALERT`: **NOT TESTED** live in production (to avoid creating real bookings or notifying real users); code paths and awaits verified in `shrawasti-api`.

### 3.3 Security Validation
- Unauthenticated `POST /api/notifications/tokens`: **VERIFIED (`401`)**.
- Unauthenticated `DELETE /api/notifications/tokens`: **VERIFIED (`401`)**.
- Cross-account `userId` injection on `POST /api/notifications/tokens`: **VERIFIED (`403`)**.
- Unauthenticated `POST /api/notifications/retry`: **VERIFIED (`401`)**.
- Customer JWT on `POST /api/notifications/retry`: **VERIFIED (`403`)**.

### 3.4 Retry System & Cron Validation
- **Cron Configuration (`vercel.json`):** Configured `crons` targeting `/api/notifications/retry`.
  - **Plan Limitation Discovered During Deployment:** `*/5 * * * *` (every 5 minutes) was **rejected by Vercel CLI** on deployment because the account is on the **Vercel Hobby plan** (*"Error: Hobby accounts are limited to daily cron jobs. This cron expression (*/5 * * * *) would run more than once per day."*).
  - **Active Deployed Schedule:** `vercel.json` was deployed (`51ca74b`) with `"schedule": "0 0 * * *"` (daily at `00:00 UTC`), which is the maximum frequency supported on Vercel Hobby.
  - **Vercel Cron HTTP Method Support:** Updated `src/app/api/notifications/retry/route.ts` to export both `GET` (used by Vercel Cron) and `POST` (for external/admin triggers), sharing the same `CRON_SECRET` / `requireAdminUser` auth handler.
  - **Concurrency Protection:** Added atomic row claiming in `retryPendingDeliveries()` (`src/lib/notifications.ts`) so concurrent cron executions cannot process the same `notification_deliveries` row.
- **`CRON_SECRET` & Endpoint Auth:** **VERIFIED** — `CRON_SECRET` (64-char random hex) was set in Vercel (`Production`, `Preview`, `Development`) without hardcoding or exposing it. Unauthenticated `GET` and `POST` returned `401`; customer JWT `GET` and `POST` returned `403`.
- **Pending/failed persistence:** **VERIFIED** — `notification_deliveries` stores `status`, `attempts`, `max_attempts`, `next_retry_at`, and `last_error`.
- **Inline retry:** **VERIFIED** — failed send automatically retried once inline (`attempts: 2`), then scheduled `next_retry_at` 60s later.
- **Retry Eligibility, Max Attempts, Permanent Failure & Concurrency:** **VERIFIED** — With 3 synthetic rows (`ELIGIBLE` past `next_retry_at` at `attempts: 2`, `FUTURE` `next_retry_at`, and `PERM` `permanent_failure`), two concurrent `GET /api/notifications/retry` calls processed **total = 1** (`{"processed":1}` and `{"processed":0}`): `ELIGIBLE` incremented to `attempts: 3` and transitioned to `permanent_failure` (`next_retry_at: null`), while `FUTURE` and `PERM` remained untouched.
- **Scheduler Activation Status:** **PARTIALLY VERIFIED** — `0 0 * * *` daily cron is deployed in `vercel.json`; **5-minute (`*/5 * * * *`) execution is NOT active** on Vercel Hobby and requires either upgrading Vercel to **Pro** (and setting `schedule` to `*/5 * * * *`) or configuring an external 5-minute scheduler (e.g. GitHub Actions / cron-job.org) calling `GET https://www.shrawasticare.com/api/notifications/retry` with `Authorization: Bearer <CRON_SECRET>`.

### 3.5 Physical Device Validation
- **Android Chrome PWA (open / backgrounded / closed / locked):** **NOT TESTED**
- **iOS 16.4+ Safari Home-Screen PWA (open / backgrounded / closed / locked):** **NOT TESTED**
- **Foreground audio & `?auto_sound=1` deep-link playback on tap:** **NOT TESTED**

---

## 4. Verified Failures & Blocked Tests

- **Partially Verified / Blocked by Plan:**
  - **5-minute retry cron (`*/5 * * * *`):** Vercel Hobby plan limits crons to once per day (`0 0 * * *` is deployed instead). Verify the daily cron job appears in **Vercel Dashboard → Project Settings → Cron Jobs**, and upgrade to Vercel Pro (or add an external 5-minute scheduler with `CRON_SECRET`) if 5-minute retry frequency is required.
- **Blocked Tests:**
  - Live booking lifecycle notifications (`BOOKING_CONFIRMED`, `NEW_JOB_ASSIGNED`, `TECHNICIAN_ARRIVED`, `SERVICE_COMPLETED`, `PAYMENT_RECEIVED`, `BOOKING_CANCELLED`) — blocked by rule against triggering real bookings or notifying real technicians/customers.
  - Physical-device closed-PWA & lock-screen delivery — blocked by absence of physical Android/iOS devices in this environment (`push_subscriptions` count = `0`).

---

## 5. Remaining Risks

1. **No automated outbox retry:** Without a cron job calling `POST /api/notifications/retry`, deliveries that fail both inline attempts remain in `status = 'failed'` indefinitely.
2. **Zero live device subscriptions:** Until real users/testers open `https://app.shrawasticare.com` and grant notification permission, `push_subscriptions` remains empty and background Web Push cannot deliver.
3. **Closed-app audio expectations:** Browsers do not allow Service Workers to play custom `.wav` files when the PWA is completely closed; OS default notification sound applies.

---

## 6. Exact Actions Required Before Final Production Sign-Off

1. **Verify / Upgrade Retry Cron Frequency:** Confirm the deployed daily cron (`0 0 * * *`) in **Vercel Dashboard → Cron Jobs**. For 5-minute (`*/5 * * * *`) execution, upgrade to **Vercel Pro** (and update `vercel.json`) or configure an external 5-minute scheduler calling `GET /api/notifications/retry` with `Authorization: Bearer <CRON_SECRET>`.
2. **Physical Device Sign-Off (Android + iOS):**
   - Open `https://app.shrawasticare.com` on a physical Android phone (installed PWA) and iOS 16.4+ phone (Add to Home Screen).
   - Sign in as customer and as technician, grant notifications, and confirm `push_subscriptions` has real FCM/APNs rows.
   - Lock the phone / close the PWA, trigger a test push (`POST /api/notifications/test`), verify OS notification arrival, tap it, and verify deep-link navigation + `?auto_sound=1` chime.
3. **Verify Account Switch & Logout in Browser:** Log out on the phone, verify `push_subscriptions` row is deleted, log in with a second account, and confirm notifications only route to the active account.
