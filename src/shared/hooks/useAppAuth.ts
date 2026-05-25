import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "@/modules/auth/auth.service";
import type { Session } from "@supabase/supabase-js";


/**
 * useAppAuth Guard (Hardened)
 * 
 * Ensures the session is alive and valid using ONLY server-controlled app_metadata.
 * This prevents client-side role spoofing using user_metadata.
 */
export function useAppAuth(tokenKey: string, expectedRole: string, loginPath: string) {
    const navigate = useNavigate();
    // Optimistic initial state: if we have a token, assume authorized to avoid flash
    const [isAuthorized, setIsAuthorized] = useState(() => !!localStorage.getItem(tokenKey));
    const [isLoading, setIsLoading] = useState(() => !localStorage.getItem(tokenKey));

    const checkRole = useCallback((session: Session | null) => {
        // SECURITY: Read role ONLY from app_metadata (tamper-proof)
        // Fixed: Reading from app_metadata as per SecOps requirement
        const role = session?.user?.app_metadata?.role;

        // Pattern: role must match expected OR be platform_admin (Super Admin)
        if (!role || (role !== expectedRole && role !== 'platform_admin' && role !== 'platform_super_admin')) {
            console.error(`SecOps: Access Denied. Expected ${expectedRole}, got ${role || 'None'}`);
            setIsAuthorized(false);
            setIsLoading(false);
            localStorage.removeItem(tokenKey);
            navigate(loginPath);
            return false;
        }

        setIsAuthorized(true);
        setIsLoading(false);
        return true;
    }, [navigate, loginPath, expectedRole, tokenKey]);

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem(tokenKey);

            if (!token) {
                setIsAuthorized(false);
                setIsLoading(false);
                navigate(loginPath);
                return;
            }

            const { data: { session }, error } = await authService.getSession();

            if (error || !session) {
                // Try to recover session if token exists in localStorage (refresh fallback)
                const { data: refresh, error: refreshErr } = await authService.refreshSession();
                
                if (refreshErr || !refresh.session) {
                    localStorage.removeItem(tokenKey);
                    setIsAuthorized(false);
                    setIsLoading(false);
                    navigate(loginPath);
                    return;
                }
                
                checkRole(refresh.session);
                return;
            }

            checkRole(session);
        };

        checkAuth();

        // Heartbeat / Listener
        const { data: { subscription } } = authService.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_OUT' || !session) {
                localStorage.removeItem(tokenKey);
                setIsAuthorized(false);
                setIsLoading(false);
                navigate(loginPath);
            } else if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                checkRole(session);
            }
        });

        return () => subscription.unsubscribe();
    }, [navigate, tokenKey, loginPath, checkRole]);

    return { isAuthorized, isLoading };
}
