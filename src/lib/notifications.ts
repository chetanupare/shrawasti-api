import { Expo } from 'expo-server-sdk';
import * as webPush from 'web-push';
import { supabaseAdmin } from './supabase';
import { getFcmConfigFromEnv, sendSingleFcmMessage } from './fcm';
import { sendWhatsAppTemplateEvent, type WhatsAppTemplateKey } from './fast2sms';

const expo = new Expo();
const pwaOrigin = (process.env.PWA_ORIGIN || 'https://app.shrawasticare.com').replace(/\/$/, '');

const MANDATORY_TRANSACTIONAL_EVENTS = new Set<string>([
  'BOOKING_CONFIRMED',
  'TECHNICIAN_ASSIGNED',
  'TECHNICIAN_ARRIVED',
  'SERVICE_STARTED',
  'SERVICE_COMPLETED',
  'BOOKING_CANCELLED',
  'NEW_JOB_ASSIGNED',
  'NEW_JOB_AVAILABLE',
  'PAYMENT_RECEIVED',
  'SYSTEM_ALERT',
]);

function clickAction(actionUrl?: string) {
  if (!actionUrl) return `${pwaOrigin}/bookings/latest`;
  if (actionUrl.startsWith('http://') || actionUrl.startsWith('https://')) return actionUrl;
  return `${pwaOrigin}${actionUrl.startsWith('/') ? actionUrl : `/${actionUrl}`}`;
}

function pushFields(params: SendNotificationParams, ntfId?: string) {
  const kind = params.data?.type || (params.type === 'order' ? 'booking_update' : params.type || 'general');
  return {
    ...(params.data || {}),
    title: params.title,
    body: params.body,
    click_action: clickAction(params.actionUrl),
    ntf_id: ntfId || params.data?.ntf_id || '',
    type: kind,
  };
}

// Initialize Web Push with VAPID keys
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:notifications@shrawasti.com';

if (vapidPublicKey && vapidPrivateKey) {
  webPush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

type NotificationType = 'general' | 'system' | 'order' | 'payment' | 'security' | 'announcement';
type NotificationEvent = 'BOOKING_CONFIRMED' | 'TECHNICIAN_ASSIGNED' | 'TECHNICIAN_ARRIVED' | 'SERVICE_STARTED' | 'SERVICE_COMPLETED' | 'BOOKING_CANCELLED' | 'NEW_JOB_ASSIGNED' | 'NEW_JOB_AVAILABLE' | 'PAYMENT_RECEIVED' | 'PROMOTIONAL' | 'SYSTEM_ALERT';

interface SendNotificationParams {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  type?: NotificationType;
  actionUrl?: string;
  idempotencyKey?: string;
}

interface CreateNotificationParams {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  actionUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * Create an in-app notification in the database
 */
export async function createNotification({
  userId,
  title,
  message,
  type = 'general',
  actionUrl,
  metadata = {},
}: CreateNotificationParams) {
  try {
    const { data, error } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        title,
        message,
        type,
        action_url: actionUrl,
        metadata,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating notification:', error);
      return null;
    }

    return data;
  } catch (err) {
    console.error('Error in createNotification:', err);
    return null;
  }
}

export interface DeliveryResult {
  attempted: number;
  sent: number;
  failed: number;
  transientFailed: number;
  lastError: string;
}

/**
 * Send Expo push notification (for legacy mobile app)
 */
export async function sendExpoPushNotification({
  userId,
  title,
  body,
  data,
  actionUrl,
}: SendNotificationParams): Promise<DeliveryResult> {
  try {
    const { data: tokens, error } = await supabaseAdmin
      .from('device_tokens')
      .select('token, token_type')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (error || !tokens || tokens.length === 0) {
      return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
    }

    const messages = [];
    for (const row of tokens) {
      const token = row.token;
      if (row.token_type && row.token_type !== 'expo') continue;
      if (!Expo.isExpoPushToken(token)) continue;
      messages.push({
        to: token,
        sound: 'default' as const,
        title,
        body,
        data: pushFields({ userId, title, body, data, actionUrl }),
      });
    }

    if (messages.length === 0) {
      return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
    }

    let sent = 0;
    let failed = 0;
    let transientFailed = 0;
    let lastError = '';

    const chunks = expo.chunkPushNotifications(messages);
    for (const chunk of chunks) {
      try {
        const tickets = await expo.sendPushNotificationsAsync(chunk);
        for (let index = 0; index < chunk.length; index += 1) {
          const ticket: any = tickets?.[index];
          if (ticket?.status === 'error') {
            failed += 1;
            lastError = String(ticket?.details?.error || ticket?.message || 'Expo ticket error');
            if (ticket?.details?.error === 'DeviceNotRegistered') {
              // Dead device: stop sending to it, but keep the user's other devices.
              const dead = String((chunk[index] as any).to);
              await supabaseAdmin
                .from('device_tokens')
                .update({ is_active: false, updated_at: new Date().toISOString() })
                .eq('token', dead);
            } else {
              transientFailed += 1;
            }
          } else {
            sent += 1;
          }
        }
      } catch (err: any) {
        failed += chunk.length;
        transientFailed += chunk.length;
        lastError = String(err?.message || 'Expo push error');
        console.error('Error sending Expo push notification chunk:', lastError);
      }
    }

    return { attempted: messages.length, sent, failed, transientFailed, lastError };
  } catch (err: any) {
    console.error('Error in sendExpoPushNotification:', err);
    return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: String(err?.message || 'Expo error') };
  }
}

