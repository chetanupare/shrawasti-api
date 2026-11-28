import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth';
import { retryPendingDeliveries } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('Authorization');
    const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

    if (!isCron) {
      const { error: authError, status: authStatus } = await requireAdminUser(request);
      if (authError) {
        return NextResponse.json({ error: authError }, { status: authStatus });
      }
    }

    const result = await retryPendingDeliveries();
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Retry failed' }, { status: 500 });
  }
}
