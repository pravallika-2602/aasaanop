import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { Banknote, ShieldCheck, Download, CalendarDays, ExternalLink } from "lucide-react";

interface Subscription {
    id: string;
    plan_tier: string;
    status: string;
    auto_renew: boolean;
    current_period_start: string;
    current_period_end: string;
}

interface Invoice {
    id: string;
    amount: number;
    currency: string;
    description: string;
    invoice_url: string;
    status: string;
    created_at: string;
}

import { authService } from "@/modules/auth/auth.service";
import { subscriptionService } from "@/modules/subscription/subscription.service";

export default function Billing() {
    const [sub, setSub] = useState<Subscription | null>(null);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchFinance = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context missing");

            // 1. Fetch Sub
            const { data: subData } = await subscriptionService.getHospitalSubscription(hospitalId);
            if (subData) setSub(subData as Subscription);

            // 2. Fetch Invoices
            const { data: invData } = await subscriptionService.getHospitalBillingHistory(hospitalId);
            if (invData) setInvoices(invData as Invoice[]);

        } catch (err: unknown) {
            toast({ title: "Failed to load financial data", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchFinance();
    }, [fetchFinance]);

    const toggleAutoRenew = async () => {
        if (!sub) return;

        // Optimistic
        setSub({ ...sub, auto_renew: !sub.auto_renew });
        toast({ title: "Updating settings", description: "Attempting to modify subscription renewal state." });

        try {
            const { error } = await subscriptionService.updateAutoRenew(sub.id, !sub.auto_renew);

            if (error) throw error;
            toast({ title: "Updated", description: `Auto-renewal is now ${!sub.auto_renew ? 'Active' : 'Disabled'}.`, variant: "default" });
        } catch (err: unknown) {
            setSub({ ...sub, auto_renew: sub.auto_renew });
            toast({ title: "Update failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const formatDate = (ds: string) => {
        return new Date(ds).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Fiscal Details</h1>
                    <p className="text-sm text-slate-500">Subscription standing, commissions, and invoice ledgers.</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="col-span-1 border-slate-200">
                    <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-green-600" /> Platform Access
                            </CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                        {!sub && !loading && (
                            <div className="text-sm text-slate-500 text-center">No active SaaS subscription located on the ledger. Assuming introductory free tier limit.</div>
                        )}
                        {sub && (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                    <span className="text-sm text-slate-500 font-medium">Agreement Tier</span>
                                    <span className="font-semibold text-slate-900">{sub.plan_tier}</span>
                                </div>
                                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                    <span className="text-sm text-slate-500 font-medium">SaaS Standing</span>
                                    <span className={`capitalize text-xs px-2 py-1 rounded-md font-medium ${sub.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                        {sub.status}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                    <span className="text-sm text-slate-500 font-medium">Billed Next On</span>
                                    <span className="font-semibold text-slate-700">{formatDate(sub.current_period_end)}</span>
                                </div>

                                <div className="pt-4">
                                    <Button
                                        variant={sub.auto_renew ? 'outline' : 'default'}
                                        className={`w-full ${sub.auto_renew ? 'text-red-600 hover:text-red-700 hover:bg-red-50' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                                        onClick={toggleAutoRenew}
                                    >
                                        {sub.auto_renew ? 'Cancel Automatic Renewal' : 'Enable Streamlined Renewal'}
                                    </Button>
                                    <p className="text-xs text-center mt-3 text-slate-400">
                                        {sub.auto_renew ? 'Next payment will be deducted automatically.' : 'Manual intervention required at timeline expiry. Visibility suspended immediately if unpaid.'}
                                    </p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-slate-200">
                    <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between pb-3">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Banknote className="w-5 h-5 text-primary" /> Historic Invoices
                            </CardTitle>
                            <CardDescription>Generated monthly containing subscription and communication charges</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Charge Description</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Sum</TableHead>
                                    <TableHead className="text-right">Download</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {invoices.length === 0 && !loading && (
                                    <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-10">No formal billing items issued yet.</TableCell></TableRow>
                                )}
                                {invoices.map(inv => (
                                    <TableRow key={inv.id}>
                                        <TableCell className="text-sm text-slate-600 font-medium flex items-center gap-2">
                                            <CalendarDays className="w-4 h-4 text-slate-400" />
                                            {formatDate(inv.created_at)}
                                        </TableCell>
                                        <TableCell className="text-slate-900">{inv.description}</TableCell>
                                        <TableCell>
                                            <span className={`text-xs capitalize px-2 py-0.5 rounded-full ${inv.status === 'paid' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
                                                {inv.status}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-slate-700">₹{inv.amount.toLocaleString()}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm" asChild disabled={!inv.invoice_url} className="h-8 w-8 p-0">
                                                {inv.invoice_url ? (
                                                    <a href={inv.invoice_url} target="_blank" rel="noreferrer">
                                                        <Download className="w-4 h-4 text-primary" />
                                                    </a>
                                                ) : (
                                                    <ExternalLink className="w-4 h-4 text-slate-300" />
                                                )}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

        </div>
    );
}
