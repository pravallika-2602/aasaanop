import { jwtVerify } from "npm:jose@5";
import { createClient } from "jsr:@supabase/supabase-js@2";

export async function verifyUser(req: Request) {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return null;

    const token = authHeader.replace("Bearer ", "");
    const secret = new TextEncoder().encode(Deno.env.get("JWT_SECRET") || "");

    try {
        // Try manual verification first (handles our custom OTP JWTs)
        const { payload } = await jwtVerify(token, secret);

        // Return a normalized user object
        return {
            id: payload.sub as string || (payload as any).patient_id || (payload as any).doctor_id || (payload as any).staff_id,
            role: payload.role as string,
            metadata: payload.user_metadata as any || payload,
            isServiceRole: payload.role === 'service_role' || payload.aud === 'service_role'
        };
    } catch (err) {
        console.warn("Manual JWT verification failed, trying Supabase Auth:", err.message);

        // Fallback to Supabase Auth (handles native Email/2FA sessions)
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            // Check if it's the Service Role key itself
            if (token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
                return { id: 'service_role', role: 'service_role', metadata: {}, isServiceRole: true };
            }
            return null;
        }

        return {
            id: user.id,
            role: user.app_metadata?.role || user.user_metadata?.role || 'authenticated',
            metadata: user.user_metadata,
            isServiceRole: false
        };
    }
}
