import crypto from 'crypto';

export interface FcmConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export type FcmErrorCategory =
  | 'oauth_error'
  | 'unregistered'
  | 'invalid_token'
  | 'invalid_payload'
  | 'transient'
  | 'permanent_other';

export interface FcmErrorClassification {
  category: FcmErrorCategory;
  permanent: boolean;
  deactivateToken: boolean;
  reason: string;
}

export class FcmOAuthError extends Error {
  constructor(
    message: string,
    public readonly permanent: boolean
  ) {
    super(message);
    this.name = 'FcmOAuthError';
  }
}

interface CachedAccessToken {
  token: string;
  expiresAtMs: number;
  cacheKey: string;
}

let cachedToken: CachedAccessToken | null = null;
let inFlightOAuth: { cacheKey: string; promise: Promise<string> } | null = null;

export const FCM_HTTP_TIMEOUT_MS = 10_000;

export function clearFcmTokenCache(): void {
  cachedToken = null;
  inFlightOAuth = null;
}

export function getFcmConfigFromEnv(): FcmConfig | null {
  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
  if (!projectId || !clientEmail || !rawPrivateKey) return null;

  return {
    projectId,
    clientEmail,
    privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
  timeoutMs = FCM_HTTP_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`HTTP request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      fetchImpl(url, { ...init, signal: controller.signal }),
      timeoutPromise,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getFcmAccessToken(
  config: FcmConfig,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = FCM_HTTP_TIMEOUT_MS
): Promise<string> {
  const cacheKey = `${config.projectId}:${config.clientEmail}`;
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    Date.now() < cachedToken.expiresAtMs - 60_000
  ) {
    return cachedToken.token;
  }

  if (inFlightOAuth && inFlightOAuth.cacheKey === cacheKey) {
    return inFlightOAuth.promise;
  }

  const promise = (async () => {
    let assertion: string;
    try {
      const nowSec = Math.floor(Date.now() / 1000);
      const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
      const claimSet = base64UrlEncode(
        JSON.stringify({
          iss: config.clientEmail,
          scope: 'https://www.googleapis.com/auth/firebase.messaging',
          aud: 'https://oauth2.googleapis.com/token',
          iat: nowSec,
          exp: nowSec + 3600,
        })
      );

      const signingInput = `${header}.${claimSet}`;
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(signingInput);
      const signature = base64UrlEncode(signer.sign(config.privateKey));
      assertion = `${signingInput}.${signature}`;
    } catch (err: any) {
      throw new FcmOAuthError(
        `OAuth2 JWT signing failed (check FIREBASE_PRIVATE_KEY): ${err?.message || 'Invalid key'}`,
        true
      );
    }

    let res: Response;
    try {
      res = await fetchWithTimeout(
        'https://oauth2.googleapis.com/token',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            assertion,
          }).toString(),
        },
        fetchImpl,
        timeoutMs
      );
    } catch (err: any) {
      throw new FcmOAuthError(
        `OAuth2 network/timeout failure: ${err?.message || 'Request failed'}`,
        false
      );
    }

    if (!res.ok) {
      const isTransient = res.status === 429 || res.status === 500 || res.status === 503;
      const errBody = await res.json().catch(() => ({} as any));
      const oauthCode = String(errBody?.error || '');
      const oauthDesc = String(errBody?.error_description || '');
      throw new FcmOAuthError(
        `OAuth2 token request failed (${res.status}${oauthCode ? ` ${oauthCode}` : ''})${oauthDesc ? `: ${oauthDesc}` : ''}`,
        !isTransient
      );
    }

    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) {
      throw new FcmOAuthError('OAuth2 token response missing access_token', false);
    }

    const expiresInMs = Math.max(120, Number(json.expires_in || 3600)) * 1000;
    cachedToken = {
      token: json.access_token,
      expiresAtMs: Date.now() + expiresInMs,
      cacheKey,
    };
    return json.access_token;
  })();

  inFlightOAuth = { cacheKey, promise };
  try {
    return await promise;
  } finally {
    if (inFlightOAuth?.promise === promise) {
      inFlightOAuth = null;
    }
  }
}

export function classifyFcmError(
  statusCode: number,
  responseBody: any
): FcmErrorClassification {
  if (statusCode === 429 || statusCode === 500 || statusCode === 503) {
    return {
      category: 'transient',
      permanent: false,
      deactivateToken: false,
      reason: `FCM transient HTTP ${statusCode}`,
    };
  }

  const errObj = responseBody?.error || {};
  const status = String(errObj.status || '').toUpperCase();
  const message = String(errObj.message || '');
  const details = Array.isArray(errObj.details) ? errObj.details : [];

  const fcmErrorCodes = details
    .map((d: any) => String(d?.errorCode || '').toUpperCase())
    .filter(Boolean);

  // Deactivate only when Firebase explicitly confirms UNREGISTERED in error details
  if (fcmErrorCodes.includes('UNREGISTERED')) {
    return {
      category: 'unregistered',
      permanent: true,
      deactivateToken: true,
      reason: message || 'UNREGISTERED',
    };
  }

  if (status === 'INVALID_ARGUMENT' || fcmErrorCodes.includes('INVALID_ARGUMENT') || statusCode === 400) {
    const fieldViolations = details.flatMap((d: any) =>
      Array.isArray(d?.fieldViolations) ? d.fieldViolations : []
    );
    const hasTokenViolation = fieldViolations.some(
      (v: any) => String(v?.field || '') === 'message.token'
    );
    const explicitInvalidTokenMsg =
      /not a valid fcm registration token|invalid registration token/i.test(message);

    if (hasTokenViolation || explicitInvalidTokenMsg) {
      return {
        category: 'invalid_token',
        permanent: true,
        deactivateToken: true,
        reason: message || 'Invalid FCM registration token',
      };
    }

    return {
      category: 'invalid_payload',
      permanent: true,
      deactivateToken: false,
      reason: message || 'FCM invalid payload/configuration',
    };
  }

  // Generic HTTP 404 or NOT_FOUND (e.g. wrong project ID) must NOT deactivate tokens
  return {
    category: 'permanent_other',
    permanent: true,
    deactivateToken: false,
    reason: message || `FCM HTTP ${statusCode} (${status || 'ERROR'})`,
  };
}

export const LEGACY_URGENT_CHANNEL_ID = 'shrawasti_urgent_jobs_v2';
export const URGENT_CHANNEL_PREFIX = 'shrawasti_urgent_jobs_v3_';
const URGENT_SOUND_IDS = new Set(['urgent_alert', 'ring_spiderman', 'ring_sad_violin', 'ring_dun_dun_dun']);

/**
 * Validates a provider-reported alert channel id. Returns null for anything that is not a
 * per-sound urgent channel created by the provider app, so devices fall back to the legacy channel.
 */
export function sanitizeAlertChannelId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const id = raw.trim();
  if (!id.startsWith(URGENT_CHANNEL_PREFIX)) return null;
  if (!/^[a-z0-9_]{1,100}$/.test(id)) return null;
  return id;
}

function soundForChannel(channelId: string | null): string {
  if (!channelId) return 'urgent_alert';
  const soundId = channelId.slice(URGENT_CHANNEL_PREFIX.length);
  return URGENT_SOUND_IDS.has(soundId) ? soundId : 'urgent_alert';
}

export function buildFcmV1Message(params: {
  token: string;
  title: string;
  body: string;
  data: Record<string, any>;
  alertChannelId?: string | null;
}) {
  const eventType = String(params.data?.type || '').toUpperCase();
  const isUrgent =
    eventType === 'NEW_JOB_AVAILABLE' || eventType === 'NEW_JOB_ASSIGNED';
  const reportedChannel = isUrgent ? sanitizeAlertChannelId(params.alertChannelId) : null;

  const stringData: Record<string, string> = {};
  for (const [k, v] of Object.entries(params.data || {})) {
    if (v === undefined || v === null) continue;
    stringData[k] = typeof v === 'string' ? v : JSON.stringify(v);
  }
  stringData.title = params.title;
  stringData.body = params.body;
  if (eventType) stringData.type = eventType;

  return {
    message: {
      token: params.token,
      notification: {
        title: params.title,
        body: params.body,
      },
      android: {
        priority: isUrgent ? 'HIGH' : 'NORMAL',
        notification: {
          channel_id: isUrgent ? reportedChannel || LEGACY_URGENT_CHANNEL_ID : 'shrawasti_general',
          sound: isUrgent ? soundForChannel(reportedChannel) : 'default',
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
        },
      },
      data: stringData,
    },
  };
}

export async function sendSingleFcmMessage(params: {
  config: FcmConfig;
  token: string;
  title: string;
  body: string;
  data: Record<string, any>;
  alertChannelId?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{ ok: true } | { ok: false; classification: FcmErrorClassification }> {
  const fetchImpl = params.fetchImpl || fetch;
  const timeoutMs = params.timeoutMs ?? FCM_HTTP_TIMEOUT_MS;

  let accessToken: string;
  try {
    accessToken = await getFcmAccessToken(params.config, fetchImpl, timeoutMs);
  } catch (err: any) {
    if (err instanceof FcmOAuthError) {
      return {
        ok: false,
        classification: {
          category: err.permanent ? 'oauth_error' : 'transient',
          permanent: err.permanent,
          deactivateToken: false,
          reason: err.message,
        },
      };
    }
    return {
      ok: false,
      classification: {
        category: 'oauth_error',
        permanent: true,
        deactivateToken: false,
        reason: err?.message || 'OAuth authentication failed',
      },
    };
  }

  try {
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
      params.config.projectId
    )}/messages:send`;

    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(
          buildFcmV1Message({
            token: params.token,
            title: params.title,
            body: params.body,
            data: params.data,
            alertChannelId: params.alertChannelId,
          })
        ),
      },
      fetchImpl,
      timeoutMs
    );

    if (res.ok) return { ok: true };

    const body = await res.json().catch(() => ({}));
    return {
      ok: false,
      classification: classifyFcmError(res.status, body),
    };
  } catch (err: any) {
    return {
      ok: false,
      classification: {
        category: 'transient',
        permanent: false,
        deactivateToken: false,
        reason: err?.message || 'FCM network/timeout error',
      },
    };
  }
}
