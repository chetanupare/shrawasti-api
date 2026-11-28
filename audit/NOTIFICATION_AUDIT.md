# Shrawasti — Notification System Audit

**Audit Date:** 2026-11-28  
**Scope:** End-to-end notification system across `shrawasti-api` (Next.js 16 backend) and `shrawasti-pwa` (React + Vite + `vite-plugin-pwa` frontend)  
**Methodology:** Static code inspection, live read-only database table counts, safe unauthenticated HTTP endpoint checks, and production build/endpoint header verification. No application code, database records, or real user notifications were modified or triggered during this audit.

---

## 1. Executive Summary

Shrawasti operates a single PWA (`app.shrawasticare.com`) serving both **customers** and **technicians/providers**, backed by a Next.js API (`www.shrawasticare.com`) and Supabase (PostgreSQL + Realtime).

### Overall Health: **Partially Operational (Foreground Works, Background/Closed-State Unverified on Real Devices & Multiple Structural Gaps)**

- **What works:**
  - Web Push infrastructure (`web-push` with VAPID, `urgency: 'high'`, `TTL: 86400`), Service Worker (`sw.js` importing `/push-sw.js`), in-app notification persistence (`notifications` table, 48 rows), and foreground job polling (`ProviderDashboardPage.tsx` 7s/15s polling) are implemented.
  - Auth-protected notification endpoints (`/api/notifications`, `/api/notifications/subscribe`, `/api/notifications/preferences`, `/api/notifications/test`) enforce `401` on unauthenticated requests.
- **Why background/closed-PWA notifications failed in practice:**
  - **0 active subscriptions** exist in `push_subscriptions` and `device_tokens` at audit time, meaning **no device can currently receive background Web Push**. Any alerts observed while the app was open came from foreground React polling (`ProviderDashboardPage.tsx`) rather than Web Push.
  - Several critical lifecycle, security, and reliability gaps exist: **no push unsubscription on logout**, **unauthenticated `/api/notifications/tokens` endpoint**, **unawaited `notifyBookingEvent` in Razorpay webhook**, **ignored `notification_preferences` in backend delivery**, **dead/unauthenticated Supabase Realtime auth in `useNotifications.ts`**, **no retry/dead-letter queue**, and **overlapping foreground audio triggers**.

---

## 2. Current Notification Architecture

### 2.1 Components & Libraries

| Layer | Implementation | Location |
|---|---|---|
| **Web Push Library** | `web-push` (VAPID, RFC 8030 `urgency: 'high'`, `TTL: 86400`) | `shrawasti-api/src/lib/notifications.ts` |
| **Native Push SDK (unused in PWA)** | `expo-server-sdk` (`device_tokens` table, 0 rows) | `shrawasti-api/src/lib/notifications.ts` |
| **Backend Notification Service** | `createNotification`, `sendWebPushNotification`, `sendExpoPushNotification`, `sendToUser`, `notifyBookingEvent`, `notifyProviderIds`, `notifyActiveTechniciansNewBooking` | `shrawasti-api/src/lib/notifications.ts` |
| **Auto-Assign Trigger** | `scheduleAutoAssign` (`next/server` `after()` + 2s delay) → `autoAssignIfSingleTechnician` | `shrawasti-api/src/lib/autoAssign.ts` |
| **API Endpoints** | `/api/notifications/*`, `/api/provider/push/subscribe`, `/api/bookings*`, `/api/provider/jobs/*`, `/api/admin/bookings*`, `/api/payments/verify`, `/api/webhooks/razorpay` | `shrawasti-api/src/app/api/**` |
| **Database Tables** | `notifications` (48 rows), `push_subscriptions` (0 rows), `device_tokens` (0 rows), `notification_preferences` (0 rows) | Supabase PostgreSQL |
| **Service Worker** | Workbox `generateSW` (`dist/sw.js`) with `importScripts('/push-sw.js')` | `shrawasti-pwa/vite.config.ts`, `shrawasti-pwa/public/push-sw.js` |
| **Frontend Push & Audio** | `GlobalNotificationListener`, `FirstLaunchPermissions`, `push.ts`, `soundAlerts.ts`, `useNotifications`, `usePushNotifications`, `ProviderDashboardPage` | `shrawasti-pwa/src/**` |
| **Cron / Queue / Retry** | **None.** `vercel.json` defines no cron jobs; no background queue or retry mechanism exists. | `shrawasti-api/vercel.json` |

