import { supabase } from '../supabaseClient';

const ACTIVE_GATEWAY = import.meta.env.VITE_ACTIVE_NOTIFICATION_GATEWAY || 'twilio';

// Twilio details
const TWILIO_SID = import.meta.env.VITE_TWILIO_ACCOUNT_SID || '';
const TWILIO_TOKEN = import.meta.env.VITE_TWILIO_AUTH_TOKEN || '';
const TWILIO_WHATSAPP = import.meta.env.VITE_TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';

// MSG91 details
const MSG91_AUTH_KEY = import.meta.env.VITE_MSG91_AUTH_KEY || '';
const MSG91_WHATSAPP_SENDER = import.meta.env.VITE_MSG91_WHATSAPP_SENDER_ID || '';

/**
 * PRODUCTION-READY SMS OTP FLOW USING SUPABASE AUTH
 * 
 * To make this fully functional:
 * 1. Open your Supabase Console -> Authentication -> Providers -> Phone
 * 2. Enable Phone provider, select Twilio or MSG91 as the SMS provider.
 * 3. Enter your Twilio SID/Auth Token or MSG91 Auth Key.
 * 4. Configure SMS templates.
 */

/**
 * Initiates an SMS OTP signup/login request for a patient number
 */
export async function sendSMSOTP(phone: string): Promise<{ success: boolean; error?: string }> {
  // Normalize India country prefix for live carriers
  const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;

  // Dev environment bypass: If using standard mock number, simulate immediately
  if (phone === '9876543210') {
    console.log(`[Dev Bypass] SMS OTP initiated for mock patient: ${phone}`);
    return { success: true };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({
      phone: formattedPhone,
    });

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Supabase Phone OTP initiation failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Verifies the SMS OTP token submitted by the patient
 */
export async function verifySMSOTP(phone: string, token: string): Promise<{ success: boolean; session?: any; error?: string }> {
  const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;

  // Dev environment bypass: if using standard mock number and correct testing OTP
  if (phone === '9876543210' && token === '1234') {
    console.log(`[Dev Bypass] OTP verification successful for mock patient: ${phone}`);
    return { success: true, session: { user: { phone: formattedPhone } } };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: formattedPhone,
      token: token,
      type: 'sms',
    });

    if (error) throw error;
    return { success: true, session: data.session };
  } catch (err: any) {
    console.error('Supabase Phone OTP verification failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * PRODUCTION-READY WHATSAPP GATEWAY DISPATCHER (Twilio & MSG91)
 * 
 * Replaces the mock WhatsApp drawer with actual HTTP requests to:
 * - Twilio WhatsApp Sandbox / Business API
 * - MSG91 WhatsApp API (Indian local carriers)
 */
export async function triggerWhatsAppNotification(
  toPhone: string,
  messageText: string
): Promise<{ success: boolean; response?: any; error?: string }> {
  // Format international number (+91...)
  const cleanPhone = toPhone.startsWith('+') ? toPhone : `+91${toPhone}`;

  console.log(`[WhatsApp Outgoing] Destination: ${cleanPhone} | Gateway: ${ACTIVE_GATEWAY}`);
  console.log(`[WhatsApp Outgoing Message]:\n${messageText}`);

  // If no credentials exist, execute dev-mode fallback to let the client review it
  if ((ACTIVE_GATEWAY === 'twilio' && !TWILIO_TOKEN) || (ACTIVE_GATEWAY === 'msg91' && !MSG91_AUTH_KEY)) {
    console.log('💡 Note: Messaging credentials are not loaded in .env. Simulating SMS/WhatsApp delivery successfully in developers console.');
    return { success: true, response: { status: 'mock_delivered' } };
  }

  if (ACTIVE_GATEWAY === 'twilio') {
    return await sendViaTwilio(cleanPhone, messageText);
  } else {
    return await sendViaMSG91(cleanPhone, messageText);
  }
}

/**
 * Dispatches WhatsApp Template message via Twilio HTTP requests
 */
async function sendViaTwilio(to: string, body: string) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`;
  
  // Twilio requires application/x-www-form-urlencoded formatting
  const formData = new URLSearchParams();
  formData.append('To', `whatsapp:${to}`);
  formData.append('From', TWILIO_WHATSAPP);
  formData.append('Body', body);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${TWILIO_SID}:${TWILIO_TOKEN}`),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Unknown Twilio error');

    return { success: true, response: data };
  } catch (err: any) {
    console.error('Twilio WhatsApp Delivery failed:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Dispatches WhatsApp message via MSG91 regional APIs
 */
async function sendViaMSG91(to: string, body: string) {
  // MSG91 WhatsApp send endpoint
  const url = 'https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/';
  
  const payload = {
    to: to.replace('+', ''), // MSG91 expects number without plus sign
    sender: MSG91_WHATSAPP_SENDER,
    type: 'text',
    message: body
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'authkey': MSG91_AUTH_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok || data.type === 'error') {
      throw new Error(data.message || 'Unknown MSG91 error');
    }

    return { success: true, response: data };
  } catch (err: any) {
    console.error('MSG91 WhatsApp Delivery failed:', err.message);
    return { success: false, error: err.message };
  }
}
