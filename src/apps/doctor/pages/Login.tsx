import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "@/modules/auth/auth.service";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { Stethoscope, Mail, Lock } from "lucide-react";
import AuthLayout from "@/shared/components/layout/AuthLayout";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [token2fa, setToken2fa] = useState("");
    const [show2fa, setShow2fa] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data, error } = await authService.loginEmail2FA({
                email,
                password,
                token2fa: show2fa ? token2fa : undefined,
                expectedRole: "doctor"
            });

            if (error) throw error;

            if (data?.mfa_required) {
                setShow2fa(true);
                toast({ title: "2FA Required", description: "Please enter your security code." });
                return;
            }

            // SECURITY: Role check via app_metadata only
            const role = data.user?.app_metadata?.role;

            if (data?.session && (role === "doctor" || role === "platform_admin" || role === "platform_super_admin")) {
                authService.clearRoleTokens("doctor_token");
                localStorage.setItem("doctor_token", JSON.stringify(data.session));
                await authService.setSession(data.session);
                toast({ title: "Welcome back", description: `Dr. ${data.user?.user_metadata?.name || ''}` });
                navigate("/doctor");
            } else {
                throw new Error("Access restricted to authorized doctors.");
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Invalid credentials";
            toast({ title: "Login Failed", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Doctor"
            subtitle="Practitioner workspace"
            icon={<Stethoscope className="w-7 h-7" />}
        >
            <div className="space-y-1 mb-6">
                <h2 className="text-base font-bold text-slate-800">
                    {show2fa ? "Security challenge" : "Sign in"}
                </h2>
                <p className="text-sm text-slate-500">
                    {show2fa ? "Enter your authenticator code." : "Secure access to your medical workspace."}
                </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
                {!show2fa ? (
                    <>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Professional email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    type="email"
                                    placeholder="doctor@aasaanop.in"
                                    className="pl-9 rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    type="password"
                                    placeholder="••••••••"
                                    className="pl-9 font-mono rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="space-y-3 animate-in slide-in-from-bottom-2">
                        <label className="text-sm font-medium text-slate-700 block text-center">Authenticator code</label>
                        <Input
                            placeholder="000000"
                            className="h-14 text-2xl text-center font-bold tracking-[0.4em] rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            maxLength={6}
                            value={token2fa}
                            onChange={(e) => setToken2fa(e.target.value.replace(/\D/g, ""))}
                            required
                            autoFocus
                        />
                        <p className="text-xs text-slate-400 text-center">6-digit code from your authenticator app</p>
                    </div>
                )}

                <Button type="submit" className="w-full mt-2" disabled={loading}>
                    {loading ? (
                        <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Authenticating...
                        </span>
                    ) : show2fa ? "Verify & unlock" : "Sign in"}
                </Button>
            </form>

            {show2fa && (
                <Button
                    variant="ghost"
                    className="w-full text-slate-400 hover:text-slate-700 mt-3 text-xs"
                    onClick={() => setShow2fa(false)}
                >
                    Back to login
                </Button>
            )}
        </AuthLayout>
    );
}
