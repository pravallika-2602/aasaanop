import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/modules/auth/auth.service";
import { useToast } from "@/shared/hooks/use-toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Building2, Bell, Shield, LogOut, Save, KeyRound, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Settings() {
    const [userName, setUserName] = useState("");
    const [userEmail, setUserEmail] = useState("");
    const [clinicName, setClinicName] = useState("");
    const [clinicPhone, setClinicPhone] = useState("");
    const [saving, setSaving] = useState(false);
    const [resetSent, setResetSent] = useState(false);

    const [notifAppointments, setNotifAppointments] = useState(
        localStorage.getItem("notif_appointments") !== "false"
    );
    const [notifFollowups, setNotifFollowups] = useState(
        localStorage.getItem("notif_followups") !== "false"
    );
    const [notifWallet, setNotifWallet] = useState(
        localStorage.getItem("notif_wallet") !== "false"
    );

    const { toast } = useToast();
    const navigate = useNavigate();

    useEffect(() => {
        const load = async () => {
            try {
                const { data: { session } } = await authService.getSession();
                const meta = session?.user?.user_metadata ?? {};
                setUserName(meta.name || "Clinic Admin");
                setUserEmail(session?.user?.email || "");
                setClinicName(meta.clinic_name || "");
                setClinicPhone(meta.phone || "");
            } catch (err: any) {
                console.error("Failed to load user metadata:", err);
            }
        };
        load();
    }, []);

    const handleSaveProfile = async () => {
        setSaving(true);
        try {
            const { error } = await supabase.auth.updateUser({
                data: { name: userName, clinic_name: clinicName, phone: clinicPhone }
            });
            if (error) throw error;
            toast({ title: "Profile updated", description: "Your changes have been saved." });
        } catch (err: any) {
            toast({ title: "Failed to save", description: err.message, variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const handleResetPassword = async () => {
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(userEmail, {
                redirectTo: `${window.location.origin}/clinic/login`
            });
            if (error) throw error;
            setResetSent(true);
            toast({ title: "Reset email sent", description: "Check your inbox for a password reset link." });
        } catch (err: any) {
            toast({ title: "Failed", description: err.message, variant: "destructive" });
        }
    };

    const handleLogout = async () => {
        authService.clearRoleTokens();
        await authService.signOut();
        navigate("/clinic/login");
    };

    const toggleNotif = (key: string, value: boolean) => {
        localStorage.setItem(key, String(value));
        if (key === "notif_appointments") setNotifAppointments(value);
        if (key === "notif_followups") setNotifFollowups(value);
        if (key === "notif_wallet") setNotifWallet(value);
    };

    const notifOptions = [
        { key: "notif_appointments", label: "Appointment Alerts", desc: "New bookings, cancellations and status changes", value: notifAppointments },
        { key: "notif_followups", label: "Follow-up Reminders", desc: "Patients due for follow-up today", value: notifFollowups },
        { key: "notif_wallet", label: "Wallet Alerts", desc: "Low balance and transaction notifications", value: notifWallet },
    ];

    return (
        <div className="space-y-6 pb-6 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Settings</h1>
                <p className="text-sm text-slate-500 font-medium mt-0.5">Manage your clinic profile and preferences</p>
            </div>

            {/* Clinic Profile */}
            <Card className="rounded-lg border-slate-200 shadow-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <Building2 className="w-4 h-4 text-primary" />
                        </div>
                        Clinic Profile
                    </CardTitle>
                    <CardDescription>Update your clinic information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Admin Name</Label>
                            <Input
                                value={userName}
                                onChange={e => setUserName(e.target.value)}
                                placeholder="Your name"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Email</Label>
                            <Input
                                value={userEmail}
                                disabled
                                className="bg-slate-50 text-slate-400"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Clinic Name</Label>
                            <Input
                                value={clinicName}
                                onChange={e => setClinicName(e.target.value)}
                                placeholder="Clinic / Hospital name"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Contact Phone</Label>
                            <Input
                                value={clinicPhone}
                                onChange={e => setClinicPhone(e.target.value)}
                                placeholder="+91 XXXXXXXXXX"
                            />
                        </div>
                    </div>
                    <Button
                        onClick={handleSaveProfile}
                        disabled={saving}
                    >
                        <Save className="w-4 h-4 mr-2" />
                        {saving ? "Saving..." : "Save Changes"}
                    </Button>
                </CardContent>
            </Card>

            {/* Notifications */}
            <Card className="rounded-lg border-slate-200 shadow-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-2 bg-amber-50 rounded-lg">
                            <Bell className="w-4 h-4 text-amber-600" />
                        </div>
                        Notification Preferences
                    </CardTitle>
                    <CardDescription>Control which alerts you receive</CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-slate-100">
                    {notifOptions.map(item => (
                        <div key={item.key} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                            <div>
                                <p className="text-sm font-bold text-slate-800">{item.label}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                            </div>
                            <Switch
                                checked={item.value}
                                onCheckedChange={v => toggleNotif(item.key, v)}
                            />
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Security */}
            <Card className="rounded-lg border-slate-200 shadow-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-2 bg-green-50 rounded-lg">
                            <Shield className="w-4 h-4 text-green-600" />
                        </div>
                        Security
                    </CardTitle>
                    <CardDescription>Manage your account security</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                        <div>
                            <p className="text-sm font-bold text-slate-800">Password</p>
                            <p className="text-xs text-slate-500">A reset link will be sent to your email</p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="shrink-0"
                            onClick={handleResetPassword}
                            disabled={resetSent}
                        >
                            {resetSent ? (
                                <><CheckCircle2 className="w-4 h-4 mr-1.5 text-green-600" /> Sent</>
                            ) : (
                                <><KeyRound className="w-4 h-4 mr-1.5" /> Reset Password</>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Logout */}
            <Card className="rounded-lg border-red-100 bg-red-50/30 shadow-sm">
                <CardContent className="py-5">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-bold text-slate-800">Sign out of this device</p>
                            <p className="text-xs text-slate-500 mt-0.5">You'll need to log in again to access the dashboard</p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="shrink-0 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={handleLogout}
                        >
                            <LogOut className="w-4 h-4 mr-1.5" /> Sign Out
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
