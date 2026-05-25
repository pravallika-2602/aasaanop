import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Activity,
    IndianRupee,
    Users,
    RefreshCw,
    TrendingUp,
    AlertCircle,
    Layers,
    Wallet,
    ShieldCheck
} from "lucide-react";
import { adminService } from "@/modules/admin/admin.service";
import { Link as RouterLink } from "react-router-dom";

interface GlobalStats {
    total_revenue: number;
    total_commission: number;
    active_subscriptions: number;
    total_bookings: number;
    pending_payouts: number;
    wallet_total_balance: number;
}

export default function Dashboard() {
    const [stats, setStats] = useState<GlobalStats>({
        total_revenue: 0,
        total_commission: 0,
        active_subscriptions: 0,
        total_bookings: 0,
        pending_payouts: 0,
        wallet_total_balance: 0
    });
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const fetchStats = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getGlobalStats();
            if (error) throw error;
            setStats((data as GlobalStats) || {
                total_revenue: 0,
                total_commission: 0,
                active_subscriptions: 0,
                total_bookings: 0,
                pending_payouts: 0,
                wallet_total_balance: 0
            });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to sync global state";
            toast({ title: "Sync Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => { void fetchStats(); }, [fetchStats]);

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Aasaanop Core</h1>
                    <p className="text-sm text-slate-500 mt-0.5">Global infrastructure &amp; financial clearing</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchStats} disabled={loading} className="bg-white shadow-sm border-slate-200">
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Sync
                </Button>
            </div>

            {/* Stat Cards */}
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="border-slate-100 shadow-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-slate-500">Platform GMV</CardTitle>
                        <TrendingUp className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">₹{stats.total_revenue.toLocaleString()}</div>
                        <div className="flex items-center mt-2 gap-1.5">
                            <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-100 text-[10px] font-semibold">
                                +12% Growth
                            </Badge>
                            <span className="text-[10px] text-slate-400">vs last 30d</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-100 shadow-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-slate-500">Net Commission</CardTitle>
                        <IndianRupee className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">₹{stats.total_commission.toLocaleString()}</div>
                        <p className="text-[10px] text-slate-400 mt-1">Flat 10% model applied</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-100 shadow-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Licenses</CardTitle>
                        <Layers className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{stats.active_subscriptions}</div>
                        <p className="text-[10px] text-slate-400 mt-1">Paid partners</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-100 shadow-card">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pending Settlements</CardTitle>
                        <AlertCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">₹{stats.pending_payouts.toLocaleString()}</div>
                        <RouterLink to="/admin/payouts" className="text-[10px] text-primary font-semibold mt-2 inline-block hover:underline">
                            Action Required →
                        </RouterLink>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Quick Shortcuts */}
                <Card className="col-span-2 border-slate-100 shadow-card">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base font-bold">Network Control</CardTitle>
                                <CardDescription className="text-sm">Critical infrastructure management</CardDescription>
                            </div>
                            <RouterLink to="/admin/cities-hospitals">
                                <Button variant="ghost" size="sm" className="text-xs text-primary hover:text-primary">View All</Button>
                            </RouterLink>
                        </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <RouterLink to="/admin/commissions" className="flex flex-col items-center justify-center p-6 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-card transition-all group">
                            <Activity className="w-7 h-7 text-primary mb-3 group-hover:-translate-y-0.5 transition-transform" />
                            <span className="text-sm font-semibold text-slate-700">Commission %</span>
                            <span className="text-[10px] text-slate-400 mt-1 text-center">Set global platform fees</span>
                        </RouterLink>

                        <RouterLink to="/admin/wallet" className="flex flex-col items-center justify-center p-6 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-card transition-all group">
                            <Wallet className="w-7 h-7 text-primary mb-3 group-hover:-translate-y-0.5 transition-transform" />
                            <span className="text-sm font-semibold text-slate-700">Meta Wallet</span>
                            <span className="text-[10px] text-slate-400 mt-1 text-center">₹{stats.wallet_total_balance.toLocaleString()} Total</span>
                        </RouterLink>

                        <RouterLink to="/admin/subscriptions" className="flex flex-col items-center justify-center p-6 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-card transition-all group">
                            <ShieldCheck className="w-7 h-7 text-primary mb-3 group-hover:-translate-y-0.5 transition-transform" />
                            <span className="text-sm font-semibold text-slate-700">Marketplace</span>
                            <span className="text-[10px] text-slate-400 mt-1 text-center">Toggle entity visibility</span>
                        </RouterLink>
                    </CardContent>
                </Card>

                {/* System Tasks */}
                <Card className="border-slate-100 shadow-card bg-slate-900 border-0 overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                        <Users className="w-24 h-24 text-white" />
                    </div>
                    <CardHeader>
                        <CardTitle className="text-white text-base font-bold">Admin Operations</CardTitle>
                        <CardDescription className="text-slate-400 text-sm">Ready for processing</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
                            <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Monthly Settlement</p>
                                <p className="text-lg font-bold text-white">₹{stats.pending_payouts.toLocaleString()}</p>
                            </div>
                            <RouterLink to="/admin/payouts">
                                <Button size="sm" className="bg-primary hover:bg-primary/90 text-white border-0 h-8 px-4 font-semibold text-[11px]">
                                    Clear All
                                </Button>
                            </RouterLink>
                        </div>

                        <div className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between">
                            <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Complaints</p>
                                <p className="text-lg font-bold text-white">0 Flags</p>
                            </div>
                            <RouterLink to="/admin/compliance">
                                <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10 h-8 px-4 font-semibold text-[11px]">
                                    View
                                </Button>
                            </RouterLink>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
