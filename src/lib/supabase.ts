import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("Supabase credentials missing. Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in environment variables.");
}

// Fallback dummy values during static compilation (next build) to prevent module load crashes
const targetUrl = supabaseUrl || "https://placeholder.supabase.co";
const targetAnonKey = supabaseAnonKey || "placeholder";

const isBrowser = typeof window !== "undefined";

// Client for standard operations (persist session in browser so dashboard survives page refresh)
export const supabase = createClient(targetUrl, targetAnonKey, {
  auth: {
    persistSession: isBrowser,
    autoRefreshToken: isBrowser,
    detectSessionInUrl: isBrowser,
  },
});

const isValidServiceKey =
  supabaseServiceRoleKey &&
  !supabaseServiceRoleKey.includes("your_") &&
  supabaseServiceRoleKey.trim().length > 20;

if (!isValidServiceKey && typeof window === "undefined") {
  const env = process.env.NODE_ENV;
  if (env === 'production') {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required in production but not configured properly.");
  }
  console.warn(
    "SUPABASE_SERVICE_ROLE_KEY is not configured or is a placeholder. " +
    "Admin operations (OTP storage, user creation, etc.) will fail. " +
    "Set SUPABASE_SERVICE_ROLE_KEY in environment variables."
  );
}

// Admin client for backend operations
export const supabaseAdmin = isValidServiceKey
  ? createClient(targetUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : supabase;


