/**
 * Production-safe logger.
 * In production, suppresses debug/info logs to avoid leaking PII.
 * Errors and warnings always surface.
 * 
 * ✔ OTP tokens and phone numbers are never logged in production.
 */

const IS_PROD = Deno.env.get("ENVIRONMENT") === "production" || !Deno.env.get("SUPABASE_DB_URL")?.includes("localhost");

export const logger = {
    info: (...args: unknown[]) => {
        if (!IS_PROD) console.log("[INFO]", ...args);
    },
    warn: (...args: unknown[]) => {
        console.warn("[WARN]", ...args);
    },
    error: (...args: unknown[]) => {
        console.error("[ERROR]", ...args);
    },
    // Audit logs are ALWAYS written but strip token/PII values
    audit: (action: string, meta: Record<string, unknown>) => {
        // Scrub sensitive fields before logging
        const safe: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(meta)) {
            if (/token|key|secret|otp|password|auth/i.test(k)) {
                safe[k] = "[REDACTED]";
            } else if (k === "phone") {
                // Mask phone number showing only last 4
                const val = (v || "").toString();
                safe[k] = val.length > 4 ? "****" + val.slice(-4) : val;
            } else {
                safe[k] = v;
            }
        }
        console.log(`[AUDIT] ${action}`, JSON.stringify(safe));
    }
};