### 2.2 End-to-End Trace

```text
Booking/Status/Payment Event (API Route or autoAssign.ts)
  → notifyBookingEvent() / notifyProviderIds() / notifyActiveTechniciansNewBooking()
    → sendToUser()
      ├─ createNotification() → INSERT into public.notifications
      ├─ sendExpoPushNotification() → queries device_tokens (0 rows)
      └─ sendWebPushNotification() → queries push_subscriptions → webPush.sendNotification(TTL: 86400, urgency: 'high')
           → Browser Push Service (FCM / APNs)
             → Service Worker (/sw.js -> /push-sw.js 'push' listener)
               ├─ postMessage({ type: 'SHRAWASTI_PUSH' }) → open windows (GlobalNotificationListener / ProviderDashboardPage)
               └─ self.registration.showNotification(title, options) → OS Notification
                    → User taps notification → 'notificationclick' listener
                      → appends ?auto_sound=1 → clients.navigate(openUrl) or clients.openWindow(openUrl)
                        → Target React page reads ?auto_sound=1 → playAutoSound() / playCustomerChime()
```

---

## 3. Notification Registration and Permissions

- **Registration Flow:**
  - `main.tsx` calls `registerSW()` in production (`import.meta.env.PROD`), registering `/sw.js` with `scope: '/'`.
  - `FirstLaunchPermissions.tsx` prompts for location + notifications once on first visit (`shrawasti_permissions_asked` key).
  - `OtpPage.tsx` calls `ensureDevicePushSubscribed()` immediately inside `handleVerify()` after OTP verification succeeds (relying on the verify button tap gesture).
  - `GlobalNotificationListener.tsx` runs `ensureDevicePushSubscribed({ isTechnician, requestIfDefault: true })` whenever `userId` is set, and attaches a one-time `pointerdown`/`click` listener if the browser returns `needs_gesture` or `default`.
  - `ProviderDashboardPage.tsx` runs a dedicated priority check (`ensureDevicePushSubscribed({ isTechnician: true, requestIfDefault: true })`), shows an amber banner when `'default'` or unsubscribed, and a red banner when `'denied'`.
- **Permission & Edge-Case Gaps:**
  - **No logout cleanup:** `AuthContext.tsx` `signOut()` clears local state/storage only and **never calls `unsubscribeFromPush()`**. A logged-out user's push subscription remains bound to their `user_id` on that device.
  - **Shared device / account switching:** Because `push_subscriptions` upserts on `(user_id, endpoint)`, if User A logs out and User B logs in on the same browser, User A's `(userA, endpoint)` row is **never deleted**. Both `(userA, endpoint)` and `(userB, endpoint)` now exist for the same browser endpoint, causing **cross-account notifications** to arrive on the same device.
  - **Unused duplicate hook:** `src/hooks/usePushNotifications.ts` duplicates subscription logic using `services/notifications.ts` without `InvalidStateError` recovery or `/provider/push/subscribe` sync.

---

## 4. Token and Subscription Management

- **Endpoints:**
  - `POST /api/notifications/subscribe` saves `{ user_id, endpoint, p256dh, auth, device_name, platform }` to `push_subscriptions` (`onConflict: 'user_id, endpoint'`).
  - `POST /api/provider/push/subscribe` saves `{ user_id: provider.id, endpoint, p256dh, auth, device_name: 'provider-pwa' }` to `push_subscriptions`.
  - `DELETE /api/notifications/unsubscribe?endpoint=...` deletes matching `(endpoint, user_id)`.
  - `POST/DELETE /api/notifications/tokens` manages `device_tokens` for Expo **without authentication**.
- **Expiration & Cleanup:**
  - `sendWebPushNotification` deletes `push_subscriptions` rows on `404` or `410` (`removeExpiredSubscription(sub.endpoint)`).
  - `push-sw.js` listens to `pushsubscriptionchange`, re-subscribes, and posts `SHRAWASTI_RESUBSCRIBE` to open windows. However, if **no window is open** when `pushsubscriptionchange` fires, the new subscription is **never POSTed to the backend** because the Service Worker does not call `/api/notifications/subscribe` itself (it has no JWT).

