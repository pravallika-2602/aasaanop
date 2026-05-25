import { supabase } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";


interface Login2FABody {
    email: string;
    password: string;
    token2fa?: string;
    expectedRole: string;
}

const ROLE_TOKEN_KEYS = ["auth_token", "doctor_token", "hospital_token", "clinic_token", "admin_token"] as const;

export const authService = {
    async getSession() {
        const result = await supabase.auth.getSession();
        const session = result.data?.session;

        // If SDK has a full session with populated app_metadata, use it
        if (session?.user?.app_metadata && Object.keys(session.user.app_metadata).length > 0) {
            return result;
        }

        // SDK session is empty/anon (happens with custom JWTs that have no refresh_token).
        // Try to reconstruct the session from whichever role token exists in localStorage.
        const roleTokenKeys = ["clinic_token", "hospital_token", "doctor_token", "admin_token"];
        for (const key of roleTokenKeys) {
            const payload = this.parseLocalToken(key);
            if (!payload) continue;
            const appMeta = (payload.app_metadata ?? {}) as Record<string, unknown>;
            const userMeta = (payload.user_metadata ?? {}) as Record<string, unknown>;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return {
                data: {
                    session: {
                        access_token: localStorage.getItem(key) ?? "",
                        refresh_token: "",
                        expires_in: 0,
                        token_type: "bearer",
                        user: {
                            id: payload.sub as string,
                            app_metadata: appMeta,
                            user_metadata: userMeta,
                            email: payload.email as string | undefined,
                            phone: payload.phone as string | undefined,
                            aud: "authenticated",
                            created_at: "",
                        },
                    },
                },
                error: null,
            } as any;
        }

        return result;
    },

    async refreshSession() {
        return supabase.auth.refreshSession();
    },

    async signOut() {
        return supabase.auth.signOut();
    },

    clearRoleTokens(keepTokenKey?: string) {
        ROLE_TOKEN_KEYS.forEach((key) => {
            if (!keepTokenKey || key !== keepTokenKey) {
                localStorage.removeItem(key);
            }
        });
    },

    onAuthStateChange(callback: (event: string, session: Session | null) => void) {
        return supabase.auth.onAuthStateChange(callback);
    },

    async getUser() {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    },

    async sendOTP(phone: string) {
        return supabase.functions.invoke("send-otp", {
            body: { phone }
        });
    },

    async verifyOTP(phone: string, otp: string, role: string) {
        return supabase.functions.invoke("verify-otp", {
            body: { phone, otp, role }
        });
    },

    async loginEmail2FA(body: Login2FABody) {
        return supabase.functions.invoke("auth-email-2fa", { body });
    },

    async setSession(session: { access_token: string; refresh_token: string }) {
        return supabase.auth.setSession(session);
    },

    async authOTP(params: { phone: string; otp: string; role: string }) {
        return supabase.functions.invoke("verify-otp", { body: params });
    },

    async sendOTPGeneric(phone: string, role: string) {
        return supabase.functions.invoke("send-otp", {
            body: { phone, role }
        });
    },

    // Parse a JWT from localStorage without network — reads app_metadata claims
    parseLocalToken(tokenKey: string): Record<string, unknown> | null {
        try {
            const token = localStorage.getItem(tokenKey);
            if (!token || token.split(".").length !== 3) return null;
            const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            return JSON.parse(atob(payload)) as Record<string, unknown>;
        } catch {
            return null;
        }
    },

    // Get app_metadata from a role-specific localStorage token
    getLocalAppMetadata(tokenKey: string): Record<string, unknown> {
        const payload = this.parseLocalToken(tokenKey);
        return (payload?.app_metadata as Record<string, unknown>) ?? {};
    },

    // Reliable session resolution for role portals.
    // Falls back to parsing the localStorage JWT when the SDK session is absent
    // (which happens when using custom JWTs without a refresh token).
    async resolveSession(tokenKey: string) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.app_metadata && Object.keys(session.user.app_metadata).length > 0) {
            return session;
        }
        // SDK session empty or anon — parse our stored JWT directly
        const meta = this.getLocalAppMetadata(tokenKey);
        const payload = this.parseLocalToken(tokenKey);
        if (!payload) return null;
        return {
            access_token: localStorage.getItem(tokenKey) ?? "",
            user: {
                id: payload.sub as string,
                app_metadata: meta,
                user_metadata: (payload.user_metadata as Record<string, unknown>) ?? {},
                email: payload.email as string | undefined,
            }
        };
    },

    async getClinicSession() { return this.resolveSession("clinic_token"); },
    async getHospitalSession() { return this.resolveSession("hospital_token"); },
    async getDoctorSession() { return this.resolveSession("doctor_token"); },
    async getAdminSession() { return this.resolveSession("admin_token"); },
};
