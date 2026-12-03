import crypto from "crypto";
import { supabaseAdmin } from "./supabase";

// Configuration - read from environment
export const FAST2SMS_CONFIG = {
  API_KEY: process.env.FAST2SMS_API_KEY || "",
  WABA_ID: process.env.FAST2SMS_WABA_ID || "1593792026096959",
  PHONE_NUMBER_ID: process.env.FAST2SMS_PHONE_NUMBER_ID || "1341820212357676",
  TEMPLATE_ID: process.env.FAST2SMS_TEMPLATE_ID || "2228535738070252",
  MESSAGE_ID: process.env.FAST2SMS_MESSAGE_ID || "41414",
  SENDER_NUMBER: process.env.FAST2SMS_SENDER_NUMBER || "+919168143290",
};

// Configuration for booking confirmation WhatsApp template (keep OTP config separate)
export const FAST2SMS_BOOKING_CONFIG = {
  MESSAGE_ID: process.env.FAST2SMS_BOOKING_MESSAGE_ID || "49359",
  SENDER_NUMBER: process.env.FAST2SMS_BOOKING_SENDER_NUMBER || "+917350546567",
  PHONE_NUMBER_ID: process.env.FAST2SMS_BOOKING_PHONE_NUMBER_ID || "",
};

// Generate 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Store OTP in Supabase (works across serverless instances)
export async function storeOTP(phone: string, otp: string, ttlMinutes = 5): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

  const { error } = await supabaseAdmin
    .from("otp_codes")
    .upsert({
      phone,
      otp,
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    }, { onConflict: "phone" });

  if (error) {
    console.error("Error storing OTP:", error);
    throw new Error("Failed to store OTP");
  }
}

// Verify stored OTP from Supabase
export async function verifyOTP(phone: string, otp: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("otp_codes")
    .select("otp, expires_at")
    .eq("phone", phone)
    .single();

  if (error || !data) {
    return false;
  }

  const expiresAt = new Date(data.expires_at).getTime();
  if (Date.now() > expiresAt) {
    // Clean up expired OTP
    await supabaseAdmin.from("otp_codes").delete().eq("phone", phone);
    return false;
  }

  if (data.otp !== otp) {
    return false;
  }

  // Delete OTP after successful verification
  await supabaseAdmin.from("otp_codes").delete().eq("phone", phone);
  return true;
}

// Fast2SMS WhatsApp API - using template-based messaging
export async function sendWhatsAppOTP(phoneNumber: string, otp: string): Promise<{ success: boolean; message: string }> {
  try {
    // DEBUG: Log config values (masked for security)
    console.log('Fast2SMS Config (masked):', {
      API_KEY: FAST2SMS_CONFIG.API_KEY ? `${FAST2SMS_CONFIG.API_KEY.slice(0, 4)}...${FAST2SMS_CONFIG.API_KEY.slice(-4)}` : 'NOT SET',
      WABA_ID: FAST2SMS_CONFIG.WABA_ID,
      PHONE_NUMBER_ID: FAST2SMS_CONFIG.PHONE_NUMBER_ID,
      TEMPLATE_ID: FAST2SMS_CONFIG.TEMPLATE_ID,
      MESSAGE_ID: FAST2SMS_CONFIG.MESSAGE_ID,
      SENDER_NUMBER: FAST2SMS_CONFIG.SENDER_NUMBER,
    });

    // Format phone number - 10-digit Indian number without +91 prefix
    let formattedPhone = phoneNumber.replace(/^\+91/, '').replace(/\D/g, '');

    // Ensure exactly 10 digits
    if (formattedPhone.length !== 10) {
      formattedPhone = formattedPhone.replace(/\D/g, '');
      if (formattedPhone.length > 10) {
        formattedPhone = formattedPhone.slice(-10);
      }
    }

    // Use Fast2SMS WhatsApp Business API endpoint (GET request)
    const url = new URL('https://www.fast2sms.com/dev/whatsapp');

    // Build query parameters
    // Use MESSAGE_ID (not TEMPLATE_ID) - this is the numeric ID like 41414
    // Template content: {{1}} is your verification code. For your security, do not share this code.
    const messageId = FAST2SMS_CONFIG.MESSAGE_ID;
    url.searchParams.append('message_id', messageId);
    url.searchParams.append('phone_number_id', FAST2SMS_CONFIG.PHONE_NUMBER_ID);
    url.searchParams.append('numbers', formattedPhone);
    // Pass OTP as template variable for {{1}} placeholder
    url.searchParams.append('variables_values', otp);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': FAST2SMS_CONFIG.API_KEY,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();
    console.log('Fast2SMS WhatsApp response:', JSON.stringify(result, null, 2));

    // Check for successful response
    // Fast2SMS returns { return: true, message: ["Message sent successfully"] }
    // or { status: true, message: "Message sent successfully" }
    const isSuccess = result.return === true || result.status === true;
    if (isSuccess) {
      return {
        success: true,
        message: 'OTP sent via WhatsApp',
      };
    }

    // Handle error responses
    // Error codes: 413=API disabled, 424=invalid template, 425=template not approved
    const errorMsg = Array.isArray(result.message) ? result.message.join(', ') : (result.message || 'Failed to send WhatsApp OTP');
    const errorCode = (result as any).error_code;

    // Provide specific guidance based on error code
    if (errorCode === 413) {
      return {
        success: false,
        message: 'Fast2SMS API access disabled. Contact support. Enable Quick API Access in dashboard.',
      };
    }
    if (errorCode === 424 || errorCode === 425) {
      return {
        success: false,
        message: 'Invalid or unapproved template. Verify template ID and approval status.',
      };
    }
    if (errorCode === 996) {
      return {
        success: false,
        message: 'KYC required. Complete KYC in Fast2SMS account.',
      };
    }

    return {
      success: false,
      message: `${errorMsg} (Code: ${errorCode || 'unknown'})`,
    };
  } catch (error: any) {
    console.error('Fast2SMS WhatsApp error:', error);
    return {
      success: false,
      message: error.message || 'Failed to send WhatsApp OTP',
    };
  }
}

