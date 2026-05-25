import { useState, useEffect, useCallback, FormEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { Wallet, Settings, Save, RefreshCw, IndianRupee } from "lucide-react";

import { adminService } from "@/modules/admin/admin.service";

interface Setting {
    id: string;
    setting_key: string;
    setting_value: string;
    description: string;
}

export default function FinancialControl() {
    const [settings, setSettings] = useState<Setting[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const { toast } = useToast();

    const fetchSettings = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getPlatformSettings();

            if (error) throw error;
            setSettings((data as Setting[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching settings";
            toast({
                title: "Error fetching settings",
                description: message,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchSettings();
    }, [fetchSettings]);

    const handleUpdate = (id: string, value: string) => {
        setSettings(settings.map(s => s.id === id ? { ...s, setting_value: value } : s));
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            // Platform admin token is included in the client if logged in correctly
            const promises = settings.map(setting =>
                adminService.updatePlatformSettingById(setting.id, setting.setting_value)
            );

            const results = await Promise.all(promises);
            const errors = results.filter(r => r.error);

            if (errors.length > 0) {
                throw new Error("One or more settings failed to update");
            }

            toast({ title: "Settings Updated", description: "Global financial parameters have been updated." });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Update failed";
            toast({ title: "Update Failed", description: message, variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Financial Controls</h1>
                    <p className="text-sm text-slate-500">Configure global pricing margins and transactional fees</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchSettings} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <form onSubmit={handleSave}>
                <div className="grid lg:grid-cols-2 gap-6">
                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Wallet className="w-4 h-4 text-green-500" /> Messaging Wallet
                                </CardTitle>
                                <CardDescription>Markup on Meta APIs</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                            {settings.filter(s => s.setting_key.includes('wallet')).map(s => (
                                <div key={s.id} className="space-y-1">
                                    <label className="text-sm font-medium text-slate-700 block">
                                        {s.setting_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} (%)
                                    </label>
                                    <p className="text-xs text-slate-500 mb-2">{s.description}</p>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            value={s.setting_value}
                                            onChange={(e) => handleUpdate(s.id, e.target.value)}
                                            className="pl-3"
                                        />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 shadow-sm">
                        <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base flex items-center gap-2">
                                    <Settings className="w-4 h-4 text-primary" /> Application Commissions
                                </CardTitle>
                                <CardDescription>Flat fees deducted per booking</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 space-y-4">
                            {settings.filter(s => s.setting_key.includes('flat_fee')).map(s => (
                                <div key={s.id} className="space-y-1">
                                    <label className="text-sm font-medium text-slate-700 block">
                                        {s.setting_key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                    </label>
                                    <p className="text-xs text-slate-500 mb-2">{s.description}</p>
                                    <div className="relative">
                                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <Input
                                            type="number"
                                            value={s.setting_value}
                                            onChange={(e) => handleUpdate(s.id, e.target.value)}
                                            className="pl-9"
                                        />
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <div className="lg:col-span-2 flex justify-end">
                        <Button type="submit" disabled={loading || saving} className="px-8 flex items-center gap-2">
                            <Save className="w-4 h-4" />
                            {saving ? 'Updating System...' : 'Save Global Changes'}
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}
