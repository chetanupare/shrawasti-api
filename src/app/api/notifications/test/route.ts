import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth';
import { sendToUser } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const { error: authError, status: authStatus, user } = await requireAuthenticatedUser(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || 'Authentication required' }, { status: authStatus || 401 });
    }

    const body = await request.json().catch(() => ({}));
    const delaySeconds = Math.min(30, Math.max(1, Number(body.delaySeconds) || 3));
    const role = body.role === 'provider' ? 'provider' : 'customer';

    // Wait for the requested delay so the user has time to lock their phone or close the app
    await new Promise((resolve) => setTimeout(resolve, delaySeconds * 1000));

    const isProvider = role === 'provider';
    const title = isProvider ? '🚨 Shrawasti: New Job Available (Test)' : '🔔 Shrawasti: Technician Dispatched (Test)';
    const message = isProvider
      ? 'Doorstep wash requested for Hyundai Creta. Tap to view and accept.'
      : 'Technician Saurabh is on the way to your doorstep!';

    const result = await sendToUser({
      userId: user.id,
      title,
      body: message,
      type: 'order',
      actionUrl: isProvider ? '/provider/dashboard?auto_sound=1' : '/bookings/latest?auto_sound=1',
      data: {
        type: isProvider ? 'NEW_JOB_AVAILABLE' : 'TECHNICIAN_ASSIGNED',
        isTest: true,
      },
    });

    return NextResponse.json({
      success: true,
      result,
      message: `Test push sent with high urgency after ${delaySeconds}s delay.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to send test push' }, { status: 500 });
  }
}