function formatIndianPhone10(phoneNumber: string): string {
  const digits = String(phoneNumber || "").replace(/\D/g, "");
  if (digits.length < 10) return "";
  return digits.slice(-10);
}

function sanitizeTemplateVar(value: string | null | undefined, fallback: string, maxLen = 120): string {
  const cleaned = String(value || "")
    .replace(/\|/g, ",")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

/**
 * Read runtime WhatsApp booking notification flag & template message_id from app_settings.
 */
export async function getBookingWhatsAppSettings(): Promise<{
  enabled: boolean;
  messageId: string;
}> {
  const defaultMessageId = FAST2SMS_BOOKING_CONFIG.MESSAGE_ID;
  try {
    const { data, error } = await supabaseAdmin
      .from('app_settings')
      .select('key, value')
      .in('key', ['whatsapp_booking_enabled', 'whatsapp_booking_message_id']);

    if (error || !data) {
      return { enabled: true, messageId: defaultMessageId };
    }

    const byKey = new Map<string, unknown>(data.map((row: any) => [row.key, row.value]));
    const rawEnabled = byKey.get('whatsapp_booking_enabled');
    const rawMessageId = byKey.get('whatsapp_booking_message_id');

    const enabled = rawEnabled === undefined || rawEnabled === null ? true : Boolean(rawEnabled);
    const messageId =
      typeof rawMessageId === 'string' && rawMessageId.trim()
        ? rawMessageId.trim()
        : defaultMessageId;

    return { enabled, messageId };
  } catch {
    return { enabled: true, messageId: defaultMessageId };
  }
}

/**
 * Send new booking confirmation via Fast2SMS WhatsApp template `booking` (default message_id=49359, sender=+917350546567).
 * Template variables: {{name}} | {{time}} | {{location}}
 */
export async function sendWhatsAppBookingConfirmation(params: {
  phoneNumber: string;
  customerName?: string | null;
  scheduleTime?: string | null;
  location?: string | null;
}): Promise<{ success: boolean; message: string }> {
  try {
    const settings = await getBookingWhatsAppSettings();
    if (!settings.enabled) {
      console.log('[Fast2SMS Booking] Disabled via admin settings; skipping WhatsApp notification.');
      return { success: false, message: 'WhatsApp booking notifications disabled in admin settings' };
    }

    if (!FAST2SMS_CONFIG.API_KEY) {
      console.warn('[Fast2SMS Booking] FAST2SMS_API_KEY is not configured; skipping WhatsApp notification.');
      return { success: false, message: 'FAST2SMS_API_KEY not configured' };
    }

    const formattedPhone = formatIndianPhone10(params.phoneNumber);
    if (!formattedPhone) {
      console.warn('[Fast2SMS Booking] Invalid customer phone number; skipping WhatsApp notification.');
      return { success: false, message: 'Invalid phone number' };
    }

    const nameVar = sanitizeTemplateVar(params.customerName, 'Customer', 60);
    const timeVar = sanitizeTemplateVar(params.scheduleTime, 'Scheduled slot', 80);
    const locationVar = sanitizeTemplateVar(params.location, 'Your saved address', 140);
    const variablesValues = `${nameVar}|${timeVar}|${locationVar}`;

    const url = new URL('https://www.fast2sms.com/dev/whatsapp');
    url.searchParams.append('message_id', settings.messageId);
    if (FAST2SMS_BOOKING_CONFIG.PHONE_NUMBER_ID) {
      url.searchParams.append('phone_number_id', FAST2SMS_BOOKING_CONFIG.PHONE_NUMBER_ID);
    }
    url.searchParams.append('numbers', formattedPhone);
    url.searchParams.append('variables_values', variablesValues);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Authorization': FAST2SMS_CONFIG.API_KEY,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();
    const isSuccess = result?.return === true || result?.status === true;
    if (isSuccess) {
      console.log(`[Fast2SMS Booking] WhatsApp confirmation sent (message_id=${FAST2SMS_BOOKING_CONFIG.MESSAGE_ID})`);
      return { success: true, message: 'Booking confirmation sent via WhatsApp' };
    }

    const errorMsg = Array.isArray(result?.message)
      ? result.message.join(', ')
      : (result?.message || 'Failed to send booking WhatsApp message');
    console.warn('[Fast2SMS Booking] API returned failure:', errorMsg, 'code:', result?.error_code);
    return {
      success: false,
      message: `${errorMsg} (Code: ${result?.error_code || 'unknown'})`,
    };
  } catch (error: any) {
    console.warn('[Fast2SMS Booking] Error sending WhatsApp confirmation:', error?.message || error);
    return {
      success: false,
      message: error?.message || 'Failed to send booking WhatsApp message',
    };
  }
}


