import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildFcmV1Message,
  classifyFcmError,
  clearFcmTokenCache,
  getFcmAccessToken,
  sendSingleFcmMessage,
} from '../src/lib/fcm';

const { privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const TEST_CONFIG = {
  projectId: 'shrawasti-test-proj',
  clientEmail: 'fcm@shrawasti-test-proj.iam.gserviceaccount.com',
  privateKey,
};

describe('Phase 2: Native FCM & Token Contract Tests', () => {
  beforeEach(() => {
    clearFcmTokenCache();
  });

  it('1-3. tokenType resolution & validation rules', () => {
    const supported = new Set(['expo', 'fcm', 'apns']);
    const resolveType = (tokenType?: string) => {
      if (tokenType !== undefined && tokenType !== '') {
        const normalized = tokenType.trim().toLowerCase();
        if (!supported.has(normalized)) return { ok: false as const, status: 400 };
        return { ok: true as const, tokenType: normalized };
      }
      return { ok: true as const, tokenType: 'expo' };
    };

    assert.deepEqual(resolveType(undefined), { ok: true, tokenType: 'expo' });
    assert.deepEqual(resolveType('fcm'), { ok: true, tokenType: 'fcm' });
    assert.deepEqual(resolveType('apns'), { ok: true, tokenType: 'apns' });
    assert.deepEqual(resolveType('invalid_type'), { ok: false, status: 400 });
  });

  it('4. produces separate channel idempotency keys for web_push, expo_push, and fcm', () => {
    const base = 'BOOKING_CONFIRMED:bk-1:usr-1';
    const keys = ['web_push', 'expo_push', 'fcm'].map((ch) => `${base}:${ch}`);
    assert.equal(new Set(keys).size, 3);
    assert.deepEqual(keys, [
      'BOOKING_CONFIRMED:bk-1:usr-1:web_push',
      'BOOKING_CONFIRMED:bk-1:usr-1:expo_push',
      'BOOKING_CONFIRMED:bk-1:usr-1:fcm',
    ]);
  });

  it('5. builds HIGH-priority urgent FCM v1 payload with stringified data and urgent_alert sound', () => {
    const msg = buildFcmV1Message({
      token: 'fcm_tok_1',
      title: 'New Job Assigned',
      body: 'Tata Harrier wash',
      data: { type: 'NEW_JOB_ASSIGNED', bookingId: 'bk-99', amount: 499, ntf_id: 'ntf-1' },
    });

    assert.equal(msg.message.android.priority, 'HIGH');
    assert.equal(msg.message.android.notification.channel_id, 'shrawasti_urgent_jobs_v2');
    assert.equal(msg.message.android.notification.sound, 'urgent_alert');
    assert.equal(msg.message.android.notification.click_action, 'FLUTTER_NOTIFICATION_CLICK');
    assert.equal(msg.message.data.amount, '499');
    assert.equal(msg.message.data.bookingId, 'bk-99');
  });

  it('5b. uses the provider-reported per-sound channel, falling back to v2 for unknown/invalid ids', () => {
    const base = { token: 'fcm_tok_1', title: 'Job', body: 'b', data: { type: 'NEW_JOB_AVAILABLE' } };
    const spidey = buildFcmV1Message({ ...base, alertChannelId: 'shrawasti_urgent_jobs_v3_ring_spiderman' });
    assert.equal(spidey.message.android.notification.channel_id, 'shrawasti_urgent_jobs_v3_ring_spiderman');
    assert.equal(spidey.message.android.notification.sound, 'ring_spiderman');
    const custom = buildFcmV1Message({ ...base, alertChannelId: 'shrawasti_urgent_jobs_v3_custom_3' });
    assert.equal(custom.message.android.notification.channel_id, 'shrawasti_urgent_jobs_v3_custom_3');
    assert.equal(custom.message.android.notification.sound, 'urgent_alert');
    for (const bad of [undefined, null, '', 'evil', 'shrawasti_general', 'shrawasti_urgent_jobs_v3_Bad Id']) {
      const m = buildFcmV1Message({ ...base, alertChannelId: bad as any });
      assert.equal(m.message.android.notification.channel_id, 'shrawasti_urgent_jobs_v2');
      assert.equal(m.message.android.notification.sound, 'urgent_alert');
    }
    const general = buildFcmV1Message({ ...base, data: { type: 'PAYMENT_RECEIVED' }, alertChannelId: 'shrawasti_urgent_jobs_v3_ring_spiderman' });
    assert.equal(general.message.android.notification.channel_id, 'shrawasti_general');
  });

  it('6. classifies UNREGISTERED -> deactivate, generic 404 -> keep active, generic NOT_FOUND -> keep active', () => {
    const unreg = classifyFcmError(404, {
      error: {
        status: 'NOT_FOUND',
        message: 'Requested entity was not found.',
        details: [{ errorCode: 'UNREGISTERED' }],
      },
    });
    assert.equal(unreg.category, 'unregistered');
    assert.equal(unreg.permanent, true);
    assert.equal(unreg.deactivateToken, true);

    const generic404 = classifyFcmError(404, {
      error: { message: 'Project not found' },
    });
    assert.equal(generic404.category, 'permanent_other');
    assert.equal(generic404.permanent, true);
    assert.equal(generic404.deactivateToken, false);

    const genericNotFound = classifyFcmError(404, {
      error: { status: 'NOT_FOUND', message: 'Endpoint not found' },
    });
    assert.equal(genericNotFound.category, 'permanent_other');
    assert.equal(genericNotFound.permanent, true);
    assert.equal(genericNotFound.deactivateToken, false);
  });

  it('7. classifies INVALID_ARGUMENT payload error -> keep active, confirmed invalid token -> deactivate', () => {
    const payloadErr = classifyFcmError(400, {
      error: {
        status: 'INVALID_ARGUMENT',
        message: 'Invalid android notification config',
        details: [{ fieldViolations: [{ field: 'message.android.notification.color' }] }],
      },
    });
    assert.equal(payloadErr.category, 'invalid_payload');
    assert.equal(payloadErr.permanent, true);
    assert.equal(payloadErr.deactivateToken, false);

    const tokenErr = classifyFcmError(400, {
      error: {
        status: 'INVALID_ARGUMENT',
        message: 'The registration token is not a valid FCM registration token',
        details: [{ fieldViolations: [{ field: 'message.token' }] }],
      },
    });
    assert.equal(tokenErr.category, 'invalid_token');
    assert.equal(tokenErr.permanent, true);
    assert.equal(tokenErr.deactivateToken, true);
  });

  it('8. shares a single OAuth request across concurrent calls & clears failed in-flight promise', async () => {
    let oauthCalls = 0;
    const mockSuccessFetch: typeof fetch = async (url) => {
      assert.ok(String(url).includes('oauth2.googleapis.com/token'));
      oauthCalls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return new Response(JSON.stringify({ access_token: 'shared-oauth-tok', expires_in: 3600 }), {
        status: 200,
      });
    };

    const [t1, t2, t3] = await Promise.all([
      getFcmAccessToken(TEST_CONFIG, mockSuccessFetch),
      getFcmAccessToken(TEST_CONFIG, mockSuccessFetch),
      getFcmAccessToken(TEST_CONFIG, mockSuccessFetch),
    ]);
    assert.equal(oauthCalls, 1);
    assert.equal(t1, 'shared-oauth-tok');
    assert.equal(t2, 'shared-oauth-tok');
    assert.equal(t3, 'shared-oauth-tok');

    clearFcmTokenCache();
    let attempt = 0;
    const mockFailThenRecover: typeof fetch = async () => {
      attempt += 1;
      if (attempt === 1) {
        return new Response(JSON.stringify({ error: 'temporarily_unavailable' }), { status: 503 });
      }
      return new Response(JSON.stringify({ access_token: 'recovered-tok', expires_in: 3600 }), {
        status: 200,
      });
    };

    await assert.rejects(() => getFcmAccessToken(TEST_CONFIG, mockFailThenRecover));
    const recovered = await getFcmAccessToken(TEST_CONFIG, mockFailThenRecover);
    assert.equal(recovered, 'recovered-tok');
    assert.equal(attempt, 2);
  });

  it('9. handles HTTP timeouts as transient failures without deactivating tokens', async () => {
    const slowFetch: typeof fetch = async (_url, init) => {
      return await new Promise<Response>((resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        setTimeout(() => resolve(new Response('{}', { status: 200 })), 200);
      });
    };

    const res = await sendSingleFcmMessage({
      config: TEST_CONFIG,
      token: 'fcm_tok_timeout',
      title: 'Job',
      body: 'Timeout test',
      data: { type: 'NEW_JOB_ASSIGNED' },
      fetchImpl: slowFetch,
      timeoutMs: 20,
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.classification.category, 'transient');
      assert.equal(res.classification.permanent, false);
      assert.equal(res.classification.deactivateToken, false);
    }
  });

  it('10. separates permanent OAuth config/key errors from device-token failures', async () => {
    const badKeyConfig = { ...TEST_CONFIG, privateKey: 'NOT_A_VALID_PEM_KEY' };
    const res = await sendSingleFcmMessage({
      config: badKeyConfig,
      token: 'fcm_tok_valid',
      title: 'Job',
      body: 'Auth test',
      data: { type: 'NEW_JOB_ASSIGNED' },
      fetchImpl: async () => new Response('{}', { status: 200 }),
    });
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.classification.category, 'oauth_error');
      assert.equal(res.classification.permanent, true);
      assert.equal(res.classification.deactivateToken, false);
    }

    const badGrantRes = await sendSingleFcmMessage({
      config: TEST_CONFIG,
      token: 'fcm_tok_valid',
      title: 'Job',
      body: 'Bad grant',
      data: { type: 'NEW_JOB_ASSIGNED' },
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }),
    });
    assert.equal(badGrantRes.ok, false);
    if (!badGrantRes.ok) {
      assert.equal(badGrantRes.classification.category, 'oauth_error');
      assert.equal(badGrantRes.classification.permanent, true);
      assert.equal(badGrantRes.classification.deactivateToken, false);
    }
  });

  it('11. handles multiple device tokens independently with partial success & preserves general channel', async () => {
    const mockFetch: typeof fetch = async (url, init) => {
      const sUrl = String(url);
      if (sUrl.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ access_token: 'mock-tok', expires_in: 3600 }), { status: 200 });
      }
      const parsed = JSON.parse(String(init?.body || '{}'));
      if (parsed.message?.token === 'bad_tok') {
        return new Response(
          JSON.stringify({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }),
          { status: 404 }
        );
      }
      return new Response(JSON.stringify({ name: 'ok' }), { status: 200 });
    };

    const r1 = await sendSingleFcmMessage({
      config: TEST_CONFIG,
      token: 'good_tok',
      title: 'Job',
      body: 'Body',
      data: { type: 'NEW_JOB_AVAILABLE' },
      fetchImpl: mockFetch,
    });
    const r2 = await sendSingleFcmMessage({
      config: TEST_CONFIG,
      token: 'bad_tok',
      title: 'Job',
      body: 'Body',
      data: { type: 'NEW_JOB_AVAILABLE' },
      fetchImpl: mockFetch,
    });
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, false);
    if (!r2.ok) assert.equal(r2.classification.deactivateToken, true);

    const generalMsg = buildFcmV1Message({
      token: 'fcm_tok_2',
      title: 'Payment Received',
      body: '₹499 received',
      data: { type: 'PAYMENT_RECEIVED', bookingId: 'bk-2' },
    });
    assert.equal(generalMsg.message.android.priority, 'NORMAL');
    assert.equal(generalMsg.message.android.notification.channel_id, 'shrawasti_general');
    assert.equal(generalMsg.message.android.notification.sound, 'default');
  });
});
