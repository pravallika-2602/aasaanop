import { useState, useEffect, useCallback } from "react";
import { 
    TrendingUp, Users, DollarSign, Calendar, Download, 
    Filter, FileText, ChevronRight, ArrowRight, Printer,
    CalendarDays, BarChart, PieChart, ShoppingBag, CreditCard,
    ArrowUpRight, ArrowDownRight, Wallet, Receipt
} from "lucide-react";
import { 
    AreaChart, Area, ResponsiveContainer, 
    XAxis, YAxis, Tooltip as ReTooltip, Legend as ReLegend, 
    Cell, CartesianGrid 
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { 
    Table, TableBody, TableCell, TableHead, 
    TableHeader, TableRow 
} from "@/shared/components/ui/table";
import { LoadingSkeleton, EmptyState } from "@/shared/components/ui";
import { cn } from "@/lib/utils";
import { authService } from "@/modules/auth/auth.service";
import { doctorService, type EarningsReport } from "@/modules/doctor/doctor.service";
import { format, subDays, startOfMonth, endOfMonth, startOfQuarter } from "date-fns";

export default function Earnings() {
    const [loading, setLoading] = useState(true);
    const [reportData, setReportData] = useState<EarningsReport | null>(null);
    const [period, setPeriod] = useState("month");
    
    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            // Calculate dates based on period
            const now = new Date();
            let from = startOfMonth(now);
            let to = now;

            if (period === "week") {
                from = subDays(now, 7);
            } else if (period === "quarter") {
                from = startOfQuarter(now);
            }

            const report = await doctorService.getEarnings(
                doctorId,
                from.toISOString().split('T')[0],
                to.toISOString().split('T')[0]
            );
            setReportData(report);
        } catch (error) {
            console.error("Failed to fetch earnings report:", error);
        } finally {
            setLoading(false);
        }
    }, [period]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleExportCSV = () => {
        if (!reportData) return;

        const headers = ["Date", "Patient", "Gross Fee", "Gateway Deduction", "Net Payout", "Payout Status"];
        const rows = reportData.transactions.map(t => [
            format(new Date(t.appointment_time), 'yyyy-MM-dd HH:mm'),
            t.patient_name,
            t.gross_fee,
            t.gateway_deduction,
            t.net_payout,
            t.payout_status
        ]);

        const csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n"
            + rows.map(e => e.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `earnings_report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        document.body.appendChild(link);
        link.click();
    };

    if (loading && !reportData) {
        return (
            <div className="space-y-8 p-4 max-w-2xl mx-auto">
                <div className="flex justify-between items-center">
                    <div className="h-8 w-32 bg-slate-100 animate-pulse rounded-lg" />
                    <div className="h-8 w-40 bg-slate-100 animate-pulse rounded-lg" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    {[1, 2].map(i => <div key={i} className="h-24 bg-slate-50 animate-pulse rounded-2xl" />)}
                </div>
                <div className="h-[300px] w-full bg-slate-50 animate-pulse rounded-3xl" />
            </div>
        );
    }

    if (!reportData) return null;

    const summaryCards = [
        { 
            label: "Net Earnings", 
            value: `₹${reportData.total_earned.toLocaleString('en-IN')}`, 
            sub: `${reportData.total_consultations} consultations`,
            icon: DollarSign, 
            color: "text-green-600", 
            bg: "bg-green-50" 
        },
        { 
            label: "Pending Payout", 
            value: `₹${reportData.pending_payout.toLocaleString('en-IN')}`, 
            sub: "Next cycle: Monday",
            icon: Wallet, 
            color: "text-amber-600", 
            bg: "bg-amber-50" 
        }
    ];

    const chartData = reportData.daily_earnings.map(d => ({
        name: format(new Date(d.date), 'dd MMM'),
        Amount: d.net_amount
    }));

    return (
        <div className="space-y-6 max-w-2xl mx-auto px-4 py-6 animate-in fade-in duration-500">
            {/* Header Area */}
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-black tracking-tight text-slate-900">Earnings</h1>
                    <Button 
                        variant="outline" 
                        size="sm"
                        onClick={handleExportCSV}
                        className="rounded-xl font-bold border-slate-200 gap-2 h-9"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Export
                    </Button>
                </div>

                <Tabs value={period} onValueChange={setPeriod} className="w-full">
                    <TabsList className="grid grid-cols-3 bg-slate-100/50 p-1 rounded-xl h-10">
                        <TabsTrigger value="week" className="rounded-lg font-bold text-[10px] uppercase">Last 7d</TabsTrigger>
                        <TabsTrigger value="month" className="rounded-lg font-bold text-[10px] uppercase">Month</TabsTrigger>
                        <TabsTrigger value="quarter" className="rounded-lg font-bold text-[10px] uppercase">Quarter</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 gap-4">
                {summaryCards.map((card, i) => (
                    <Card key={i} className="border-slate-100 shadow-sm rounded-3xl overflow-hidden bg-white">
                        <CardHeader className="flex flex-row items-center justify-between pb-1 space-y-0 px-5 pt-5">
                            <CardTitle className="text-[9px] font-black uppercase tracking-[0.1em] text-slate-400">{card.label}</CardTitle>
                            <div className={`${card.bg} p-1.5 rounded-lg`}>
                                <card.icon className={`w-3.5 h-3.5 ${card.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent className="px-5 pb-5">
                            <div className="text-xl font-black text-slate-900 tracking-tight">{card.value}</div>
                            <div className="text-[10px] font-bold text-slate-400 mt-0.5">{card.sub}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Daily Revenue Chart */}
            <Card className="border-slate-100 shadow-sm rounded-[2rem] overflow-hidden bg-white">
                <CardHeader className="px-6 pt-6 pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-primary" /> Revenue Growth
                    </CardTitle>
                </CardHeader>
                <CardContent className="h-[240px] px-2 pb-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="name" 
                                tick={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                                dy={10}
                            />
                            <YAxis 
                                tick={{ fontSize: 9, fontWeight: 700, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                                dx={-5}
                            />
                            <ReTooltip 
                                cursor={{ stroke: '#e2e8f0', strokeWidth: 1 }}
                                contentStyle={{ 
                                    borderRadius: '12px', 
                                    border: 'none', 
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                    fontWeight: 700,
                                    fontSize: '11px'
                                }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="Amount" 
                                stroke="#6366f1" 
                                strokeWidth={3}
                                fillOpacity={1} 
                                fill="url(#colorAmount)" 
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Mobile Transaction List */}
            <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-slate-400" /> Recent Transactions
                    </h3>
                    <Badge variant="secondary" className="bg-slate-100 text-[10px] font-bold">
                        {reportData.transactions.length} items
                    </Badge>
                </div>

                <div className="space-y-3">
                    {reportData.transactions.map((tx) => (
                        <div key={tx.id} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between shadow-sm">
                            <div className="space-y-1">
                                <div className="text-xs font-black text-slate-800">{tx.patient_name}</div>
                                <div className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                    <Calendar className="w-2.5 h-2.5" />
                                    {format(new Date(tx.appointment_time), 'dd MMM, hh:mm a')}
                                </div>
                            </div>
                            <div className="text-right space-y-1">
                                <div className="text-sm font-black text-primary">₹{tx.net_payout}</div>
                                <Badge className={cn(
                                    "text-[8px] px-1.5 py-0 font-black uppercase tracking-wider",
                                    tx.payout_status === 'pending' ? "bg-amber-50 text-amber-600" : "bg-green-50 text-green-600"
                                )}>
                                    {tx.payout_status}
                                </Badge>
                            </div>
                        </div>
                    ))}

                    {reportData.transactions.length === 0 && (
                        <div className="bg-slate-50/50 border-2 border-dashed border-slate-100 rounded-3xl py-12 text-center">
                            <p className="text-slate-400 font-bold text-xs">No transactions recorded</p>
                            <p className="text-[10px] text-slate-300 mt-1">Earnings from marketplace bookings appear here.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