---

## 5. Backend Notification Triggers

- **Synchronous vs. Fire-and-Forget:**
  - Most routes (`bookings`, `payments/verify`, `admin/bookings`, `admin/bookings/assign`, `provider/jobs/accept`, `provider/jobs/[id]/status`, `bookings/[id]/cancel`, `autoAssign.ts`) now `await` notification calls.
  - **Exception (Confirmed Bug):** `src/app/api/webhooks/razorpay/route.ts:127` calls `notifyBookingEvent(paymentRecord.user_id, 'BOOKING_CONFIRMED', paymentRecord.booking_id)` **without `await`**, and calls `scheduleAutoAssign(paymentRecord.booking_id)` (`after()`). On Vercel serverless, unawaited `notifyBookingEvent` can be terminated when the webhook returns `200`.
- **Preferences Bypass (Confirmed Bug):**
  - `getNotificationPreferences(userId)` exists in `notifications.ts` and `/api/notifications/preferences`, but `sendToUser()` and `sendWebPushNotification()` **never read `notification_preferences`**. Users cannot actually opt out of push, order, or payment notifications.
- **No Retry / Queue / Idempotency:**
  - Transient `webPush.sendNotification` failures (network timeouts, 5xx from FCM/APNs) are logged and dropped with zero retries.
  - No idempotency key prevents duplicate notifications if a webhook or status update retries.

---

## 6. Notification Event Matrix

| Event | Recipient | Trigger Location | Implemented | Delivery Mechanism | Findings |
|---|---|---|---|---|---|
| **New booking / Confirmed (Cash)** | Customer | `POST /api/bookings` (`route.ts:341`) | Yes | DB + Expo + Web Push | Awaited; works if subscribed. |
| **Booking Confirmed (Online Verify)** | Customer | `POST /api/payments/verify` (`route.ts:102`) | Yes | DB + Expo + Web Push | Awaited; works if subscribed. |
| **Booking Confirmed (Webhook)** | Customer | `POST /api/webhooks/razorpay` (`route.ts:127`) | Partial | DB + Expo + Web Push | **Not awaited**; may be dropped on serverless exit. |
| **New Job Available (Broadcast)** | All Active Online Technicians | `autoAssign.ts:121` (`providers.length > 1`) | Yes | DB + Expo + Web Push | Only triggers after 2s `after()` delay when `> 1` online provider. |
| **New Job Auto-Assigned** | Sole Online Technician + Customer | `autoAssign.ts:84-96` (`providers.length === 1`) | Yes | DB + Expo + Web Push | Awaited; sends to both `provider.id` and `user.id`. |
| **Admin Manual Assignment** | Customer + Technician | `POST /api/admin/bookings/assign` & `PATCH /api/admin/bookings` | Yes | DB + Expo + Web Push | Uses `notifyProviderIds` + awaited. |
| **Technician Accepts Job** | Customer + Technician | `POST /api/provider/jobs/accept` & `[id]/accept` | Yes | DB + Expo + Web Push | **Only notifies `provider.id`** (not `notifyProviderIds`), risking miss if subscribed under `users.id`. |
| **Technician Rejection** | Admin / Customer | — | **No** | None | Not implemented. |
| **Rescheduling** | Customer / Technician | — | **No** | None | Not implemented. |
| **Technician Approaching** | Customer | — | **No** | None | Not implemented (only `arrived`). |
| **Technician Arrived** | Customer | `PATCH /api/provider/jobs/[id]/status` (`:178`) | Yes | DB + Expo + Web Push | Awaited. |
| **Service Started** | Customer | `PATCH /api/provider/jobs/[id]/status` (`:179`) | Yes | DB + Expo + Web Push | Awaited. |
| **Service Completed** | Customer | `PATCH /api/provider/jobs/[id]/status` (`:181`) | Yes | DB + Expo + Web Push | Awaited. |
| **Booking Cancelled** | Customer + Assigned Technician | `POST /api/bookings/[id]/cancel` (`:109-112`) | Yes | DB + Expo + Web Push | Awaited; uses `notifyProviderIds`. |
| **Payment Received** | Customer / Technician | `notifications.ts` template exists (`PAYMENT_RECEIVED`) | **Orphaned** | None | Template defined in `notifications.ts:542`, **never triggered** in `collect/route.ts` or `payments/verify`. |
| **Booking Reminders** | Customer | `serviceReminder.ts` + `push-sw.js` `periodicsync` | Partial | Local SW Notification | Relies on Chrome-only `periodicBackgroundSync`; unsupported on iOS/Firefox/non-installed browsers. |

