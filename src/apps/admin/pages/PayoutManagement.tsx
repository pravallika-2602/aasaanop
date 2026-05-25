import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import {
    CreditCard,
    RefreshCw,
    Building2,
    Calendar,
    CheckCircle,
    Clock,
    PlusCircle
} from "lucide-react";

import { adminService } from "@/modules/admin/admin.service";

interface Payout {
    id: string;
    entity_id: string;
    entity_type: 'hospital' | 'clinic';
    amount: number;
    period_month: number;
    period_year: number;
    status: string;
    payment_ref: string | null;
    created_at: string;
    hospitals?: { name: string };
    clinics?: { name: string };
}

export default function PayoutManagement() {
    const [payouts, setPayouts] = useState<Payout[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const { toast } = useToast();

    const fetchPayouts = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getPayoutLogs();

            if (error) throw error;
            setPayouts((data as Payout[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch payouts";
            toast({ title: "Fetch Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    const runGeneration = async () => {
        setGenerating(true);
        try {
            const now = new Date();
            const month = now.getMonth() + 1; // Current month
            const year = now.getFullYear();

            const { data, error } = await adminService.generateMonthlyPayouts(year, month);

            if (error) throw error;

            toast({ title: "Settlements Generated", description: `Processed ${data} facility settlements for ${month}/${year}.` });
            fetchPayouts();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Generation failed";
            toast({ title: "Generation Failed", description: message, variant: "destructive" });
        } finally {
            setGenerating(false);
        }
    };

    const markAsPaid = async (id: string) => {
        try {
            const ref = `SETTLE_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
            const { error } = await adminService.markPayoutAsPaid(id, ref);

            if (error) throw error;
            toast({ title: "Payout Marked as Paid", description: `Reference: ${ref}` });
            fetchPayouts();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Update failed";
            toast({ title: "Update Failed", description: message, variant: "destructive" });
        }
    };

    useEffect(() => {
        void fetchPayouts();
    }, [fetchPayouts]);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Facility Settlements</h1>
                    <p className="text-sm text-slate-500">Manage monthly payouts and net dues for hospitals and clinics</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchPayouts} disabled={loading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Sync
                    </Button>
                    <Button size="sm" className="bg-primary text-white" onClick={runGeneration} disabled={generating}>
                        <PlusCircle className="w-4 h-4 mr-2" />
                        Run Payout Engine
                    </Button>
                </div>
            </div>

            <div className="grid md:grid-cols-4 gap-4">
                <Card className="bg-slate-900 text-white md:col-span-1">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-slate-400 text-[10px] uppercase font-bold">Total Undisbursed</CardDescription>
                        <CardTitle className="text-2xl font-bold">
                            ₹{payouts.filter(p => p.status === 'pending').reduce((a, b) => a + Number(b.amount), 0).toLocaleString()}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-[10px] text-primary flex items-center gap-1 font-bold">
                            <Clock className="w-3 h-3" /> Waiting for bank transfer
                        </div>
                    </CardContent>
                </Card>

                <div className="md:col-span-3">
                    <Card className="border-slate-200">
                        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                                <CreditCard className="w-4 h-4 text-slate-400" /> Settlement Ledger
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow>
                                        <TableHead>Facility</TableHead>
                                        <TableHead>Period</TableHead>
                                        <TableHead>Net Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {payouts.length === 0 && !loading && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-10 text-slate-400 text-sm">
                                                No payout records found. Run the engine to generate current month dues.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {payouts.map((p) => (
                                        <TableRow key={p.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                                    <span className="text-xs font-semibold text-slate-900">
                                                        {p.hospitals?.name || p.clinics?.name || 'Unknown'}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-xs text-slate-600">
                                                    <Calendar className="w-3 h-3 text-slate-300" />
                                                    {monthNames[p.period_month - 1]} {p.period_year}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-bold text-slate-900">₹{Number(p.amount).toLocaleString()}</div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={`text-[10px] font-bold ${p.status === 'paid' ? 'bg-green-50 text-green-600 border-green-200' : 'bg-slate-50 text-slate-500 border-slate-200'
                                                    }`}>
                                                    {p.status.toUpperCase()}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {p.status === 'pending' ? (
                                                    <Button size="sm" variant="outline" className="h-8 text-xs font-bold px-4" onClick={() => markAsPaid(p.id)}>
                                                        MARK PAID
                                                    </Button>
                                                ) : (
                                                    <div className="text-[10px] font-mono text-slate-400">
                                                        {p.payment_ref}
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
