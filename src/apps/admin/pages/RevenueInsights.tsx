import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Activity,
    ArrowUpRight,
    ArrowDownRight,
    IndianRupee,
    CreditCard,
    History,
    RefreshCw,
    Building2,
    Stethoscope
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";

import { adminService } from "@/modules/admin/admin.service";

interface RevenueLog {
    id: string;
    booking_id: string;
    entity_id: string;
    entity_type: 'hospital' | 'clinic';
    gross_amount: number;
    commission_amount: number;
    net_amount: number;
    status: string;
    created_at: string;
    hospitals?: { name: string };
    clinics?: { name: string };
}

export default function FinancialInsights() {
    const [logs, setLogs] = useState<RevenueLog[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const fetchRevenue = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch logs with entity names
            const { data, error } = await adminService.getRevenueLogs();

            if (error) throw error;
            setLogs((data as RevenueLog[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Fetch error";
            toast({ title: "Fetch Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchRevenue();
    }, [fetchRevenue]);

    const totals = logs.reduce((acc, curr) => ({
        gross: acc.gross + Number(curr.gross_amount),
        commission: acc.commission + Number(curr.commission_amount),
        net: acc.net + Number(curr.net_amount)
    }), { gross: 0, commission: 0, net: 0 });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Financial Ledger</h1>
                    <p className="text-sm text-slate-500">Real-time revenue tracking and commission logs</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchRevenue} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Data
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid md:grid-cols-3 gap-4">
                <Card className="bg-white border-slate-200">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase font-bold tracking-wider">Gross Transaction Volume</CardDescription>
                        <CardTitle className="text-2xl flex items-center gap-2">
                            <IndianRupee className="w-5 h-5 text-slate-400" />
                            {totals.gross.toLocaleString()}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-[10px] text-green-600 font-medium flex items-center gap-1">
                            <ArrowUpRight className="w-3 h-3" /> Live Processing
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-slate-900 border-slate-800 text-white">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase font-bold tracking-wider text-slate-400">Platform Commission</CardDescription>
                        <CardTitle className="text-2xl flex items-center gap-2">
                            <IndianRupee className="w-5 h-5 text-primary" />
                            {totals.commission.toLocaleString()}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-[10px] text-primary font-medium flex items-center gap-1">
                            <Activity className="w-3 h-3" /> Revenue Share (15%)
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-white border-slate-200">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-xs uppercase font-bold tracking-wider">Payout Liability</CardDescription>
                        <CardTitle className="text-2xl flex items-center gap-2 text-slate-600">
                            <IndianRupee className="w-5 h-5 text-slate-300" />
                            {totals.net.toLocaleString()}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                            <CreditCard className="w-3 h-3" /> To be settled
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid w-[400px] grid-cols-3 mb-4">
                    <TabsTrigger value="all">All Logs</TabsTrigger>
                    <TabsTrigger value="hospital">Hospitals</TabsTrigger>
                    <TabsTrigger value="clinic">Clinics</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-4">
                    <Card className="border-slate-200">
                        <CardHeader className="px-6 py-4 border-b border-slate-100">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <History className="w-4 h-4 text-slate-400" /> Recent Transactions
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0 overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-100">
                                        <th className="px-6 py-3 text-[10px] uppercase font-bold text-slate-500">Date</th>
                                        <th className="px-6 py-3 text-[10px] uppercase font-bold text-slate-500">Facility</th>
                                        <th className="px-6 py-3 text-[10px] uppercase font-bold text-slate-500">Gross</th>
                                        <th className="px-6 py-3 text-[10px] uppercase font-bold text-slate-500 text-primary">Platform %</th>
                                        <th className="px-6 py-3 text-[10px] uppercase font-bold text-slate-500">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map((log) => (
                                        <tr key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 text-xs text-slate-500">
                                                {new Date(log.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-2">
                                                    {log.entity_type === 'hospital' ? <Building2 className="w-3 h-3 text-slate-400" /> : <Stethoscope className="w-3 h-3 text-slate-400" />}
                                                    <span className="text-xs font-semibold text-slate-900">
                                                        {log.hospitals?.name || log.clinics?.name || 'Unknown Entity'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-xs font-medium text-slate-900">₹{log.gross_amount}</td>
                                            <td className="px-6 py-4 text-xs font-bold text-primary">₹{log.commission_amount}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${log.status === 'collected' ? 'bg-green-100 text-green-700' :
                                                    log.status === 'refunded' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                                                    }`}>
                                                    {log.status.toUpperCase()}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {logs.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">
                                                No revenue logs found. Confirm bookings to see ledger entries.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
