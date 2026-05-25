import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { ShieldAlert, CheckCircle2, XCircle, RefreshCw, Undo2, ArrowUpRight } from "lucide-react";

import { authService } from "@/modules/auth/auth.service";
import { adminService } from "@/modules/admin/admin.service";

interface Booking {
    id: string;
    patient_id: string;
    hospital_id: string;
    doctor_id: string | null;
    amount: number;
    status: string;
    payment_ref: string | null;
    created_at: string;
    patients?: { name: string; phone: string };
    hospitals?: { name: string };
}

export default function RefundManagement() {
    const [disputes, setDisputes] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchDisputes = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getDisputes();

            if (error) throw error;
            setDisputes((data as Booking[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching disputes";
            toast({ title: "Error fetching disputes", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchDisputes();
    }, [fetchDisputes]);

    const processDecision = async (id: string, decision: 'approve' | 'deny') => {
        setProcessingId(id);
        try {
            if (decision === 'approve') {
                const { data: { user } } = await authService.getUser();
                if (!user) throw new Error("Unauthenticated Admin");

                const { error } = await adminService.processRefund(id);

                if (error) throw error;
                toast({ title: "Refund Approved", description: "Ledger updated and booking refunded." });
            } else {
                // Deny: Just move status back to confirmed if it was disputed
                const { error } = await adminService.denyDispute(id);

                if (error) throw error;
                toast({ title: "Dispute Denied", description: "Booking restored to confirmed status." });
            }

            void fetchDisputes();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Processing failed";
            toast({ title: "Processing failed", description: message, variant: "destructive" });
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Refunds & Disputes</h1>
                    <p className="text-sm text-slate-500">Manual review and exception handling for patient transactions</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchDisputes} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/30 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-base flex items-center gap-2">
                            <Undo2 className="w-4 h-4 text-orange-500" /> Pending Review
                        </CardTitle>
                        <CardDescription>Confirmed or disputed bookings for manual intervention</CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-white hover:bg-transparent">
                                <TableHead>Booking & Patient</TableHead>
                                <TableHead>Facility</TableHead>
                                <TableHead>Amount & Reference</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {disputes.length === 0 && !loading && (
                                <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-16">
                                    <ShieldAlert className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                                    <p className="font-medium">No open disputes found</p>
                                    <p className="text-xs text-slate-400 mt-1">Transaction hygiene is looking good!</p>
                                </TableCell></TableRow>
                            )}
                            {disputes.map((dispute) => (
                                <TableRow key={dispute.id} className="group">
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-mono text-[11px] font-bold text-slate-900 flex items-center gap-1">
                                                {dispute.id.slice(0, 8).toUpperCase()}
                                                <ArrowUpRight className="w-2 h-2 text-slate-300" />
                                            </span>
                                            <span className="text-xs font-semibold text-slate-700 mt-1">{dispute.patients?.name || 'Unknown Patient'}</span>
                                            <span className="text-[10px] text-slate-400 font-mono">{dispute.patients?.phone}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-xs font-medium text-slate-700">
                                            {dispute.hospitals?.name || 'Unknown Facility'}
                                        </div>
                                        <div className="text-[10px] text-slate-400 mt-0.5">
                                            {new Date(dispute.created_at).toLocaleDateString()}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-bold text-slate-900">₹{dispute.amount}</div>
                                        <div className="text-[10px] font-mono text-slate-500 bg-slate-50 border border-slate-100 px-1 py-0.5 rounded w-fit mt-1">
                                            {dispute.payment_ref || 'INTERNAL_TXN'}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dispute.status === 'disputed' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                                            dispute.status === 'refund_pending' ? 'bg-amber-50 text-amber-600 border-amber-200' :
                                                'bg-slate-50 text-slate-600 border-slate-200'
                                            }`}>
                                            {dispute.status.replace('_', ' ').toUpperCase()}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right space-x-2">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 text-[11px] text-slate-500 hover:text-red-600 font-bold"
                                            disabled={processingId === dispute.id}
                                            onClick={() => processDecision(dispute.id, 'deny')}
                                        >
                                            DENY
                                        </Button>
                                        <Button
                                            size="sm"
                                            className="h-8 text-[11px] bg-slate-900 hover:bg-slate-800 text-white font-bold px-4"
                                            disabled={processingId === dispute.id}
                                            onClick={() => processDecision(dispute.id, 'approve')}
                                        >
                                            REFUND
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