---

## 7. Service Worker Audit

- **Registration & Scope:** `sw.js` registered at `/` scope (`vite-plugin-pwa` `generateSW` with `registerType: 'autoUpdate'`, `skipWaiting()`, `clientsClaim()`). `dist/sw.js` imports `/push-sw.js`.
- **Push Event Handler (`push-sw.js:26-97`):**
  - Parses JSON safely with `{}` fallback.
  - Posts `SHRAWASTI_PUSH` to open windows, then calls `self.registration.showNotification(...)`.
  - Sets `requireInteraction: true`, `silent: false`, `renotify: true`, unique `tag: 'shrawasti-' + (pushType || 'alert') + '-' + Date.now()`.
  - **Duplicate issue when app is open:** Because `showNotification()` is ALWAYS called unconditionally even when a window is open and visible, the user receives **both** an OS notification banner AND in-app chime/UI updates simultaneously.
- **Click Handler (`push-sw.js:99-124`):**
  - Closes notification, ignores `'dismiss'` action.
  - Resolves `targetUrl` through `appPath()` (whitelists `APP_HOSTS` + `self.location.hostname`, preventing open redirect).
  - Appends `?auto_sound=1`, focuses first window, and calls `client.navigate(openUrl)` (or `clients.openWindow(openUrl)`).
  - **Action buttons bug (`push-sw.js:66-74`):** Buttons `'open_job'` / `'view_booking'` behave identically to tapping the notification body; fine, though no inline quick-accept exists.

---

## 8. Foreground Notification Behavior

When the PWA is open in the foreground, **four independent mechanisms** can react to events:
1. `ProviderDashboardPage.tsx` 7s/15s polling (`load()`) → plays `playTechnicianChime('available' | 'assigned')` + shows alert banner.
2. `ProviderDashboardPage.tsx` `SHRAWASTI_PUSH` SW listener → plays `playTechnicianChime(...)`.
3. `GlobalNotificationListener.tsx` `SHRAWASTI_PUSH` SW listener → plays `playTechnicianChime(...)` or `playCustomerChime(...)`.
4. `useNotifications.ts` Supabase Realtime `postgres_changes` listener (on pages mounting `NotificationDropdown` / `NotificationCenterPage`) → **calls `playCustomerChime('technician_assigned')` even for `NEW_JOB_ASSIGNED`** (`useNotifications.ts:142`)!

**Consequence:**
- `GlobalNotificationListener` and `ProviderDashboardPage` both listen to `SHRAWASTI_PUSH` and both call `playTechnicianChime()`, causing the second call to immediately `stopTechnicianChime()` and restart the chime.
- `useNotifications.ts` uses an unauthenticated anon Supabase client (`supabase.realtime.setAuth(token)` is never called despite the comment at line 121), so if RLS is enabled on `notifications`, Realtime `postgres_changes` will silently fail to deliver events.

---

## 9. Background and Closed-PWA Behavior

| Application State | Expected Behavior | Current Implementation | Verified? | Issues |
|---|---|---|---|---|
| **PWA Active (Foreground)** | Immediate visual + audio alert | Polling (7s) + `SHRAWASTI_PUSH` + `showNotification` | Code-verified | Overlapping listeners; `showNotification` also fires OS banner while app is open. |
| **PWA Backgrounded** | OS notification + sound; tap opens deep link | `push-sw.js` `showNotification` + `postMessage` | **Unverified on device** | Requires active row in `push_subscriptions` (currently `0` rows). |
| **Browser Tab Closed** | Service Worker wakes on push → OS notification | `sw.js` + `push-sw.js` `push` event | **Unverified on device** | `push_subscriptions` is `0`; `pushsubscriptionchange` cannot persist new token to backend when closed. |
| **Installed PWA Closed** | Service Worker wakes on push → OS notification | `sw.js` + `push-sw.js` `push` event | **Unverified on device** | Same as above; iOS requires iOS 16.4+ Add to Home Screen + gesture permission. |
| **Device Locked** | High-urgency FCM/APNs wakes screen + OS alert | `urgency: 'high'`, `TTL: 86400`, `requireInteraction: true` | **Unverified on device** | Android OEM battery savers (Xiaomi/Oppo/Vivo/OnePlus) may still throttle background Web Push. |
| **Network Temporarily Unavailable** | Push queued by FCM/APNs up to `TTL` (24h) | `TTL: 86400` in `pushOptions` | Code-verified | No backend retry if `webPush.sendNotification` fails while API sends. |
| **Device Reconnects** | Queued push delivered by OS push service | Handled by FCM/APNs within 24h TTL | **Unverified on device** | If `push_subscriptions` rotated offline, `pushsubscriptionchange` fails to sync to API. |

