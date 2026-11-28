// @ts-ignore
import { Pool } from 'pg';
import { supabaseAdmin } from '@/lib/supabase';

const dbUrl = process.env.DATABASE_URL || "";

if (!dbUrl) {
  console.warn("DATABASE_URL environment variable is not set. Direct PostgreSQL queries will fail.");
}

const globalForPg = globalThis as unknown as { __shrawastiPgPool?: Pool };

export const pool =
  globalForPg.__shrawastiPgPool ??
  new Pool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false },
    max: 1,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    allowExitOnIdle: true,
  });

if (!globalForPg.__shrawastiPgPool) {
  globalForPg.__shrawastiPgPool = pool;
}

export async function queryProviderByPhoneOrId(providerIdOrPhone: string) {
  if (!providerIdOrPhone) return null;

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(providerIdOrPhone);
  const cleanDigits = providerIdOrPhone.replace(/\D/g, '');
  const last10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;

  // 1. Direct PG Pool lookup using POSIX regex [^0-9]
  try {
    if (isUuid) {
      const res = await pool.query('SELECT * FROM public.providers WHERE id = $1 LIMIT 1', [providerIdOrPhone]);
      if (res.rows[0]) return res.rows[0];
    }

    if (last10.length === 10) {
      const res = await pool.query(
        `SELECT * FROM public.providers WHERE regexp_replace(phone, '[^0-9]', '', 'g') LIKE $1 LIMIT 1`,
        [`%${last10}%`]
      );
      if (res.rows[0]) return res.rows[0];
    }
  } catch (err: any) {
    console.warn('[queryProviderByPhoneOrId Pool Error]:', err?.message || err);
  }

  // 2. Supabase admin client fallback with .in() array and .ilike()
  try {
    if (isUuid) {
      const { data } = await supabaseAdmin.from('providers').select('*').eq('id', providerIdOrPhone).maybeSingle();
      if (data) return data;
    }

    if (last10.length === 10) {
      const p1 = `+91 ${last10.slice(0, 5)} ${last10.slice(5)}`;
      const p2 = `+91${last10}`;
      const p3 = `+91 ${last10}`;
      const p4 = last10;

      // Try exact array match
      const { data: inData } = await supabaseAdmin
        .from('providers')
        .select('*')
        .in('phone', [p1, p2, p3, p4])
        .maybeSingle();
      if (inData) return inData;

      // Try substring match on last 5 digits
      const last5 = last10.slice(-5);
      const { data: ilikeData } = await supabaseAdmin
        .from('providers')
        .select('*')
        .ilike('phone', `%${last5}%`)
        .maybeSingle();
      if (ilikeData) return ilikeData;
    }
  } catch (err: any) {
    console.warn('[queryProviderByPhoneOrId Supabase Error]:', err?.message || err);
  }

  return null;
}