/**
 * Send native FCM HTTP v1 push notifications (for shrawasti-provider Android/iOS app)
 */
export async function sendFcmPushNotification(
  { userId, title, body, data, actionUrl }: SendNotificationParams,
  fetchImpl: typeof fetch = fetch
): Promise<DeliveryResult> {
  const fcmConfig = getFcmConfigFromEnv();
  if (!fcmConfig) {
    return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
  }

  try {
    const { data: tokens, error } = await supabaseAdmin
      .from('device_tokens')
      .select('token, alert_channel_id')
      .eq('user_id', userId)
      .eq('is_active', true)
      .eq('token_type', 'fcm');

    if (error || !tokens || tokens.length === 0) {
      return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
    }

    const fields = pushFields({ userId, title, body, data, actionUrl });
    let sent = 0;
    let failed = 0;
    let transientFailed = 0;
    let lastError = '';

    for (const { token, alert_channel_id } of tokens as Array<{ token: string; alert_channel_id?: string | null }>) {
      const outcome = await sendSingleFcmMessage({
        config: fcmConfig,
        token,
        alertChannelId: alert_channel_id,
        title,
        body,
        data: fields,
        fetchImpl,
      });

      if (outcome.ok) {
        sent += 1;
      } else {
        failed += 1;
        lastError = outcome.classification.reason;
        if (!outcome.classification.permanent) {
          transientFailed += 1;
        }
        if (outcome.classification.deactivateToken) {
          await supabaseAdmin
            .from('device_tokens')
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq('token', token);
        }
      }
    }

    return { attempted: tokens.length, sent, failed, transientFailed, lastError };
  } catch (err: any) {
    console.error('Error in sendFcmPushNotification:', err);
    return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: String(err?.message || 'FCM error') };
  }
}

/**
 * Send Web Push notification (for PWA/desktop)
 */
export async function sendWebPushNotification({
  userId,
  title,
  body,
  data,
  actionUrl,
}: SendNotificationParams): Promise<DeliveryResult> {
  if (!vapidPublicKey || !vapidPrivateKey) {
    console.warn('VAPID keys not configured, skipping Web Push');
    return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
  }

  try {
    const { data: subscriptions, error } = await supabaseAdmin
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', userId);

    if (error || !subscriptions || subscriptions.length === 0) {
      return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '' };
    }

    const fields = pushFields({ userId, title, body, data, actionUrl });
    const payload = JSON.stringify({
      title,
      body,
      url: actionUrl || '/bookings/latest',
      click_action: fields.click_action,
      ntf_id: fields.ntf_id,
      type: fields.type,
      data: fields,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      sound: '/sounds/urgent-alert.wav',
      urgency: 'high',
      timestamp: Date.now(),
    });

    const pushOptions: webPush.RequestOptions = {
      TTL: 86400, // 24 hours
      urgency: 'high', // RFC 8030: Ensures immediate delivery by FCM/APNs even when screen is locked or app is closed
    };

    let sent = 0;
    let failed = 0;
    let transientFailed = 0;
    let lastError = '';
    for (const sub of subscriptions) {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      };

      try {
        await webPush.sendNotification(pushSubscription, payload, pushOptions);
        sent += 1;
      } catch (err: any) {
        failed += 1;
        lastError = String(err?.statusCode || err?.message || 'Push send error');
        if (err.statusCode === 404 || err.statusCode === 410) {
          await removeExpiredSubscription(sub.endpoint);
        } else {
          transientFailed += 1;
          console.error('Web Push send error:', lastError);
        }
      }
    }

    return { attempted: subscriptions.length, sent, failed, transientFailed, lastError };
  } catch (err: any) {
    console.error('Error in sendWebPushNotification:', err);
    return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: err?.message || 'Unexpected error' };
  }
}

