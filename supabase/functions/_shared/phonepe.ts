import { createHash } from "https://deno.land/std@0.208.0/crypto/mod.ts";
import { encodeBase64 } from "https://deno.land/std@0.208.0/encoding/base64.ts";

export async function initiatePhonePePayment(bookingId: string, amount: number, patientId: string) {
    const merchantId = Deno.env.get("PHONEPE_MERCHANT_ID");
    const saltKey = Deno.env.get("PHONEPE_SALT_KEY");
    const saltIndex = Deno.env.get("PHONEPE_SALT_INDEX") || "1";
    const callbackUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/webhook-phonepe`;
    const platformUrl = Deno.env.get("PLATFORM_URL");

    if (!merchantId || !saltKey || !platformUrl) {
        throw new Error("PhonePe service not fully configured (MERCHANT_ID, SALT_KEY, or PLATFORM_URL missing)");
    }

    const payload = {
        merchantId,
        merchantTransactionId: bookingId,
        merchantUserId: patientId,
        amount: amount * 100, // PhonePe expects paise
        redirectUrl: `${platformUrl}/booking-confirmation?id=${bookingId}`,
        redirectMode: "REDIRECT",
        callbackUrl,
        paymentInstrument: {
            type: "PAY_PAGE"
        }
    };

    const base64Payload = encodeBase64(JSON.stringify(payload));
    const stringToHash = base64Payload + "/pg/v1/pay" + saltKey;

    // Manual SHA256 calc for Deno
    const data = new TextEncoder().encode(stringToHash);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const checksum = hashArray.map(b => b.toString(16).padStart(2, '0')).join('') + "###" + saltIndex;

    const res = await fetch("https://api.phonepe.com/apis/hermes/pg/v1/pay", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-VERIFY": checksum
        },
        body: JSON.stringify({ request: base64Payload })
    });

    const result = await res.json();
    return result.data?.instrumentResponse?.redirectInfo?.url || `https://api.phonepe.com/mock/pay?order=${bookingId}`;
}
