import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "@/modules/auth/auth.service";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { ShieldAlert, Mail, Lock, Key } from "lucide-react";
import AuthLayout from "@/shared/components/layout/AuthLayout";

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [token2fa, setToken2fa] = useState("");
    const [show2fa, setShow2fa] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email || !password) {
            setErrorMsg("Email and password are required.");
            return;
        }
        if (show2fa && !token2fa) {
            setErrorMsg("Please enter your 2FA verification code.");
            return;
        }

        setLoading(true);
        setErrorMsg("");

        try {
            const { data, error } = await authService.loginEmail2FA({
                email,
                password,
                token2fa: show2fa ? token2fa : undefined,
                expectedRole: "platform_admin"
            });

            if (error) throw error;

            if (data?.mfa_required) {
                setShow2fa(true);
                setLoading(false);
                return;
            }

            // SECURITY: Role check via app_metadata only
            const role = data.user?.app_metadata?.role;

            if (data.session && (role === "platform_admin" || role === "platform_super_admin")) {
                authService.clearRoleTokens("admin_token");
                localStorage.setItem("admin_token", JSON.stringify(data.session));
                await authService.setSession(data.session);
                navigate("/admin/cities-hospitals");
            } else {
                throw new Error("Account does not hold Platform Admin role.");
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An unexpected error occurred.";
            setErrorMsg(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Admin"
            subtitle="Central operations console"
            icon={<ShieldAlert className="w-7 h-7" />}
            footer="Authorized personnel only · Sessions monitored via Aasaanop SecOps"
        >
            <div className="space-y-1 mb-6">
                <h2 className="text-base font-bold text-slate-800">
                    {show2fa ? "Security challenge" : "Platform login"}
                </h2>
                <p className="text-sm text-slate-500">
                    {show2fa ? "Enter your authenticator code." : "Sign in to manage the Aasaanop platform."}
                </p>
            </div>

            {errorMsg && (
                <div className="mb-4 bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm border border-red-100">
                    {errorMsg}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                {!show2fa ? (
                    <>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Email address</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    type="email"
                                    placeholder="admin@aasaanop.in"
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
                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-sm font-medium text-slate-700 block text-center">Authenticator code</label>
                        <div className="relative">
                            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                type="text"
                                placeholder="000000"
                                className="pl-9 h-14 text-2xl text-center font-bold tracking-[0.4em] rounded-md focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                maxLength={6}
                                value={token2fa}
                                onChange={(e) => setToken2fa(e.target.value)}
                                autoComplete="one-time-code"
                                autoFocus
                            />
                        </div>
                        <p className="text-xs text-slate-400 text-center">6-digit code from your authenticator app</p>
                    </div>
                )}

                <Button type="submit" className="w-full mt-2" disabled={loading}>
                    {loading ? (
                        <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Validating...
                        </span>
                    ) : show2fa ? "Authorize session" : "Secure admin login"}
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