async function shouldSendPushForUser(userId: string, type: NotificationType, eventName?: string): Promise<boolean> {
  const prefs = await getNotificationPreferences(userId);
  if (!prefs) return true;
  if (prefs.push_enabled === false) return false;
  if (eventName && MANDATORY_TRANSACTIONAL_EVENTS.has(eventName.toUpperCase())) {
    return true;
  }
  // Announcements are admin broadcasts. Deliver unless the user explicitly switched Offers off.
  if (type === 'announcement') return prefs.marketing_enabled !== false;
  if (type === 'general') return prefs.general_enabled !== false;
  if (type === 'order') return prefs.order_enabled !== false;
  if (type === 'payment') return prefs.payment_enabled !== false;
  if (type === 'security') return prefs.security_enabled !== false;
  return true;
}

type DeliveryChannel = 'web_push' | 'expo_push' | 'fcm';

function channelIdempotencyKey(baseKey: string | undefined, channel: DeliveryChannel): string | undefined {
  if (!baseKey) return undefined;
  return `${baseKey}:${channel}`;
}

async function deliverAndTrackChannel(params: {
  channel: DeliveryChannel;
  notificationId: string | null;
  userId: string;
  eventName: string;
  baseIdempotencyKey?: string;
  payloadForOutbox: Record<string, any>;
  sender: () => Promise<DeliveryResult>;
}): Promise<DeliveryResult & { deduplicated?: boolean }> {
  const chKey = channelIdempotencyKey(params.baseIdempotencyKey, params.channel);
  if (chKey) {
    const { data: existingDelivery } = await supabaseAdmin
      .from('notification_deliveries')
      .select('id, status')
      .eq('idempotency_key', chKey)
      .maybeSingle();

    if (existingDelivery && (existingDelivery.status === 'sent' || existingDelivery.status === 'pending')) {
      return { attempted: 0, sent: 0, failed: 0, transientFailed: 0, lastError: '', deduplicated: true };
    }
  }

  let result = await params.sender();
  if (result.attempted === 0) {
    return result;
  }

  let attempts = 1;
  if (result.sent === 0 && result.transientFailed > 0) {
    await new Promise((r) => setTimeout(r, 400));
    attempts += 1;
    result = await params.sender();
  }

  try {
    const isSent = result.sent > 0;
    const isPermanent = !isSent && result.transientFailed === 0;
    const nextRetry = new Date(Date.now() + 60_000).toISOString();
    await supabaseAdmin
      .from('notification_deliveries')
      .upsert(
        {
          notification_id: params.notificationId,
          user_id: params.userId,
          idempotency_key: chKey || null,
          channel: params.channel,
          event: params.eventName,
          payload: params.payloadForOutbox,
          status: isSent ? 'sent' : isPermanent ? 'permanent_failure' : 'failed',
          attempts,
          last_error: result.lastError || null,
          next_retry_at: !isSent && !isPermanent ? nextRetry : null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'idempotency_key' }
      );
  } catch (err) {
    console.warn(`Failed to persist ${params.channel} delivery record:`, err);
  }

  return result;
}

/**
 * Send both in-app notification and push notifications with preference enforcement,
 * channel-isolated idempotency, and durable outbox tracking.
 */
