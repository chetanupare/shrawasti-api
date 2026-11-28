# Shrawasti — Production Notification Verification

**Verification Date:** 2026-11-28  
**Production Targets:**
- API: `https://www.shrawasticare.com` (deployed commit `51ca74b`, deployment `dpl_6VAUWvqqcJhTNK9paeig3ZqHkLe3`)
- PWA: `https://app.shrawasticare.com` (deployed commit `7b21e24`)

---

## 1. Overall Production Readiness Verdict

**Verdict:** **PARTIALLY VERIFIED**

- **API, Database, Security, Outbox Persistence, Retry Logic, Preferences, and PWA/Service Worker Assets:** **VERIFIED** in production using the dedicated test customer account (`9552205033`), admin-authenticated retry verification, synthetic delivery records, and read-only DB/HTTP inspection.
- **Automated Retry Scheduling (`GET/POST /api/notifications/retry`):** **PARTIALLY VERIFIED** — Daily Vercel Cron (`0 0 * * *`) is deployed (`51ca74b`) and registered on `dpl_6VAUWvqqcJhTNK9paeig3ZqHkLe3` (`npx vercel crons ls` and `/v13/deployments` confirm `/api/notifications/retry -> 0 0 * * *` and `CRON_SECRET` in `env`). However, scheduled `00:00 UTC` runtime execution has not yet been observed, and 5-minute (`*/5 * * * *`) execution is blocked by the **Vercel Hobby plan**.
- **Real-Device Background, Lock-Screen & Closed-PWA Delivery:** **NOT TESTED** — `push_subscriptions` has `0` real device rows in production, and no physical Android or iOS device test was executed in this session.
- **Browser Account-Switch & Logout Cleanup:** **PARTIALLY VERIFIED** — Backend cross-account `endpoint` disassociation and `AuthContext` `signOut()` unsubscribe are deployed in code, not executed in a live browser multi-account session.

---

## 2. Tests Actually Performed (Evidence Log)