---

## 10. Notification Sound, Vibration and Urgency

- **What the implementation CAN control:**
  - Web Push `urgency: 'high'` and `TTL: 86400` (tells FCM/APNs not to defer delivery).
  - `vibrate` pattern in `showNotification()` (Android Chrome; ignored on iOS Safari).
  - `requireInteraction: true`, `silent: false`, `renotify: true`, unique `tag`.
  - Foreground & notification-tap audio via Web Audio API (`playTechnicianChime`, `playCustomerChime`) and HTML5 `Audio` (`playAutoSound` playing `/sounds/urgent-alert.wav`, `dingdong.wav`, `cash.wav`, `notification.wav`).
- **What the implementation CANNOT control (Platform Limitations):**
  - **Custom audio when PWA is closed:** Browser Service Workers have **no access** to `AudioContext` or HTML5 `Audio`. The `sound` property in `showNotification()` is ignored by Chrome Android and iOS Safari; the OS plays the **browser/OS default notification channel sound**.
  - **Silent mode / DND:** A PWA **cannot** bypass device Silent Mode, Vibrate-only mode, or Do Not Disturb.
  - **User configurability:** In-app sound toggles (`shrawasti_technician_sound`, `shrawasti_customer_sound`) only control foreground Web Audio chimes, not OS push notification sounds.

---

## 11. Payload and Deep-Link Handling

- **Payload Structure (`notifications.ts:170-183`):** Includes `title`, `body`, `url`, `click_action`, `ntf_id`, `type`, `data`, `icon`, `badge`, `sound`, `urgency`, `timestamp`.
- **Deep Link & Open Redirect Safety:** `appPath()` in `push-sw.js:3-15` parses URLs and only accepts relative paths or `https:` URLs matching `APP_HOSTS` or `self.location.hostname`. Safe against open redirects.
- **Navigation Issues:**
  - `notificationclick` appends `?auto_sound=1` to `openUrl`. Only `ProviderDashboardPage`, `ProviderJobPage`, and `BookingDetailPage` read `?auto_sound=1`; `/bookings/latest` (`LatestBookingPage`) or `/bookings` does **not** read it.
  - If the user's JWT has expired while closed, `PrivateRoute` redirects to `/login` without preserving the booking deep link unless passed via redirect, and `?auto_sound=1` is lost.
  - `PWA_ORIGIN` in `notifications.ts:6` defaults to `https://shrawasti-pwa.vercel.app` instead of `https://app.shrawasticare.com` if the env var is omitted (safe in `push-sw.js` because both are in `APP_HOSTS`, but inconsistent).

---

## 12. Customer & 13. Technician Notifications

- **Customer:** Receives `BOOKING_CONFIRMED`, `TECHNICIAN_ASSIGNED`, `TECHNICIAN_ARRIVED`, `SERVICE_STARTED`, `SERVICE_COMPLETED`, `BOOKING_CANCELLED`. Missing: rescheduling, approaching, payment receipt push.
- **Technician:** Receives `NEW_JOB_AVAILABLE` (when `> 1` active online provider), `NEW_JOB_ASSIGNED` (auto-assign or admin assign), `BOOKING_CANCELLED`.
  - **Gap in job acceptance:** `provider/jobs/accept` and `[id]/accept` call `notifyBookingEvent(provider.id, 'NEW_JOB_ASSIGNED', ...)` instead of `notifyProviderIds(provider.id, ...)`, missing subscriptions stored under `users.id`.
  - **Race/UX:** `scheduleAutoAssign` waits 2 seconds via `next/server` `after()`. If `providers.length === 0` (no online technician), **no fallback notification or admin alert** is sent.