export async function sendToUser(params: SendNotificationParams & { type?: NotificationType }) {
  const {
    userId,
    title,
    body,
    data,
    type = 'general',
    actionUrl,
    idempotencyKey,
  } = params;

  const eventName = typeof data?.type === 'string' ? data.type : type;
  const notification = await createNotification({ userId, title, message: body, type, actionUrl, metadata: data });
  const ntfId = notification?.id ? String(notification.id) : '';
  const fields = pushFields({ userId, title, body, data, type, actionUrl }, ntfId);

  const pushAllowed = await shouldSendPushForUser(userId, type, typeof data?.type === 'string' ? data.type : undefined);
  if (!pushAllowed) {
    return { attempted: 0, sent: 0, failed: 0, suppressedByPreferences: true };
  }

  const outboxPayload = { title, body, type, actionUrl, data: fields };
  const [webPushResult, expoResult, fcmResult] = await Promise.all([
    deliverAndTrackChannel({
      channel: 'web_push',
      notificationId: notification?.id || null,
      userId,
      eventName,
      baseIdempotencyKey: idempotencyKey,
      payloadForOutbox: outboxPayload,
      sender: () => sendWebPushNotification({ userId, title, body, data: fields, type, actionUrl }),
    }),
    deliverAndTrackChannel({
      channel: 'expo_push',
      notificationId: notification?.id || null,
      userId,
      eventName,
      baseIdempotencyKey: idempotencyKey,
      payloadForOutbox: outboxPayload,
      sender: () => sendExpoPushNotification({ userId, title, body, data: fields, type, actionUrl }),
    }),
    deliverAndTrackChannel({
      channel: 'fcm',
      notificationId: notification?.id || null,
      userId,
      eventName,
      baseIdempotencyKey: idempotencyKey,
      payloadForOutbox: outboxPayload,
      sender: () => sendFcmPushNotification({ userId, title, body, data: fields, type, actionUrl }),
    }),
  ]);

  return {
    attempted: webPushResult.attempted + expoResult.attempted + fcmResult.attempted,
    sent: webPushResult.sent + expoResult.sent + fcmResult.sent,
    failed: webPushResult.failed + expoResult.failed + fcmResult.failed,
    transientFailed: webPushResult.transientFailed + expoResult.transientFailed + fcmResult.transientFailed,
    lastError: fcmResult.lastError || webPushResult.lastError || expoResult.lastError || '',
  };
}

/**
 * Replays pending/failed deliveries from the outbox with exponential backoff,
 * dispatching to the channel recorded on each delivery row.
 */