| # | Check / Test | Scope | Result | Verdict |
|---|---|---|---|---|
| 1 | `vercel.json` cron deployment & Vercel registration | Config + Vercel CLI/API | `*/5 * * * *` rejected by Vercel Hobby. `0 0 * * *` deployed (`51ca74b` / `dpl_6VAUWvqqcJhTNK9paeig3ZqHkLe3`); `vercel crons ls` & `/v13/deployments` confirm `/api/notifications/retry` (`0 0 * * *`) is registered with `CRON_SECRET` in `env`. Scheduled `00:00 UTC` execution not yet observed. | **PARTIALLY VERIFIED** |
| 2 | Production DB baseline counts | DB | `push_subscriptions: 0`, `device_tokens: 0`, `notification_preferences: 0`, `notification_deliveries: 0`, `notifications: 48`. | **VERIFIED** |
| 3 | PWA static & SW assets (`https://app.shrawasticare.com`) | Browser/CDN | `/`, `/sw.js`, `/push-sw.js`, `/manifest.webmanifest`, and all 4 `.wav` files returned `HTTP 200`; `/sw.js` includes `importScripts("/push-sw.js")` and precaches `sounds/urgent-alert.wav`; `/push-sw.js` includes `pushsubscriptionchange`. | **VERIFIED** |
| 4 | Customer subscription registration & DB persistence | API + DB | `POST /api/notifications/subscribe` with test customer JWT returned `200`; `push_subscriptions` row confirmed with matching `user_id`; `DELETE /api/notifications/unsubscribe` cleaned it up (`200`). | **VERIFIED** |
| 5 | Notification outbox & inline retry (`POST /api/notifications/test`) | API + DB | Triggered test notification to synthetic invalid endpoint (`delaySeconds: 1`). Returned `200`; `notification_deliveries` recorded `status: "failed"`, `attempts: 2`, `max_attempts: 3`, `next_retry_at` (+60s), and `last_error`. | **VERIFIED** |
| 6 | Notification preference enforcement (`push_enabled: false`) | API + DB | `PATCH /api/notifications/preferences` returned `200`; subsequent `POST /api/notifications/test` returned `200` with `suppressedByPreferences: true` (`attempted: 0`). | **VERIFIED** |
| 7 | Retry endpoint authentication (`GET` & `POST /api/notifications/retry`) | Security | Unauthenticated `GET` and `POST` returned `401`; customer JWT `GET` and `POST` returned `403`. | **VERIFIED** |
| 8 | Concurrent retry execution, `next_retry_at` & `max_attempts` | API + DB | Two concurrent `GET /api/notifications/retry` calls against 3 synthetic rows (`ELIGIBLE`, `FUTURE`, `PERM`) processed **total = 1** (`{"processed":1}` and `{"processed":0}`). `ELIGIBLE` incremented `attempts` `2 → 3` and transitioned to `permanent_failure`; `FUTURE` and `PERM` remained untouched. | **VERIFIED** |
| 9 | Device token security (`POST/DELETE /api/notifications/tokens`) | Security | Unauthenticated `POST`/`DELETE` returned `401`; mismatched `userId` returned `403`; authenticated test account `POST`/`DELETE` returned `200`. | **VERIFIED** |
| 10 | Real booking lifecycle events (assign/accept/arrive/start/complete/cancel/payment) | End-to-End | Not triggered against real bookings or real technicians/customers per testing rules; verified by code inspection only. | **NOT TESTED** |
| 11 | Physical device background / lock-screen / closed-PWA delivery | Physical Device | No real device has registered a live FCM/APNs subscription in `push_subscriptions` yet. | **NOT TESTED** |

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
- Unauthenticated `POST` & `DELETE /api/notifications/tokens`: **VERIFIED (`401`)**.
- Cross-account `userId` injection on `POST /api/notifications/tokens`: **VERIFIED (`403`)**.
- Unauthenticated `GET` & `POST /api/notifications/retry`: **VERIFIED (`401`)**.
- Customer JWT on `GET` & `POST /api/notifications/retry`: **VERIFIED (`403`)**.
- `CRON_SECRET`: Configured in Vercel (`Production`, `Preview`, `Development`) without hardcoding or exposing it.

### 3.4 Retry System & Cron Validation
- **Daily Cron Configured:** **VERIFIED** — `vercel.json` (`51ca74b`) defines `{"path": "/api/notifications/retry", "schedule": "0 0 * * *"}`.
- **Daily Cron Registered/Active on Vercel:** **VERIFIED** — `npx vercel crons ls` confirms `/api/notifications/retry` (`0 0 * * *`) is registered for `chetanupares-projects/shrawasti-api`, and `npx vercel api /v13/deployments/dpl_6VAUWvqqcJhTNK9paeig3ZqHkLe3` confirms `readyState: "READY"`, `readySubstate: "PROMOTED"`, `plan: "hobby"`, `crons` active on the deployment, and `CRON_SECRET` in `env`.
- **Daily Cron Scheduled Execution Confirmed:** **NOT TESTED** — No `00:00 UTC` scheduled run has occurred yet since deployment, and no cron execution history was observed.
- **Five-Minute Cron (`*/5 * * * *`):** **FAILED (Plan Limitation)** — Rejected by Vercel CLI because the project is on the **Vercel Hobby plan** (*"Hobby accounts are limited to daily cron jobs"*).
- **Endpoint Methods:** Exports both `GET` (for Vercel Cron) and `POST` (for manual/external/admin triggers) in `src/app/api/notifications/retry/route.ts`.
- **Pending/Failed Persistence & Inline Retry:** **VERIFIED** — `notification_deliveries` stores `status`, `attempts`, `max_attempts`, `next_retry_at`, and `last_error`; failed send retried once inline (`attempts: 2`) and scheduled `next_retry_at` +60s.
- **Concurrency, Eligibility, Max Attempts & Permanent Failure:** **VERIFIED** — Atomic row claiming in `retryPendingDeliveries()` prevented double-processing across two concurrent `GET /api/notifications/retry` requests (`processed: 1` and `processed: 0`). Future `next_retry_at` and `permanent_failure` rows were skipped; `ELIGIBLE` at `attempts: 2` incremented to `3` and transitioned to `permanent_failure`.