---

## 14. Security and Privacy

- **Confirmed P1 Vulnerability — Unauthenticated Device Token Endpoint:**
  - `POST /api/notifications/tokens` and `DELETE /api/notifications/tokens` (`shrawasti-api/src/app/api/notifications/tokens/route.ts`) have **no authentication check**. An unauthenticated attacker can register arbitrary Expo push tokens for any `userId` or deactivate any token.
  - Verified live: `DELETE /api/notifications/tokens` returned `400 {"error":"token parameter is required"}` instead of `401`.
- **Confirmed P1 Privacy Risk — Notifications Persist After Logout:**
  - `AuthContext.tsx` `signOut()` does not unsubscribe Web Push, allowing a subsequent user on the same device to receive the previous user's booking/job notifications.
- **Unauthenticated `POST /api/notifications` scoping:** Properly requires auth and scopes `userId: user.id`, though `type` and `actionUrl` are unvalidated strings.
- **VAPID Public Key:** Public by design (`GET /api/notifications/vapid-public-key` returns `200`). Private key is server-only.

---

## 15. Reliability and Failure Handling

- **Single-point failure:** No queue (e.g. BullMQ/QStash/Supabase pg_net) and no retry logic; failed `webPush.sendNotification` calls are permanently lost.
- **Zero active subscriptions:** `push_subscriptions` and `device_tokens` both have `0` rows, meaning background push is currently non-functional in production until users re-open and grant/sync permission.
- **Silent `pushsubscriptionchange` failure:** If the browser rotates keys while closed, the SW cannot persist the new subscription to `/api/notifications/subscribe` without an auth token.

---

## 16. Testing and Verification Results

| Check | Type | Result | Notes |
|---|---|---|---|
| Read-only DB table counts (`push_subscriptions`, `device_tokens`, `notification_preferences`, `notifications`) | Live DB Read | **Executed — Passed** | Counts: `0`, `0`, `0`, `48` respectively. |
| `GET /api/notifications` (no auth) | Live HTTP | **Executed — Passed (`401`)** | Auth enforced. |
| `GET /api/notifications/preferences` (no auth) | Live HTTP | **Executed — Passed (`401`)** | Auth enforced. |
| `POST /api/notifications/subscribe` (no auth) | Live HTTP | **Executed — Passed (`401`)** | Auth enforced. |
| `POST /api/notifications/test` (no auth) | Live HTTP | **Executed — Passed (`401`)** | Auth enforced. |
| `DELETE /api/notifications/tokens` (no auth) | Live HTTP | **Executed — Failed Auth (`400`)** | Confirmed missing auth guard. |
| `GET /api/notifications/vapid-public-key` | Live HTTP | **Executed — Passed (`200`)** | Returns public VAPID key. |
| Real-device closed/locked PWA push & sound | Device Test | **Unavailable / Not Executed** | `push_subscriptions` is `0`; requires physical Android/iOS device sign-in & lock-screen test. |

---

## 17. Confirmed Findings

### `NOTIF-001` — Unauthenticated `/api/notifications/tokens` Endpoint
- **Severity:** High (**P1**) | **Status:** Confirmed | **Category:** Security | **Confidence:** High
- **Location:** `shrawasti-api/src/app/api/notifications/tokens/route.ts:4-59`
- **Evidence:** Neither `POST` nor `DELETE` calls `requireAuthenticatedUser(request)`. Live `DELETE /api/notifications/tokens` without `Authorization` header returned `HTTP 400` (`{"error":"token parameter is required"}`) instead of `401`.
- **Impact:** Any unauthenticated user can hijack or deactivate push device tokens for arbitrary `userId`s.
- **Recommendation:** Require `requireAuthenticatedUser(request)` on both `POST` and `DELETE` and bind `user_id` to `user.id` (not `body.userId`).

### `NOTIF-002` — Zero Active Push Subscriptions in Production Database
- **Severity:** Critical (**P0**) | **Status:** Confirmed | **Category:** Registration / Delivery | **Confidence:** High
- **Location:** Supabase `push_subscriptions` & `device_tokens` tables
- **Evidence:** Live read-only count query returned `push_subscriptions: 0`, `device_tokens: 0`.
- **Impact:** No device can receive background or closed-PWA notifications. Only foreground 7-second polling in `ProviderDashboardPage.tsx` works.
- **Recommendation:** Verify subscription succeeds on a real Android/iOS device after the latest PWA deploy and monitor `push_subscriptions` creation.

