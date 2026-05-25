import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Users, Clock, Wallet, ShieldCheck, Activity, RefreshCw, AlertCircle, ShoppingBag, TrendingUp } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { Separator } from "@/shared/components/ui/separator";
import { Button } from "@/shared/components/ui/button";
import { LoadingSkeleton, EmptyState } from "@/shared/components/ui";
import { cn } from "@/lib/utils";

import { authService } from "@/modules/auth/auth.service";
import { clinicService, DashboardStats, AppointmentEntry } from "@/modules/clinic/clinic.service";
import { AppointmentCard } from "@/shared/components/ui/AppointmentCard";
import { StatusBadge } from "@/shared/components/ui/StatusBadge";
import { SourceBadge } from "@/shared/components/ui/SourceBadge";
import { generateWalkinReceiptHTML } from "@/shared/utils/receiptUtils";

export default function Dashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [appointments, setAppointments] = useState<AppointmentEntry[]>([]);
    const [doctors, setDoctors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lowBalance, setLowBalance] = useState(false);

    // Filters
    const [filterDoctor, setFilterDoctor] = useState<string>("all");
    const [filterSource, setFilterSource] = useState<string>("all");
    const [filterStatus, setFilterStatus] = useState<string>("all");

    const fetchData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setError(null);
        try {
                const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;

            if (!clinicId) throw new Error("Clinic ID not found. Please log out and sign in again.");

            const [statsData, appointmentsData, doctorsData, isLow] = await Promise.all([
                clinicService.getDashboardStats(clinicId),
                clinicService.getTodaysAppointments(clinicId),
                clinicService.getLinkedDoctors(clinicId),
                clinicService.getWalletAlerts(clinicId)
            ]);

            setStats(statsData);
            setAppointments(appointmentsData);
            setDoctors(doctorsData);
            setLowBalance(isLow);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to load clinic telemetry";
            console.error("Dashboard sync error:", message);
            setError(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial fetch + Auto-refresh every 5 minutes
    useEffect(() => {
        void fetchData();
        const interval = setInterval(() => fetchData(true), 30 * 1000); // 30s background refresh
        
        // Real-time synchronization
        const channel = supabase
            .channel('dashboard-sync')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'clinic_queues' }, () => fetchData(true))
            .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => fetchData(true))
            .subscribe((status, err) => {
                if (err) console.error('Realtime subscription error:', err);
            });

        return () => {
            clearInterval(interval);
            void supabase.removeChannel(channel);
        };
    }, [fetchData]);

    const handleUpdateStatus = async (appointment: AppointmentEntry, newStatus: string) => {
        try {
            await clinicService.updateAppointmentStatus(appointment.source, appointment.id, newStatus);
            // Optimistic update
            setAppointments(prev => prev.map(a => a.id === appointment.id ? { ...a, status: newStatus } : a));
            // Trigger background refresh for stats
            void fetchData(true);
        } catch (err) {
            console.error("Status update failed:", err);
        }
    };

    const handlePrintReceipt = async (appointmentId: string) => {
        try {
            const data = await clinicService.getWalkinForReceipt(appointmentId);
            const html = generateWalkinReceiptHTML(data);
            const win = window.open('', '_blank');
            if (win) {
                win.document.write(html);
                win.document.close();
            }
        } catch (error) {
            console.error("Failed to generate receipt:", error);
        }
    };

    const filteredAppointments = appointments.filter(a => {
        if (filterDoctor !== "all" && a.doctor_id !== filterDoctor) return false;
        if (filterSource !== "all" && a.source !== filterSource) return false;
        if (filterStatus !== "all" && a.status !== filterStatus) return false;
        return true;
    });

    if (loading && !stats) {
        return (
            <div className="space-y-8 p-4">
                <div className="h-20 w-1/3 bg-slate-100 animate-pulse rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <LoadingSkeleton />
                    <LoadingSkeleton />
                    <LoadingSkeleton />
                    <LoadingSkeleton />
                </div>
            </div>
        );
    }

    if (error && !stats) {
        return (
            <div className="bg-red-50 border border-red-100 rounded-3xl p-8 max-w-2xl mx-auto flex flex-col items-center text-center gap-4 animate-in fade-in zoom-in-95 duration-500">
                <div className="bg-red-100 p-4 rounded-full">
                    <AlertCircle className="w-10 h-10 text-red-600" />
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-black text-red-900 tracking-tight">Telemetry Sync Delayed</h3>
                    <p className="text-red-700 font-medium max-w-sm mx-auto">We're having trouble connecting to the clinical telemetry server. This usually resolves automatically.</p>
                </div>
                <Button 
                    variant="outline" 
                    className="border-red-200 text-red-700 hover:bg-red-100 rounded-2xl px-8 h-12 font-bold mt-2"
                    onClick={() => fetchData()}
                >
                    Retry Connection
                </Button>
            </div>
        );
    }

    if (!stats) return null;

    const statCards = [
        { 
            label: "Total Today", 
            value: stats.today_total, 
            icon: Activity, 
            color: "text-slate-600", 
            bg: "bg-slate-100",
            description: "Walk-ins + Marketplace"
        },
        { 
            label: "Waiting Now", 
            value: stats.today_waiting, 
            icon: Clock, 
            color: "text-amber-600", 
            bg: "bg-amber-50",
            description: "Active walk-in queue" 
        },
        { 
            label: "Completed", 
            value: stats.today_completed, 
            icon: ShieldCheck, 
            color: "text-green-600", 
            bg: "bg-green-50",
            description: "Treated today"
        },
        { 
            label: "No Shows", 
            value: stats.today_no_show, 
            icon: Users, 
            color: "text-red-600", 
            bg: "bg-red-50",
            description: "Missed appointments"
        },
    ];

    const chartData = stats.daily_counts.map(d => ({
        date: new Date(d.date).toLocaleDateString('en-IN', { 
            day: 'numeric', month: 'short' 
        }),
        'Walk-in': d.walkin,
        'Marketplace': d.marketplace
    }));

    return (
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
            <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tighter text-slate-900 flex items-center gap-3">
                        Operations Overview
                        {loading && <RefreshCw className="w-5 h-5 animate-spin text-slate-300" />}
                    </h1>
                    <p className="text-slate-500 font-medium">Real-time clinical telemetry and marketplace performance.</p>
                </div>
                <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => fetchData()} 
                    disabled={loading}
                    className="rounded-full hover:bg-slate-100"
                >
                    <RefreshCw className={cn("w-5 h-5 text-slate-400", loading && "animate-spin text-primary")} />
                </Button>
            </div>

            {lowBalance && (
                <div className="bg-red-50 border border-red-100 rounded-3xl p-6 flex items-center gap-6 animate-in slide-in-from-top duration-500">
                    <div className="bg-red-100 p-4 rounded-2xl">
                        <AlertCircle className="w-8 h-8 text-red-600" />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-black text-red-900 tracking-tight">Wallet Credit Alert</h3>
                        <p className="text-red-700 font-medium">Your balance is low. Automated WhatsApp tokens may stop for walk-in patients soon.</p>
                    </div>
                    <Button 
                        variant="default" 
                        className="bg-red-600 hover:bg-red-700 rounded-2xl px-8 h-12 font-bold"
                        onClick={() => window.location.href = '/clinic/wallet'}
                    >
                        Recharge Now
                    </Button>
                </div>
            )}

            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((stat, i) => (
                    <Card key={i} className="border-slate-100 shadow-sm rounded-[1.5rem] overflow-hidden group hover:shadow-md transition-all duration-300">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 px-6 pt-6">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{stat.label}</CardTitle>
                            <div className={`${stat.bg} p-2 rounded-xl transition-colors group-hover:bg-opacity-80`}>
                                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent className="px-6 pb-6 pt-2">
                            <div className="text-3xl font-black text-slate-900 tracking-tighter">{stat.value}</div>
                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase flex items-center gap-1">
                                {stat.description}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid lg:grid-cols-12 gap-8">
                {/* Volume Trends Chart */}
                <Card className="lg:col-span-8 border-slate-200/60 shadow-md rounded-[2rem] overflow-hidden">
                    <CardHeader className="pb-6 border-b border-slate-100 flex flex-row items-center justify-between px-8 py-6">
                        <div className="space-y-1">
                            <CardTitle className="text-xl font-bold flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-green-600" /> Patient Flow Metrics
                            </CardTitle>
                            <CardDescription className="font-medium">30-day volume breakdown</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="h-[350px] pt-8 px-4 pb-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                                <XAxis 
                                    dataKey="date" 
                                    tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }} 
                                    tickLine={false}
                                    axisLine={false}
                                    interval="preserveStartEnd"
                                />
                                <YAxis 
                                    tick={{ fontSize: 10, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                />
                                <Tooltip 
                                    contentStyle={{ 
                                        fontSize: 12,
                                        fontWeight: 700,
                                        borderRadius: '16px',
                                        border: 'none',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'
                                    }} 
                                    cursor={{ fill: 'hsl(var(--muted))', opacity: 0.1 }}
                                />
                                <Legend 
                                    verticalAlign="top" 
                                    align="right" 
                                    iconType="circle"
                                    wrapperStyle={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', paddingBottom: 20 }} 
                                />
                                <Bar dataKey="Walk-in" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} barSize={12} />
                                <Bar dataKey="Marketplace" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={12} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <div className="lg:col-span-4 space-y-8">
                    {/* Wallet Performance */}
                    <Card className="border-slate-200/60 shadow-md rounded-[2rem] overflow-hidden">
                        <CardHeader className="pb-4 border-b border-slate-100 flex flex-row items-center justify-between px-8 pt-8">
                            <div className="space-y-1">
                                <CardTitle className="text-lg font-bold flex items-center gap-2">
                                    <Wallet className="w-5 h-5 text-primary" /> Wallet Balance
                                </CardTitle>
                                <CardDescription className="font-semibold">Conversation Credits</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8">
                            <div className="space-y-6">
                                <div className="flex items-center justify-between p-6 bg-primary/10/50 rounded-3xl border border-primary/10/50">
                                    <div>
                                        <div className="text-[10px] text-primary/70 uppercase font-black tracking-[0.2em]">Available INR</div>
                                        <div className="text-3xl font-black text-slate-900 tracking-tighter">₹{stats.wallet_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-[10px] text-primary/70 uppercase font-black tracking-widest">Est. Conversations</div>
                                        <div className="text-xl font-black text-primary">~{Math.floor(stats.wallet_balance / 7)}</div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-[10px] font-black text-slate-400 uppercase">Usage Threshold</span>
                                        <span className="text-[10px] font-black text-primary uppercase">Healthy</span>
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div className={cn(
                                            "h-full transition-all duration-1000",
                                            stats.wallet_balance > 500 ? "bg-green-500 w-full" : 
                                            stats.wallet_balance > 100 ? "bg-amber-500 w-1/2" :
                                            "bg-red-500 w-1/5"
                                        )} />
                                    </div>
                                </div>
                                <p className="text-[11px] text-slate-400 text-center font-bold italic leading-relaxed px-4">
                                    WhatsApp wallet logic applies Rs. 7 deduction per successful token delivery.
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Revenue Split Card */}
                    <Card className="border-slate-200/60 shadow-md rounded-[2rem] overflow-hidden">
                        <CardHeader className="pb-4 border-b border-slate-100 px-8 pt-8">
                            <CardTitle className="text-lg font-bold flex items-center gap-2">
                                <ShoppingBag className="w-5 h-5 text-green-600" /> Revenue Split
                            </CardTitle>
                            <CardDescription className="font-semibold">Current week performance</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8">
                            <div className="space-y-4">
                                <div className="flex justify-between items-center group">
                                    <span className="text-sm font-bold text-slate-500 group-hover:text-slate-900 transition-colors">Walk-in Collections</span>
                                    <span className="font-black text-slate-900">
                                        ₹{stats.week_revenue_walkin.toLocaleString('en-IN')}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center group">
                                    <span className="text-sm font-bold text-slate-500 group-hover:text-slate-900 transition-colors">Marketplace Payouts</span>
                                    <span className="font-black text-slate-900">
                                        ₹{stats.week_revenue_marketplace.toLocaleString('en-IN')}
                                    </span>
                                </div>
                                <Separator className="my-2 bg-slate-100" />
                                <div className="flex justify-between items-center pt-2">
                                    <span className="text-base font-black text-slate-900 uppercase tracking-tight">Total Yield</span>
                                    <span className="text-xl font-black text-green-600 tracking-tighter">
                                        ₹{(stats.week_revenue_walkin + stats.week_revenue_marketplace).toLocaleString('en-IN')}
                                    </span>
                                </div>
                                <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Visibility Status</p>
                                    <div className="flex items-center justify-center gap-2 mt-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                        <span className="text-xs font-black text-green-700">Marketplace Profile Active</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Unified Appointment Board */}
            <Card className="border-slate-200/60 shadow-md rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/30">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-1">
                            <CardTitle className="text-2xl font-black tracking-tight text-slate-900">Unified Appointment Board</CardTitle>
                            <CardDescription className="text-slate-500 font-medium">Consolidated view of all marketplace and walk-in patients for today.</CardDescription>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-3">
                            <select 
                                value={filterDoctor}
                                onChange={(e) => setFilterDoctor(e.target.value)}
                                className="h-10 px-4 rounded-xl border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                            >
                                <option value="all">All Doctors</option>
                                {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>

                            <select 
                                value={filterSource}
                                onChange={(e) => setFilterSource(e.target.value)}
                                className="h-10 px-4 rounded-xl border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                            >
                                <option value="all">All Sources</option>
                                <option value="walkin">Walk-in Only</option>
                                <option value="marketplace">Marketplace Only</option>
                            </select>

                            <select 
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="h-10 px-4 rounded-xl border-slate-200 text-xs font-bold bg-white focus:ring-2 focus:ring-primary/20 outline-none"
                            >
                                <option value="all">All Status</option>
                                <option value="waiting">Waiting</option>
                                <option value="arrived">Arrived</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-8">
                    {filteredAppointments.length === 0 ? (
                        <div className="py-20">
                            <EmptyState
                                icon={Users}
                                title="No matching appointments"
                                description="Adjust your filters or wait for new patients to arrive today."
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {filteredAppointments.map((app) => (
                                <AppointmentCard
                                    key={`${app.source}-${app.id}`}
                                    id={app.id}
                                    token={app.token}
                                    source={app.source}
                                    patientName={app.patient_name}
                                    doctorName={app.doctor_name}
                                    timeSlot={app.source === 'walkin' ? 'Walk-in' : new Date(app.appointment_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                    waitTime={app.status === 'waiting' ? `${app.wait_minutes}m` : undefined}
                                    status={app.status as any}
                                    onComplete={() => handleUpdateStatus(app, 'completed')}
                                    onNoShow={() => handleUpdateStatus(app, 'cancelled')}
                                    onCall={() => console.log("Call patient:", app.patient_phone)}
                                    showReceipt={app.source === 'walkin'}
                                    onPrintReceipt={() => handlePrintReceipt(app.id)}
                                />
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