export async function retryPendingDeliveries(limit = 25) {
  const nowIso = new Date().toISOString();
  const { data: rows, error } = await supabaseAdmin
    .from('notification_deliveries')
    .select('*')
    .in('status', ['failed', 'pending'])
    .lte('next_retry_at', nowIso)
    .lt('attempts', 3)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error || !rows || rows.length === 0) {
    return { processed: 0, sent: 0, failed: 0 };
  }

  let processedCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  for (const row of rows) {
    // Atomically claim the row so concurrent cron executions cannot process the same delivery
    const { data: claimed } = await supabaseAdmin
      .from('notification_deliveries')
      .update({
        next_retry_at: new Date(Date.now() + 5 * 60_000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', row.id)
      .in('status', ['failed', 'pending'])
      .lte('next_retry_at', nowIso)
      .select('id')
      .maybeSingle();

    if (!claimed) continue;
    processedCount += 1;

    const p = row.payload || {};
    const sendParams: SendNotificationParams = {
      userId: row.user_id,
      title: p.title || 'Shrawasti',
      body: p.body || '',
      type: p.type || 'order',
      actionUrl: p.actionUrl,
      data: p.data,
    };

    const result: DeliveryResult =
      row.channel === 'fcm'
        ? await sendFcmPushNotification(sendParams)
        : row.channel === 'expo_push'
          ? await sendExpoPushNotification(sendParams)
          : await sendWebPushNotification(sendParams);

    const nextAttempts = (row.attempts || 0) + 1;
    const isSent = result.sent > 0;
    const isPermanent = !isSent && (result.transientFailed === 0 || nextAttempts >= (row.max_attempts || 3));
    const backoffMs = Math.pow(2, nextAttempts) * 60_000;

    if (isSent) sentCount += 1;
    else failedCount += 1;

    await supabaseAdmin
      .from('notification_deliveries')
      .update({
        status: isSent ? 'sent' : isPermanent ? 'permanent_failure' : 'failed',
        attempts: nextAttempts,
        last_error: result.lastError || null,
        next_retry_at: !isSent && !isPermanent ? new Date(Date.now() + backoffMs).toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', row.id);
  }

  return { processed: processedCount, sent: sentCount, failed: failedCount };
}

/**
 * Send notification to multiple users
 */
export async function sendToMultipleUsers(
  userIds: string[],
  params: Omit<SendNotificationParams, 'userId'>
) {
  const results = await Promise.all(
    userIds.map((userId) => sendToUser({ ...params, userId }))
  );
  return results.reduce(
    (total, item) => ({
      attempted: total.attempted + (item?.attempted || 0),
      sent: total.sent + (item?.sent || 0),
      failed: total.failed + (item?.failed || 0),
      suppressed: total.suppressed + ((item as any)?.suppressedByPreferences ? 1 : 0),
    }),
    { attempted: 0, sent: 0, failed: 0, suppressed: 0 }
  );
}

/**
 * Mark a notification as read
 */
export async function markAsRead(notificationId: string, userId: string) {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    console.error('Error marking notification as read:', error);
  }
  return !error;
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllAsRead(userId: string) {
  const { error } = await supabaseAdmin
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    console.error('Error marking all notifications as read:', error);
  }
  return !error;
}

/**
 * Get notifications for a user with pagination
 */
export async function getNotifications(
  userId: string,
  options: { limit?: number; offset?: number; unreadOnly?: boolean } = {}
) {
  const { limit = 20, offset = 0, unreadOnly = false } = options;

  let query = supabaseAdmin
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (unreadOnly) {
    query = query.eq('is_read', false);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error('Error fetching notifications:', error);
    return { notifications: [], total: 0 };
  }

  return { notifications: data || [], total: count || 0 };
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(userId: string) {
  const { count, error } = await supabaseAdmin
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);

  if (error) {
    console.error('Error fetching unread count:', error);
    return 0;
  }

  return count || 0;
}

/**
 * Delete a notification
 */
export async function deleteNotification(notificationId: string, userId: string) {
  const { error } = await supabaseAdmin
    .from('notifications')
    .delete()
    .eq('id', notificationId)
    .eq('user_id', userId);

  if (error) {
    console.error('Error deleting notification:', error);
  }
  return !error;
}

/**
 * Update push subscription (for PWA)
 */
export async function updatePushSubscription(
  userId: string,
  subscription: { endpoint: string; p256dh: string; auth: string },
  deviceInfo?: { deviceName?: string; platform?: string }
) {
  const { data, error } = await supabaseAdmin
    .from('push_subscriptions')
    .upsert(
      {
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.p256dh,
        auth: subscription.auth,
        device_name: deviceInfo?.deviceName,
        platform: deviceInfo?.platform || 'web',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id, endpoint' }
    )
    .select()
    .single();

  if (error) {
    console.error('Error updating push subscription:', error);
    return null;
  }

  return data;
}

/**
 * Remove expired push subscription
 */
export async function removeExpiredSubscription(endpoint: string) {
  const { error } = await supabaseAdmin
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint);

  if (error) {
    console.error('Error removing expired subscription:', error);
  }
  return !error;
}

/**
 * Get user's push subscriptions
 */
export async function getPushSubscriptions(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('push_subscriptions')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching push subscriptions:', error);
    return [];
  }

  return data || [];
}

/**
 * Get notification preferences
 */
export async function getNotificationPreferences(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching notification preferences:', error);
    return null;
  }

  // Return defaults if not found
  if (!data) {
    return {
      push_enabled: true,
      general_enabled: true,
      security_enabled: true,
      marketing_enabled: true,
      order_enabled: true,
      payment_enabled: true,
    };
  }

  return data;
}

/**
 * Update notification preferences
 */
export async function updateNotificationPreferences(
  userId: string,
  preferences: Partial<{
    push_enabled: boolean;
    general_enabled: boolean;
    security_enabled: boolean;
    marketing_enabled: boolean;
    order_enabled: boolean;
    payment_enabled: boolean;
  }>
) {
  // A brand-new row must not silently opt the user out of announcements
  // (the column default is false), so seed marketing_enabled=true on first write.
  const { data: existing } = await supabaseAdmin
    .from('notification_preferences')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  const seed = existing ? {} : { marketing_enabled: true };

  const { data, error } = await supabaseAdmin
    .from('notification_preferences')
    .upsert(
      {
        user_id: userId,
        ...seed,
        ...preferences,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('Error updating notification preferences:', error);
    return null;
  }

  return data;
}

const WHATSAPP_EVENT_MAP: Partial<Record<NotificationEvent, WhatsAppTemplateKey>> = {
  BOOKING_CONFIRMED: 'BOOKING_CONFIRMED',
  TECHNICIAN_ASSIGNED: 'TECHNICIAN_ASSIGNED',
  TECHNICIAN_ARRIVED: 'TECHNICIAN_ARRIVED',
  SERVICE_COMPLETED: 'SERVICE_COMPLETED',
  BOOKING_CANCELLED: 'BOOKING_CANCELLED',
  PAYMENT_RECEIVED: 'PAYMENT_RECEIVED',
  NEW_JOB_ASSIGNED: 'PROVIDER_NEW_JOB',
};

async function dispatchBookingEventWhatsApp(
  userId: string,
  event: NotificationEvent,
  bookingId: string,
  additionalInfo?: any
) {
  const templateKey = WHATSAPP_EVENT_MAP[event];
  if (!templateKey || additionalInfo?.skipWhatsApp) return;

  try {
    const [{ data: userRow }, { data: bookingRow }] = await Promise.all([
      supabaseAdmin.from('users').select('name, phone').eq('id', userId).maybeSingle(),
      supabaseAdmin
        .from('bookings')
        .select('schedule_date, schedule_time, location_snapshot, vehicle_snapshot, assigned_provider_id, total')
        .eq('id', bookingId)
        .maybeSingle(),
    ]);

    const loc = (bookingRow?.location_snapshot || {}) as Record<string, any>;
    const veh = (bookingRow?.vehicle_snapshot || {}) as Record<string, any>;
    const scheduleTime = [bookingRow?.schedule_date, bookingRow?.schedule_time].filter(Boolean).join(', ');
    const location = String(
      loc.address || loc.formattedAddress || loc.landmark || loc.label || loc.city || ''
    ).trim();
    const customerName = String(userRow?.name || 'Customer').trim() || 'Customer';

    let phoneNumber = String(userRow?.phone || loc.contactPhone || loc.phone || '').trim();
    let providerRow: { name?: string | null; phone?: string | null } | null = null;

    if (event === 'NEW_JOB_ASSIGNED') {
      const { data: prov } = await supabaseAdmin
        .from('providers')
        .select('name, phone')
        .eq('id', userId)
        .maybeSingle();
      if (prov?.phone) phoneNumber = String(prov.phone).trim();
    } else if (
      (event === 'TECHNICIAN_ASSIGNED' || event === 'TECHNICIAN_ARRIVED') &&
      bookingRow?.assigned_provider_id
    ) {
      const { data: prov } = await supabaseAdmin
        .from('providers')
        .select('name, phone')
        .eq('id', bookingRow.assigned_provider_id)
        .maybeSingle();
      providerRow = prov;
    }

    if (!phoneNumber) return;

    const techName = String(additionalInfo?.techName || providerRow?.name || 'Technician').trim();
    const techPhone = String(additionalInfo?.techPhone || providerRow?.phone || 'In-App').trim();
    const vehicle = String(
      additionalInfo?.vehicle || [veh.make, veh.model].filter(Boolean).join(' ') || 'Vehicle'
    ).trim();
    const amount = String(additionalInfo?.amount ?? bookingRow?.total ?? '0').trim();

    let variables: Array<{ value: string | null | undefined; fallback: string; maxLen?: number }> = [];
    switch (templateKey) {
      case 'BOOKING_CONFIRMED':
        variables = [
          { value: customerName, fallback: 'Customer', maxLen: 60 },
          { value: scheduleTime, fallback: 'Scheduled slot', maxLen: 80 },
          { value: location, fallback: 'Your saved address', maxLen: 140 },
        ];
        break;
      case 'TECHNICIAN_ASSIGNED':
        variables = [
          { value: customerName, fallback: 'Customer', maxLen: 60 },
          { value: techName, fallback: 'Technician', maxLen: 60 },
          { value: scheduleTime, fallback: 'Scheduled slot', maxLen: 80 },
          { value: techPhone, fallback: 'In-App', maxLen: 30 },
        ];
        break;
      case 'TECHNICIAN_ARRIVED':
        variables = [
          { value: customerName, fallback: 'Customer', maxLen: 60 },
          { value: techName, fallback: 'Technician', maxLen: 60 },
          { value: location, fallback: 'Your location', maxLen: 140 },
        ];
        break;
      case 'SERVICE_COMPLETED':
        variables = [{ value: customerName, fallback: 'Customer', maxLen: 60 }];
        break;
      case 'BOOKING_CANCELLED':
        variables = [
          { value: customerName, fallback: 'Customer', maxLen: 60 },
          { value: scheduleTime, fallback: 'Scheduled slot', maxLen: 80 },
        ];
        break;
      case 'PAYMENT_RECEIVED':
        variables = [
          { value: customerName, fallback: 'Customer', maxLen: 60 },
          { value: amount, fallback: '0', maxLen: 20 },
        ];
        break;
      case 'PROVIDER_NEW_JOB':
        variables = [
          { value: vehicle, fallback: 'Vehicle', maxLen: 80 },
          { value: scheduleTime, fallback: 'Scheduled slot', maxLen: 80 },
          { value: location, fallback: 'Customer location', maxLen: 140 },
        ];
        break;
    }

    await sendWhatsAppTemplateEvent({
      templateKey,
      phoneNumber,
      variables,
    });
  } catch (err: any) {
    console.warn(`[notifyBookingEvent WhatsApp ${event} error]:`, err?.message || err);
  }
}

/**
 * Pre-defined event templates
 */
export async function notifyBookingEvent(
  userId: string,
  event: NotificationEvent,
  bookingId: string,
  additionalInfo?: any
) {
  let title = '';
  let body = '';
  let type: NotificationType = 'order';
  let actionUrl = `/bookings/${bookingId}`;

  switch (event) {
    case 'BOOKING_CONFIRMED':
      title = 'Booking Confirmed';
      body = 'Your service booking has been confirmed and scheduled.';
      break;
    case 'TECHNICIAN_ASSIGNED':
      title = 'Technician Assigned';
      body = `Technician ${additionalInfo?.techName || ''} has been assigned to your booking.`;
      break;
    case 'NEW_JOB_ASSIGNED':
      title = 'New Job Assigned';
      body = additionalInfo?.vehicle ? `New job assigned: ${additionalInfo.vehicle}` : 'You have been assigned a new service booking.';
      type = 'order';
      actionUrl = `/provider/jobs/${bookingId}`;
      break;
    case 'NEW_JOB_AVAILABLE':
      title = '🚨 New Booking Available to Accept';
      body = additionalInfo?.vehicle ? `New booking available to accept: ${additionalInfo.vehicle}. Tap to accept!` : 'A new booking is available in your area. Tap to accept!';
      type = 'order';
      actionUrl = '/provider/dashboard';
      break;
    case 'TECHNICIAN_ARRIVED':
      title = 'Technician Arrived';
      body = 'Your technician has arrived at the service location.';
      break;
    case 'SERVICE_STARTED':
      title = 'Service Started';
      body = 'Your vehicle service is now in progress.';
      break;
    case 'SERVICE_COMPLETED':
      title = 'Service Completed';
      body = 'Your vehicle service has been completed successfully!';
      break;
    case 'BOOKING_CANCELLED':
      title = 'Booking Cancelled';
      body = 'Your booking has been cancelled.';
      type = 'order';
      break;
    case 'PAYMENT_RECEIVED':
      title = 'Payment Received';
      body = `Payment of ₹${additionalInfo?.amount || ''} received for your booking.`;
      type = 'payment';
      break;
    case 'PROMOTIONAL':
      title = additionalInfo?.title || 'Special Offer';
      body = additionalInfo?.body || 'Check out our latest offers!';
      type = 'announcement';
      actionUrl = additionalInfo?.actionUrl || '/offers';
      break;
    case 'SYSTEM_ALERT':
      title = additionalInfo?.title || 'System Alert';
      body = additionalInfo?.body || 'An important system update is available.';
      type = 'system';
      break;
  }

  let alreadyNotified = false;
  if (WHATSAPP_EVENT_MAP[event] && !additionalInfo?.skipWhatsApp) {
    try {
      const { data: existingEvent } = await supabaseAdmin
        .from('notifications')
        .select('id')
        .eq('user_id', userId)
        .contains('data', { type: event, bookingId })
        .limit(1)
        .maybeSingle();
      alreadyNotified = Boolean(existingEvent?.id);
    } catch {
      alreadyNotified = false;
    }
  }

  const sendPushPromise = sendToUser({
    userId,
    title,
    body,
    data: { type: event, bookingId, ...additionalInfo },
    type,
    actionUrl,
    idempotencyKey: additionalInfo?.idempotencyKey,
  });

  if (WHATSAPP_EVENT_MAP[event] && !additionalInfo?.skipWhatsApp && !alreadyNotified) {
    await Promise.allSettled([
      sendPushPromise,
      dispatchBookingEventWhatsApp(userId, event, bookingId, additionalInfo),
    ]);
    return;
  }

  await sendPushPromise;
}

/**
 * Get VAPID public key for frontend subscription
 */
export function getVapidPublicKey(): string | null {
  return vapidPublicKey || null;
}

/**
 * Notifies a provider/technician across both their providers.id and matching users.id (by phone)
 * so push notifications arrive regardless of which ID was used during subscription.
 */
export async function notifyProviderIds(
  providerId: string,
  event: NotificationEvent,
  bookingId: string,
  additionalInfo?: any
) {
  const targetIds = new Set<string>([providerId]);
  try {
    const { data: provider } = await supabaseAdmin
      .from('providers')
      .select('phone')
      .eq('id', providerId)
      .maybeSingle();

    const cleanPhone = (provider?.phone || '').replace(/\D/g, '');
    if (cleanPhone.length >= 10) {
      const last10 = cleanPhone.slice(-10);
      const { data: userRecord } = await supabaseAdmin
        .from('users')
        .select('id')
        .ilike('phone', `%${last10}%`)
        .maybeSingle();
      if (userRecord?.id) {
        targetIds.add(userRecord.id);
      }
    }
  } catch (err) {
    console.warn('Error resolving provider user IDs:', err);
  }

  await Promise.allSettled(
    Array.from(targetIds).map((id, index) =>
      notifyBookingEvent(
        id,
        event,
        bookingId,
        index === 0 ? additionalInfo : { ...additionalInfo, skipWhatsApp: true }
      )
    )
  );
}

/**
 * Notifies all active and online technicians that a new booking is available to accept
 */
export async function notifyActiveTechniciansNewBooking(bookingId: string, additionalInfo?: any) {
  try {
    const { data: providers } = await supabaseAdmin
      .from('providers')
      .select('id, phone')
      .eq('status', 'active')
      .neq('is_online', false);

    if (!providers || providers.length === 0) return;

    const targetIds = new Set<string>();
    for (const provider of providers) {
      targetIds.add(provider.id);

      const cleanPhone = (provider.phone || '').replace(/\D/g, '');
      if (cleanPhone.length >= 10) {
        const last10 = cleanPhone.slice(-10);
        const { data: userRecord } = await supabaseAdmin
          .from('users')
          .select('id')
          .ilike('phone', `%${last10}%`)
          .maybeSingle();

        if (userRecord?.id) {
          targetIds.add(userRecord.id);
        }
      }
    }

    await Promise.allSettled(
      Array.from(targetIds).map((id) => notifyBookingEvent(id, 'NEW_JOB_AVAILABLE', bookingId, additionalInfo))
    );
  } catch (err) {
    console.warn('Error notifying active technicians of available booking:', err);
  }
}