### `NOTIF-003` — Push Subscription Not Removed on Logout / Account Switch
- **Severity:** High (**P1**) | **Status:** Confirmed | **Category:** Security / Registration | **Confidence:** High
- **Location:** `shrawasti-pwa/src/context/AuthContext.tsx:210-217` (`signOut`)
- **Evidence:** `signOut()` clears React state and `appStorage`, but never calls `unsubscribeFromPush()`.
- **Impact:** Notifications for the logged-out user continue arriving on the device; switching between customer and technician accounts on one phone leaves both `(userA, endpoint)` and `(userB, endpoint)` active.
- **Recommendation:** Call `await unsubscribeFromPush()` inside `signOut()` before clearing the auth token.

### `NOTIF-004` — Backend Ignores `notification_preferences`
- **Severity:** Medium (**P2**) | **Status:** Confirmed | **Category:** Backend / UX | **Confidence:** High
- **Location:** `shrawasti-api/src/lib/notifications.ts:224-242` (`sendToUser`)
- **Evidence:** `getNotificationPreferences` is exposed via `/api/notifications/preferences` but never called in `sendToUser()` or `sendWebPushNotification()`.
- **Impact:** User notification preference toggles have no effect on push delivery.
- **Recommendation:** Check `getNotificationPreferences(userId)` in `sendToUser()` (exempting critical technician dispatch if required by business rules).

### `NOTIF-005` — Unawaited `notifyBookingEvent` in Razorpay Webhook
- **Severity:** High (**P1**) | **Status:** Confirmed | **Category:** Backend / Delivery | **Confidence:** High
- **Location:** `shrawasti-api/src/app/api/webhooks/razorpay/route.ts:127`
- **Evidence:** `notifyBookingEvent(paymentRecord.user_id, 'BOOKING_CONFIRMED', paymentRecord.booking_id);` has no `await`.
- **Impact:** On Vercel serverless, the function can freeze/terminate as soon as `200` is returned, dropping the confirmation push.
- **Recommendation:** `await notifyBookingEvent(...)` before returning the webhook response.

### `NOTIF-006` — Overlapping Foreground Audio Listeners & Wrong Chime in `useNotifications`
- **Severity:** Medium (**P2**) | **Status:** Confirmed | **Category:** UX / Foreground | **Confidence:** High
- **Location:** `shrawasti-pwa/src/hooks/useNotifications.ts:142-151`, `GlobalNotificationListener.tsx`, `ProviderDashboardPage.tsx`
- **Evidence:** Both `GlobalNotificationListener` and `ProviderDashboardPage` handle `SHRAWASTI_PUSH` and call `playTechnicianChime()`, while `useNotifications.ts:142` routes `NEW_JOB_ASSIGNED` to `playCustomerChime('technician_assigned')`.
- **Impact:** Duplicate chime triggers cut each other off (`stopTechnicianChime()`), and `NotificationDropdown` plays customer chimes for technician events.
- **Recommendation:** Centralize foreground audio playback in `GlobalNotificationListener` only, and fix `useNotifications.ts` role-aware chime mapping.

### `NOTIF-007` — Supabase Realtime Client Missing Auth Token in `useNotifications`
- **Severity:** Medium (**P2**) | **Status:** Confirmed | **Category:** Frontend / Reliability | **Confidence:** High
- **Location:** `shrawasti-pwa/src/hooks/useNotifications.ts:11-13, 118-123`
- **Evidence:** Comment at line 121 states `// Set auth token for realtime`, but `supabase.realtime.setAuth(token)` is never called.
- **Impact:** Realtime `postgres_changes` fails silently whenever RLS restricts `notifications` to authenticated users.
- **Recommendation:** Call `supabase.realtime.setAuth(token)` before `.subscribe()` or remove redundant Realtime channel in favor of `SHRAWASTI_PUSH`.

