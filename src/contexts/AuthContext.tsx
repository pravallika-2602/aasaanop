import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";

export interface NotificationPreferences {
  booking_confirmation: boolean;
  reminder_24h: boolean;
  reminder_2h: boolean;
}

export interface Patient {
  id: string;
  phone: string;
  name: string | null;
  dob: string | null;
  gender: string | null;
  blood_type: string | null;
  profile_image: string | null;
  medical_conditions: string[];
  notification_preferences: NotificationPreferences;
  city_id: string | null;
  created_at: string;
}

interface AuthContextValue {
  patient: Patient | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setPatient: (p: Patient | null) => void;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  patient: null,
  isLoading: true,
  isAuthenticated: false,
  setPatient: () => { },
  logout: async () => { },
  refetch: async () => { },
});


let supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string) || "https://api.aasaanop.com";
if (supabaseUrl.includes('supabase.co')) {
  supabaseUrl = "https://api.aasaanop.com";
}

const EDGE_FN_BASE = `${supabaseUrl}/functions/v1`;

function edgeFnUrl(name: string) {
  return `${EDGE_FN_BASE}/${name}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [patient, setPatient] = useState<Patient | null>(() => {
    const saved = localStorage.getItem("auth_patient");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });
  // Only show loading if we have a token but no cached patient yet.
  // If patient is already in cache, render immediately and verify in background.
  const [isLoading, setIsLoading] = useState(() => {
    const hasToken = !!localStorage.getItem("auth_token");
    const hasCachedPatient = !!localStorage.getItem("auth_patient");
    return hasToken && !hasCachedPatient;
  });

  const clearAuthState = useCallback(() => {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_patient");
    setPatient(null);
  }, []);

  const updatePatient = useCallback((p: Patient | null) => {
    setPatient(p);
    if (p) {
      localStorage.setItem("auth_patient", JSON.stringify(p));
    } else {
      localStorage.removeItem("auth_patient");
    }
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const isLikelyJwt = !!token && token.split(".").length === 3;
      if (!isLikelyJwt) {
        clearAuthState();
        setIsLoading(false);
        return;
      }

      // Sync with Supabase client if not already synced
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (!currentSession || currentSession.access_token !== token) {
        // NOTE: We don't have the refresh token here, so we only set the access token.
        // Setting access_token as refresh_token was causing incorrect session state.
        await supabase.auth.setSession({ access_token: token, refresh_token: "" });
      }
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "apikey": (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
        "Authorization": `Bearer ${token}`,
      };
      const res = await fetch(edgeFnUrl("auth-me"), {
        credentials: "include",
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        updatePatient(data.patient ?? null);
      } else {
        // 401 = token expired or invalid — clear it silently
        if (res.status === 401) {
          clearAuthState();
        }
        updatePatient(null);
      }
    } catch {
      updatePatient(null);
    } finally {
      setIsLoading(false);
    }
  }, [clearAuthState, updatePatient]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "auth_token") {
        fetchMe();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [fetchMe]);

  const logout = useCallback(async () => {
    try {
      await fetch(edgeFnUrl("auth-logout"), {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore
    }
    clearAuthState();
  }, [clearAuthState]);

  return (
    <AuthContext.Provider
      value={{
        patient,
        isLoading,
        isAuthenticated: !!patient,
        setPatient: updatePatient,
        logout,
        refetch: fetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
