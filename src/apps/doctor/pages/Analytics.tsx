import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";
import { 
    RefreshCw, 
    Users, 
    Clock, 
    CheckCircle2, 
    XCircle, 
    CalendarDays,
    TrendingUp,
    BarChart3
} from "lucide-react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend
} from "recharts";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";

interface AnalyticsData {
    total_seen: number;
    pending_today: number;
    no_show_count: number;
    cancellation_count: number;
    daily_counts: Array<{
        date: string;
        walkin: number;
        marketplace: number;
    }>;
}

export default function Analytics() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [period, setPeriod] = useState("30");
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing");

            const res = await doctorService.getDoctorAnalytics(doctorId, parseInt(period));
            setData(res);
        } catch (err: unknown) {
            toast({ 
                title: "Analytics sync failed", 
                description: getErrorMessage(err), 
                variant: "destructive" 
            });
        } finally {
            setLoading(false);
        }
    }, [toast, period]);

    useEffect(() => {
        void fetchAnalytics();
    }, [fetchAnalytics]);

    const cards = [
        { 
            title: "Patients Seen", 
            value: data?.total_seen ?? 0, 
            icon: CheckCircle2, 
            color: "text-green-600",
            bg: "bg-green-50",
            desc: `In last ${period} days`
        },
        { 
            title: "Pending Today", 
            value: data?.pending_today ?? 0, 
            icon: Clock, 
            color: "text-primary", 
            bg: "bg-primary/10",
            desc: "Active queue"
        },
        { 
            title: "No Shows", 
            value: data?.no_show_count ?? 0, 
            icon: Users, 
            color: "text-amber-600", 
            bg: "bg-amber-50",
            desc: "Missed appointments"
        },
        { 
            title: "Cancellations", 
            value: data?.cancellation_count ?? 0, 
            icon: XCircle, 
            color: "text-red-600", 
            bg: "bg-red-50",
            desc: "User/Staff cancelled"
        }
    ];

    if (loading && !data) {
        return (
            <div className="space-y-6 max-w-5xl mx-auto p-4 animate-pulse">
                <div className="h-20 bg-slate-100 rounded-3xl" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1,2,3,4].map(i => <div key={i} className="h-32 bg-slate-100 rounded-3xl" />)}
                </div>
                <div className="h-[400px] bg-slate-100 rounded-3xl" />
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto p-4 sm:p-0 pb-20 sm:pb-8">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Practice Intelligence</h1>
                    <p className="text-sm text-slate-500 font-medium">Data-driven insights for your clinic performance.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Select value={period} onValueChange={setPeriod}>
                        <SelectTrigger className="w-32 rounded-xl border-slate-200 h-10 font-bold text-xs uppercase">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7" className="text-xs font-bold">7 Days</SelectItem>
                            <SelectItem value="30" className="text-xs font-bold">30 Days</SelectItem>
                            <SelectItem value="90" className="text-xs font-bold">90 Days</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button 
                        variant="outline" 
                        size="icon" 
                        onClick={fetchAnalytics} 
                        className="rounded-xl border-slate-200 h-10 w-10 text-slate-400 hover:text-primary"
                        disabled={loading}
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                    </Button>
                </div>
            </header>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {cards.map((card) => (
                    <Card key={card.title} className="border-none shadow-xl shadow-slate-100/50 rounded-3xl overflow-hidden hover:scale-[1.02] transition-transform">
                        <CardHeader className="pb-2 space-y-1">
                            <div className={`p-2 w-fit rounded-xl ${card.bg} ${card.color}`}>
                                <card.icon className="w-5 h-5" />
                            </div>
                            <CardTitle className="text-[10px] font-black uppercase text-slate-400 tracking-widest pt-2">
                                {card.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-black text-slate-900">{card.value}</div>
                            <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{card.desc}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="border-none shadow-2xl shadow-slate-200/40 rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 pb-0 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" /> Patient Traffic Trends
                        </CardTitle>
                        <CardDescription className="text-xs font-medium text-slate-400 mt-1">
                            Daily distribution of Marketplace vs. Walk-in consultations.
                        </CardDescription>
                    </div>
                    <div className="p-3 bg-primary/10 rounded-2xl">
                        <BarChart3 className="w-5 h-5 text-primary" />
                    </div>
                </CardHeader>
                <CardContent className="p-4 sm:p-8">
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={data?.daily_counts || []}
                                margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
                                barGap={8}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="date" 
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }}
                                    tickFormatter={(val) => new Date(val).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                />
                                <YAxis 
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }}
                                />
                                <Tooltip 
                                    contentStyle={{ 
                                        borderRadius: '16px', 
                                        border: 'none', 
                                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                        fontSize: '12px',
                                        fontWeight: '800'
                                    }}
                                    cursor={{ fill: '#f8fafc', radius: 8 }}
                                />
                                <Legend 
                                    verticalAlign="top" 
                                    align="right" 
                                    iconType="circle"
                                    wrapperStyle={{ 
                                        paddingBottom: '20px', 
                                        fontSize: '10px', 
                                        fontWeight: '800',
                                        textTransform: 'uppercase',
                                        letterSpacing: '1px'
                                    }}
                                />
                                <Bar 
                                    dataKey="marketplace" 
                                    name="Marketplace" 
                                    fill="#4f46e5" 
                                    radius={[4, 4, 0, 0]} 
                                    barSize={12}
                                />
                                <Bar 
                                    dataKey="walkin" 
                                    name="Walk-in" 
                                    fill="#10b981" 
                                    radius={[4, 4, 0, 0]} 
                                    barSize={12}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