### `NOTIF-008` — `provider/jobs/accept` Uses `provider.id` Instead of `notifyProviderIds`
- **Severity:** Medium (**P2**) | **Status:** Confirmed | **Category:** Delivery | **Confidence:** High
- **Location:** `shrawasti-api/src/app/api/provider/jobs/accept/route.ts:39`, `src/app/api/provider/jobs/[id]/accept/route.ts:37`
- **Evidence:** Both routes call `notifyBookingEvent(provider.id, 'NEW_JOB_ASSIGNED', bookingId)` instead of `notifyProviderIds(...)`.
- **Impact:** If the technician's device is only subscribed under `users.id`, the confirmation push is missed.
- **Recommendation:** Replace with `notifyProviderIds(provider.id, 'NEW_JOB_ASSIGNED', bookingId)`.

---

## 18. Potential and Unverified Risks

- **`NOTIF-009` (Potential, P1):** `pushsubscriptionchange` in `push-sw.js` cannot sync a rotated subscription to `/api/notifications/subscribe` when no PWA window is open (lacks auth token).
- **`NOTIF-010` (Unverified, P1):** Closed-PWA & lock-screen delivery on Android OEM devices (Xiaomi/Oppo/Vivo/OnePlus) and iOS 16.4+ Safari PWAs has not been verified on physical devices due to `0` rows in `push_subscriptions`.
- **`NOTIF-011` (Potential, P2):** No retry queue for failed `webPush.sendNotification` calls (transient network/FCM 5xx drops notifications permanently).
- **`NOTIF-012` (Potential, P2):** `PAYMENT_RECEIVED` notification template exists in `notifications.ts:542` but is never triggered; `providers.length === 0` in `autoAssign.ts` sends no alert.

---

## 19. Prioritized Remediation Plan

1. **P0 — Immediate:** Verify real-device subscription registration (`push_subscriptions` > 0) on Android & iOS PWA and test closed/locked-screen push delivery end-to-end.
2. **P1 — Security:** Add `requireAuthenticatedUser(request)` to `POST/DELETE /api/notifications/tokens` and derive `userId` from `user.id`.
3. **P1 — Privacy/Account Isolation:** Call `await unsubscribeFromPush()` in `AuthContext.tsx` `signOut()`.
4. **P1 — Reliability:** `await notifyBookingEvent(...)` in `src/app/api/webhooks/razorpay/route.ts:127`.
5. **P2 — Delivery & UX:** Use `notifyProviderIds()` in job accept routes; enforce `notification_preferences` in `sendToUser()`; deduplicate foreground chimes in `GlobalNotificationListener` vs `ProviderDashboardPage` & `useNotifications.ts`; call `supabase.realtime.setAuth(token)` if keeping Realtime.
6. **P2 — Closed-App Audio Expectation Alignment:** If guaranteed loud custom-ringtone alerts when the PWA is closed are a hard business requirement for technicians, a PWA alone cannot provide them (OS restricts Service Workers from Web Audio/custom ringtone bypass). Wrap the technician experience in a lightweight native Android/Capacitor shell with FCM high-priority data messages + custom `NotificationChannel` sound.

---

## 20. Recommended Notification Architecture

For reliable **PWA** delivery:
- Keep `web-push` (`urgency: 'high'`, `TTL: 86400`), but route backend triggers through a durable queue (e.g., Upstash QStash or Supabase `pg_net`/webhook worker) with exponential backoff retries and idempotency keys (`event + bookingId + userId`).
- Consolidate all foreground sound/toast handling into `GlobalNotificationListener` (deduplicated by `ntf_id`), and suppress `showNotification()` in `push-sw.js` only if a client window is currently `focused && visibilityState === 'visible'` (optional, to prevent double banners).
- For **guaranteed loud custom-sound alerts when the app is closed**, use a native Android wrapper (Capacitor/TWA + FCM `NotificationChannel` with custom `raw` alarm sound).

---

## 21. Final Notification Readiness Assessment

- **Customer In-App & Foreground Notifications:** **Ready** (with logout unsubscribe fix needed).
- **Technician Foreground Notifications:** **Ready** (polling + chimes work, minor duplicate chime cleanup needed).
- **Background & Closed-PWA Web Push:** **Not Ready for Production Sign-Off** until `push_subscriptions` is verified active on real Android/iOS test devices, logout cleanup + `/api/notifications/tokens` auth are fixed, and closed/locked delivery is tested on physical hardware.
