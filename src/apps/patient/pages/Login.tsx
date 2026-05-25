import { useState, useCallback, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, ArrowRight, ArrowLeft, ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/components/ui/input-otp";
import { useToast } from "@/shared/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/modules/auth/auth.service";
import { supabase } from "@/lib/supabase/client";

type Screen = "phone" | "otp";

const variants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export default function Login() {
  const [screen, setScreen] = useState<Screen>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [direction, setDirection] = useState(1);
  const { toast } = useToast();
  const { setPatient, refetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { from?: { pathname?: string } } | null;
  const from = locationState?.from?.pathname || "/";
  const normalizedPhone = useMemo(() => phone.replace(/\D/g, "").slice(-10), [phone]);


  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);


  const goTo = (s: Screen, dir: number) => {
    setDirection(dir);
    setScreen(s);
  };

  const handleSendOtp = useCallback(async () => {
    if (loading) return;
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      toast({ title: "Invalid number", description: "Enter a valid 10-digit mobile number.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-otp', {
        body: { phone: `91${normalizedPhone}` }
      });

      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      toast({ title: "OTP sent! 📲", description: `A verification code was sent to +91 ${normalizedPhone}` });
      goTo("otp", 1);
      setResendCooldown(20);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      toast({ title: "Service busy", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [normalizedPhone, toast, loading]);

  const handleResendOtp = useCallback(async () => {
    if (resending || loading || resendCooldown > 0) return;
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      toast({ title: "Invalid number", description: "Enter a valid 10-digit mobile number.", variant: "destructive" });
      return;
    }
    setResending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-otp', {
        body: { phone: `91${normalizedPhone}` }
      });
      if (error || data?.error) throw new Error(error?.message || data?.error);
      toast({ title: "OTP resent!", description: "Check your SMS." });
      setResendCooldown(20);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Try again later";
      toast({ title: "Resend failed", description: message, variant: "destructive" });
    } finally {
      setResending(false);
    }
  }, [normalizedPhone, toast, loading, resending, resendCooldown]);

  const handleVerifyOtp = useCallback(async () => {
    if (loading) return;
    if (otp.length !== 6) {
      toast({ title: "Enter OTP", description: "Please enter the 6-digit OTP.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      // Verify OTP directly without window.verifyOtp dependency
      const { data, error } = await supabase.functions.invoke('verify-otp', {
        body: { 
          phone: `91${normalizedPhone}`, 
          otp, 
          role: "patient" 
        }
      });

      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      if (data.token) {
        localStorage.setItem("auth_token", data.token);
        const { error: sessionError } = await authService.setSession({
          access_token: data.token,
          refresh_token: "",
        });
        if (sessionError) console.warn("Auth sync warning:", sessionError.message);
      }

      if (data.patient) setPatient(data.patient);
      await refetch();

      toast({ title: "Welcome! 🎉", description: "You're now signed in." });
      if (!data.patient?.name) {
        navigate("/register", { replace: true, state: { from } });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid OTP. Please try again.";
      toast({ title: "Invalid OTP", description: message, variant: "destructive" });
      setOtp("");
    } finally {
      setLoading(false);
    }
  }, [otp, normalizedPhone, setPatient, navigate, from, toast, refetch, loading]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="absolute top-4 left-4 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Logo / Brand */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-10 text-center"
      >
        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 shadow-primary">
          <ShieldCheck className="w-8 h-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Aasaanop</h1>
        <p className="text-muted-foreground text-sm mt-1">Healthcare, simplified</p>
      </motion.div>

      {/* Card */}
      <div className="w-full max-w-sm bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="p-6">
          <AnimatePresence mode="wait" custom={direction}>
            {screen === "phone" ? (
              <motion.div
                key="phone"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: "easeOut" }}
                className="space-y-5"
              >
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Sign in</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Enter your mobile number to receive an OTP
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Mobile number</label>
                  <div className="flex">
                    <span className="flex items-center px-3 border border-r-0 border-input rounded-l-xl bg-muted text-muted-foreground text-sm font-medium">
                      +91
                    </span>
                    <Input
                      className="rounded-l-none border-l-0 focus-visible:ring-0 focus-visible:border-primary"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      onKeyDown={(e) => e.key === "Enter" && handleSendOtp()}
                    />
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleSendOtp}
                  disabled={loading || phone.length < 10}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Sending OTP...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Continue <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </Button>

                {/* OTP delivered message - only show in OTP screen theoretically, but it was static here */}
              </motion.div>
            ) : (
              <motion.div
                key="otp"
                custom={direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: "easeOut" }}
                className="space-y-5"
              >
                <div>
                  <button
                    onClick={() => { setOtp(""); goTo("phone", -1); }}
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                  <h2 className="text-xl font-semibold text-foreground">Enter OTP</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    We sent a 6-digit code to{" "}
                    <span className="font-medium text-foreground">+91 {normalizedPhone}</span>
                  </p>
                  <p className="text-center text-xs text-muted-foreground mt-4">
                    <Phone className="w-3 h-3 inline mr-1" />
                    OTP delivered via SMS
                  </p>
                </div>

                <div className="flex justify-center">
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={setOtp}
                    onComplete={handleVerifyOtp}
                  >
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <InputOTPSlot key={i} index={i} className="w-11 h-12 text-lg" />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length < 6}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Verifying...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Verify & Login <ShieldCheck className="w-4 h-4" />
                    </span>
                  )}
                </Button>

                <div className="flex items-center justify-between text-sm">
                  <p className="text-muted-foreground">Didn't receive the code?</p>
                  <button
                    className="flex items-center gap-1 text-primary font-medium hover:underline disabled:opacity-50"
                    onClick={handleResendOtp}
                    disabled={resending || loading || resendCooldown > 0}
                  >
                    {resending ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground text-center max-w-xs">
        By continuing, you agree to our{" "}
        <a href="/terms" className="text-primary hover:underline">Terms of Service</a> and{" "}
        <a href="/privacy" className="text-primary hover:underline">Privacy Policy</a>.
      </p>
    </div>
  );
}
