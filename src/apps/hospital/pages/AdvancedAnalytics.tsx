import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import {
    TrendingUp,
    ArrowUpRight,
    Calendar,
    Users,
    Activity,
    Target,
    Zap,
    History
} from "lucide-react";

interface PerformanceMetric {
    hospital_id: string;
    hospital_name: string;
    total_bookings: number;
    gross_revenue: number;
    cancellation_rate: number;
    avg_rating: number;
}

interface TrendMetric {
    month: string;
    monthly_revenue: number;
    monthly_bookings: number;
    rolling_avg_revenue: number;
}

import { authService } from "@/modules/auth/auth.service";
import { hospitalService } from "@/modules/hospital/hospital.service";

export default function AdvancedAnalytics() {
    const [performance, setPerformance] = useState<PerformanceMetric | null>(null);
    const [trends, setTrends] = useState<TrendMetric[]>([]);
    const [prediction, setPrediction] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            // 1. Fetch current performance
            const { data: perf } = await hospitalService.getPerformanceMetrics(hospitalId);
            setPerformance((perf as PerformanceMetric | null) || null);

            // 2. Fetch revenue trends
            const { data: trendData } = await hospitalService.getRevenueTrends(hospitalId);
            setTrends((trendData as TrendMetric[] | null) || []);

            // 3. Fetch forecasting
            const { data: forecastValue } = await hospitalService.forecastRevenue(hospitalId);
            const numericForecast = typeof forecastValue === "number"
                ? forecastValue
                : Array.isArray(forecastValue) && typeof forecastValue[0] === "number"
                    ? forecastValue[0]
                    : null;
            setPrediction(numericForecast);

        } catch (err: unknown) {
            console.error("Analytics Error:", getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    if (!performance && !loading) return (
        <div className="p-20 text-center">
            <Activity className="w-12 h-12 text-slate-200 mx-auto mb-4" />
            <h3 className="font-bold text-slate-900">No performance data yet</h3>
            <p className="text-sm text-slate-500">Data will appear once bookings are processed.</p>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Growth Intelligence</h1>
                    <p className="text-sm text-slate-500">Performance benchmarking and predictive revenue models</p>
                </div>
                <Button variant="outline" size="sm" className="gap-2">
                    <History className="w-4 h-4" /> Export Report
                </Button>
            </div>

            <div className="grid md:grid-cols-4 gap-4">
                <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold text-slate-400">Total Intake</CardDescription>
                        <CardTitle className="text-2xl font-bold">{performance?.total_bookings || 0}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                            <Users className="w-3 h-3" /> lifetime patients
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 bg-white shadow-sm">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold text-slate-400">Cancellation Rate</CardDescription>
                        <CardTitle className={`text-2xl font-bold ${(performance?.cancellation_rate || 0) > 0.2 ? 'text-red-500' : 'text-green-600'}`}>
                            {((performance?.cancellation_rate || 0) * 100).toFixed(1)}%
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xs text-slate-500">Target: below 15%</div>
                    </CardContent>
                </Card>

                <Card className="border-slate-900 bg-slate-900 text-white shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-20">
                        <Zap className="w-10 h-10 text-amber-400" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold text-slate-400 italic">Smart Forecast</CardDescription>
                        <CardTitle className="text-2xl font-bold text-amber-400">₹{prediction?.toLocaleString()}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xs text-slate-300">Predicted next month gross</div>
                    </CardContent>
                </Card>

                <Card className="border-primary/20 bg-primary text-white shadow-lg">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold text-primary/50">3M Moving Avg</CardDescription>
                        <CardTitle className="text-2xl font-bold">₹{trends[0]?.rolling_avg_revenue?.toLocaleString() || '0'}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xs text-primary/50 flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" /> Stabilized trend
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 border-slate-200">
                    <CardHeader className="border-b border-slate-100 pb-3">
                        <CardTitle className="text-base font-bold flex items-center gap-2">
                            <Target className="w-4 h-4 text-primary" /> Last 6 Months Revenue Trend
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="space-y-6">
                            {trends.map((t) => (
                                <div key={t.month} className="space-y-2">
                                    <div className="flex justify-between items-end">
                                        <div className="flex flex-col">
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                                                {new Date(t.month).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                                            </span>
                                            <span className="text-sm font-bold text-slate-900">₹{t.monthly_revenue.toLocaleString()}</span>
                                        </div>
                                        <div className="flex flex-col text-right">
                                            <span className="text-[10px] font-bold text-primary/70 uppercase tracking-tighter">Rolling Avg</span>
                                            <span className="text-xs font-medium text-primary italic">₹{t.rolling_avg_revenue.toLocaleString()}</span>
                                        </div>
                                    </div>
                                    <div className="w-full bg-slate-50 h-3 rounded-full overflow-hidden border border-slate-100 flex">
                                        <div
                                            className="bg-primary h-full transition-all duration-1000"
                                            style={{ width: `${(t.monthly_revenue / (trends[0]?.monthly_revenue || 1)) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200">
                    <CardHeader className="bg-slate-50 border-b border-slate-100">
                        <CardTitle className="text-base font-bold">Business Intelligence Hints</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                            <div className="flex items-center gap-2 mb-2 text-amber-700 font-bold text-xs uppercase">
                                <Activity className="w-4 h-4" /> Capacity Alert
                            </div>
                            <p className="text-xs text-amber-800 leading-relaxed font-medium">
                                Your booking volume is up 18%. Consider adding more slots for evening hours to maximize the growth trend.
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-primary/10 border border-primary/10">
                            <div className="flex items-center gap-2 mb-2 text-primary font-bold text-xs uppercase">
                                <TrendingUp className="w-4 h-4" /> Revenue Insight
                            </div>
                            <p className="text-xs text-primary leading-relaxed font-medium">
                                Moving average is converging with gross revenue. This indicates business stability. Next month is projected to exceed baseline.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