### 3.5 Physical Device Validation
- **Android Chrome PWA (open / backgrounded / closed / locked):** **NOT TESTED**
- **iOS 16.4+ Safari Home-Screen PWA (open / backgrounded / closed / locked):** **NOT TESTED**
- **Foreground audio & `?auto_sound=1` deep-link playback on tap:** **NOT TESTED**

---

## 4. Verified Limitations & Blocked Tests

- **Vercel Hobby Plan Limitation (5-Minute Retry Unavailable):**
  - `vercel.json` runs **daily** (`0 0 * * *`) on Vercel Hobby; `*/5 * * * *` is unavailable without upgrading to **Vercel Pro** or using an external 5-minute scheduler (e.g. GitHub Actions / cron-job.org) with `CRON_SECRET`.
- **Blocked Tests:**
  - Live booking lifecycle notifications (`BOOKING_CONFIRMED`, `NEW_JOB_ASSIGNED`, `TECHNICIAN_ARRIVED`, `SERVICE_COMPLETED`, `PAYMENT_RECEIVED`, `BOOKING_CANCELLED`) — blocked by rule against triggering real bookings or notifying real technicians/customers.
  - Physical-device closed-PWA & lock-screen delivery — blocked by absence of physical Android/iOS devices in this environment (`push_subscriptions` count = `0`).

---

## 5. Remaining Risks

1. **Retry scheduling frequency:** A daily cron (`0 0 * * *`) is deployed and registered (`dpl_6VAUWvqqcJhTNK9paeig3ZqHkLe3` / `vercel crons ls`), but actual scheduled runtime execution at `00:00 UTC` is pending confirmation. Until scheduled execution is observed, automatic retry execution should not be considered fully verified. Even when active, daily execution can leave failed notifications waiting for many hours (up to 24 hours). Five-minute retries (`*/5 * * * *`) require Vercel Pro or an external scheduler.
2. **Zero Live Device Subscriptions:** Until real users/testers open `https://app.shrawasticare.com` and grant notification permission, `push_subscriptions` remains empty and background Web Push cannot deliver.
3. **Closed-App Audio Expectations:** Browsers do not allow Service Workers to play custom `.wav` files when the PWA is completely closed; OS default notification sound applies.

---

## 6. Exact Actions Required Before Final Production Sign-Off

1. **Confirm First Daily Cron Run & Decide on 5-Minute Frequency:** Verify the first `00:00 UTC` `/api/notifications/retry` execution in **Vercel Dashboard → Project → Settings → Cron Jobs** / execution logs. If 5-minute (`*/5 * * * *`) retry frequency is required for time-sensitive bookings, upgrade to **Vercel Pro** (and update `vercel.json`) or add an external 5-minute scheduler calling `GET https://www.shrawasticare.com/api/notifications/retry` with `Authorization: Bearer <CRON_SECRET>`.
2. **Physical Device Sign-Off (Android + iOS):**
   - Open `https://app.shrawasticare.com` on a physical Android phone (installed PWA) and iOS 16.4+ phone (Add to Home Screen).
   - Sign in as customer and as technician, grant notifications, and confirm `push_subscriptions` stores real FCM/APNs rows.
   - Lock the phone / close the PWA, trigger a test push (`POST /api/notifications/test`), verify OS notification arrival, tap it, and verify deep-link navigation + `?auto_sound=1` chime.
3. **Browser Account-Switch & Logout Verification:** Log out on the phone, verify the `push_subscriptions` row is deleted, log in with a second account, and confirm notifications only route to the active account.
