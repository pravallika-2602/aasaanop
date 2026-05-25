import { useState, useEffect, useCallback } from "react";
import { 
    TrendingUp, Users, DollarSign, Calendar, Download, 
    Filter, FileText, ChevronRight, ArrowRight, Printer,
    CalendarDays, BarChart, PieChart, ShoppingBag, CreditCard
} from "lucide-react";
import { 
    BarChart as ReBarChart, Bar, ResponsiveContainer, 
    XAxis, YAxis, Tooltip as ReTooltip, Legend as ReLegend, 
    Cell, CartesianGrid 
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { 
    Table, TableBody, TableCell, TableHead, 
    TableHeader, TableRow 
} from "@/shared/components/ui/table";
import { 
    Select, SelectContent, SelectItem, 
    SelectTrigger, SelectValue 
} from "@/shared/components/ui/select";
import { DatePicker } from "@/shared/components/ui/date-picker";
import { LoadingSkeleton, EmptyState } from "@/shared/components/ui";
import { cn } from "@/lib/utils";
import { authService } from "@/modules/auth/auth.service";
import { clinicService, RevenueReport } from "@/modules/clinic/clinic.service";
import { format } from "date-fns";

export default function Reports() {
    const [loading, setLoading] = useState(true);
    const [reportData, setReportData] = useState<RevenueReport | null>(null);
    const [period, setPeriod] = useState("today");
    const [dateRange, setDateRange] = useState({
        from: new Date(),
        to: new Date()
    });

    const fetchReport = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            
            if (!clinicId) return;

            // Calculate dates based on period
            let from = new Date();
            let to = new Date();

            if (period === "week") {
                from.setDate(from.getDate() - 7);
            } else if (period === "month") {
                from.setMonth(from.getMonth() - 1);
            } else if (period === "custom") {
                from = dateRange.from;
                to = dateRange.to;
            }

            const report = await clinicService.getRevenueReport(
                clinicId,
                from.toISOString().split('T')[0],
                to.toISOString().split('T')[0]
            );
            setReportData(report);
        } catch (error) {
            console.error("Failed to fetch report:", error);
        } finally {
            setLoading(false);
        }
    }, [period, dateRange]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const handleExportCSV = () => {
        if (!reportData) return;

        const headers = ["Date", "Patient", "Doctor", "Fee", "Source", "Mode", "Status"];
        const rows = [
            ...reportData.walkin_transactions.map(t => [t.date, t.patient_name, t.doctor_name, t.fee, "Walk-in", t.payment_mode, t.status]),
            ...reportData.marketplace_transactions.map(t => [t.date, t.patient_name, t.doctor_name, t.fee, "Marketplace", "Card/UPI", t.status])
        ];

        const csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n"
            + rows.map(e => e.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `revenue_report_${format(new Date(), 'yyyy-MM-dd')}.csv`);
        document.body.appendChild(link);
        link.click();
    };

    if (loading && !reportData) {
        return (
            <div className="space-y-8 p-8 max-w-7xl mx-auto">
                <div className="flex justify-between items-center">
                    <div className="h-10 w-48 bg-slate-100 animate-pulse rounded-xl" />
                    <div className="h-10 w-64 bg-slate-100 animate-pulse rounded-xl" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => <LoadingSkeleton key={i} />)}
                </div>
                <div className="h-[400px] w-full bg-slate-50 animate-pulse rounded-[2rem]" />
            </div>
        );
    }

    if (!reportData) return null;

    const summaryCards = [
        { label: "Total Patients", value: reportData.total_patients, icon: Users, color: "text-primary", bg: "bg-primary/10" },
        { label: "Walk-in Rev", value: `₹${reportData.total_walkin_revenue.toLocaleString()}`, icon: DollarSign, color: "text-green-600", bg: "bg-green-50" },
        { label: "Marketplace Rev", value: `₹${reportData.total_marketplace_revenue.toLocaleString()}`, icon: ShoppingBag, color: "text-primary", bg: "bg-primary/10" },
        { label: "Loss (Cancel/No Show)", value: reportData.total_cancellations + reportData.total_no_shows, icon: TrendingUp, color: "text-red-600", bg: "bg-red-50" },
    ];

    const chartData = reportData.daily_breakdown.map(d => ({
        name: format(new Date(d.date), 'dd MMM'),
        Walkin: d.walkin_revenue,
        Marketplace: d.marketplace_revenue
    }));

    return (
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tighter text-slate-900">Revenue Analytics</h1>
                    <p className="text-slate-500 font-medium">Detailed financial breakdown and patient traffic reports.</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Tabs value={period} onValueChange={setPeriod} className="bg-slate-100 p-1 rounded-xl">
                        <TabsList className="bg-transparent border-none">
                            <TabsTrigger value="today" className="rounded-lg font-bold text-xs px-4">Today</TabsTrigger>
                            <TabsTrigger value="week" className="rounded-lg font-bold text-xs px-4">Last 7d</TabsTrigger>
                            <TabsTrigger value="month" className="rounded-lg font-bold text-xs px-4">Last 30d</TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <Button 
                        variant="outline" 
                        onClick={handleExportCSV}
                        className="rounded-xl font-bold border-slate-200 gap-2 h-11"
                    >
                        <Download className="w-4 h-4" />
                        Export
                    </Button>
                </div>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {summaryCards.map((card, i) => (
            <Card key={i} className="border-slate-100 shadow-sm rounded-[1.5rem] overflow-hidden group hover:shadow-md transition-all duration-300">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 px-6 pt-6">
                            <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{card.label}</CardTitle>
                            <div className={`${card.bg} p-2 rounded-xl`}>
                                <card.icon className={`w-4 h-4 ${card.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent className="px-6 pb-6 pt-2">
                            <div className="text-2xl font-black text-slate-900 tracking-tighter">{card.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Daily Revenue Chart */}
            <Card className="border-slate-200/60 shadow-md rounded-[2rem] overflow-hidden">
                <CardHeader className="px-8 pt-8 pb-4">
                    <CardTitle className="text-xl font-bold flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-green-600" /> Revenue Growth
                    </CardTitle>
                    <CardDescription className="font-medium">Daily split between Walk-in and Marketplace revenue</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px] px-4 pb-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <ReBarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="name" 
                                tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                                dy={10}
                            />
                            <YAxis 
                                tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
                                axisLine={false}
                                tickLine={false}
                                dx={-10}
                            />
                            <ReTooltip 
                                cursor={{ fill: '#f8fafc' }}
                                contentStyle={{ 
                                    borderRadius: '16px', 
                                    border: 'none', 
                                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                    fontWeight: 700,
                                    fontSize: '12px'
                                }}
                            />
                            <ReLegend 
                                verticalAlign="top" 
                                align="right" 
                                iconType="circle"
                                wrapperStyle={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', paddingBottom: '20px' }}
                            />
                            <Bar dataKey="Walkin" name="Walk-in" fill="#22c55e" radius={[4, 4, 0, 0]} barSize={24} />
                            <Bar dataKey="Marketplace" name="Marketplace" fill="#2389b5" radius={[4, 4, 0, 0]} barSize={24} />
                        </ReBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Detailed Transaction Tables */}
            <Card className="border-slate-200/60 shadow-md rounded-[2.5rem] overflow-hidden">
                <Tabs defaultValue="walkin" className="w-full">
                    <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/30">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <CardTitle className="text-xl font-black tracking-tight text-slate-900">Transaction Ledger</CardTitle>
                            <TabsList className="bg-slate-200/50 p-1 rounded-xl h-11">
                                <TabsTrigger value="walkin" className="rounded-lg font-bold text-xs h-full px-6">Walk-in</TabsTrigger>
                                <TabsTrigger value="marketplace" className="rounded-lg font-bold text-xs h-full px-6">Marketplace</TabsTrigger>
                                <TabsTrigger value="doctors" className="rounded-lg font-bold text-xs h-full px-6">By Doctor</TabsTrigger>
                            </TabsList>
                        </div>
                    </CardHeader>
                    
                    <CardContent className="p-0">
                        <TabsContent value="walkin" className="m-0">
                            <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow className="hover:bg-transparent border-slate-100">
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest pl-8">Token</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Patient</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Doctor</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Mode</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-right pr-8">Fee</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reportData.walkin_transactions.map((tx) => (
                                        <TableRow key={tx.id} className="border-slate-50 hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="font-mono text-xs font-bold pl-8 text-primary">{tx.token}</TableCell>
                                            <TableCell className="font-bold text-slate-700">{tx.patient_name}</TableCell>
                                            <TableCell className="text-slate-500 font-medium">Dr. {tx.doctor_name}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-[10px] font-black uppercase tracking-tight border-slate-200 text-slate-500">
                                                    {tx.payment_mode}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-black text-slate-900 pr-8">₹{tx.fee}</TableCell>
                                        </TableRow>
                                    ))}
                                    {reportData.walkin_transactions.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-40 text-center">
                                                <p className="text-slate-400 font-medium text-sm">No walk-in transactions found for this period.</p>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                            </div>
                        </TabsContent>

                        <TabsContent value="marketplace" className="m-0">
                            <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow className="hover:bg-transparent border-slate-100">
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest pl-8">Date</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Patient</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Doctor</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Net Payout</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-right pr-8">Total Fee</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reportData.marketplace_transactions.map((tx) => (
                                        <TableRow key={tx.id} className="border-slate-50 hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="text-xs font-bold pl-8 text-slate-500">{format(new Date(tx.date), 'dd MMM')}</TableCell>
                                            <TableCell className="font-bold text-slate-700">{tx.patient_name}</TableCell>
                                            <TableCell className="text-slate-500 font-medium">Dr. {tx.doctor_name}</TableCell>
                                            <TableCell className="font-black text-green-600">₹{tx.net_payout}</TableCell>
                                            <TableCell className="text-right font-black text-slate-900 pr-8">₹{tx.fee}</TableCell>
                                        </TableRow>
                                    ))}
                                    {reportData.marketplace_transactions.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-40 text-center">
                                                <p className="text-slate-400 font-medium text-sm">No marketplace transactions found for this period.</p>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                            </div>
                        </TabsContent>

                        <TabsContent value="doctors" className="m-0">
                            <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow className="hover:bg-transparent border-slate-100">
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest pl-8">Doctor</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Walk-in Count</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest">Marketplace Count</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-right pr-8">Total Revenue Generated</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {reportData.doctor_breakdown.map((dr) => (
                                        <TableRow key={dr.doctor_id} className="border-slate-50 hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="font-bold text-slate-900 pl-8">Dr. {dr.doctor_name}</TableCell>
                                            <TableCell className="text-slate-600 font-medium">{dr.walkin_patients} patients</TableCell>
                                            <TableCell className="text-slate-600 font-medium">{dr.marketplace_patients} bookings</TableCell>
                                            <TableCell className="text-right font-black text-primary pr-8">₹{dr.walkin_revenue + dr.marketplace_revenue}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            </div>
                        </TabsContent>
                    </CardContent>
                </Tabs>
            </Card>
        </div>
    );
}
