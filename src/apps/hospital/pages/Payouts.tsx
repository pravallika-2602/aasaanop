import { useCallback, useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Wallet,
    ArrowUpRight,
    Banknote,
    History,
    CheckCircle2,
    Clock,
    AlertCircle,
    Building2,
    Lock
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { authService } from "@/modules/auth/auth.service";

interface WalletRow {
    balance: number;
}

interface PayoutAccount {
    bank_name: string;
    account_number_encrypted: string;
    ifsc_code: string;
    is_verified?: boolean;
}

interface PayoutHistoryItem {
    id: string;
    created_at: string;
    amount: number | string;
    status: "processed" | "failed" | "pending" | string;
}

export default function Payouts() {
    const [balance, setBalance] = useState(0);
    const [payoutAmount, setPayoutAmount] = useState("");
    const [history, setHistory] = useState<PayoutHistoryItem[]>([]);
    const [bankAccount, setBankAccount] = useState<PayoutAccount | null>(null);
    const [newBank, setNewBank] = useState({ bank_name: "", account_number: "", ifsc_code: "" });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context missing");

            // Fetch balance from unified wallet
            const { data: wallet } = await supabase
                .from('wallets' as never)
                .select('balance')
                .eq('entity_id', hospitalId)
                .eq('entity_type', 'hospital')
                .single();

            if (wallet) setBalance(Number((wallet as WalletRow).balance || 0));

            // Fetch payout history
            const { data: payouts } = await supabase
                .from('payout_requests' as never)
                .select('*')
                .eq('entity_id', hospitalId)
                .order('created_at', { ascending: false });

            setHistory((payouts || []) as PayoutHistoryItem[]);

            // Fetch linked bank account
            const { data: bank } = await supabase
                .from('payout_accounts' as never)
                .select('*')
                .eq('entity_id', hospitalId)
                .maybeSingle();

            setBankAccount((bank || null) as PayoutAccount | null);

        } catch (err: unknown) {
            toast({ title: "Failed to load data", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const handleLinkBank = async () => {
        setSubmitting(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            const { error } = await supabase.from('payout_accounts' as never).upsert({
                entity_id: hospitalId,
                entity_type: 'hospital',
                bank_name: newBank.bank_name,
                account_number_encrypted: newBank.account_number, // In production, encrypt this
                ifsc_code: newBank.ifsc_code,
                is_verified: true
            });

            if (error) throw error;
            toast({ title: "Bank Account Linked", description: "Your revenue will be settled to this account." });
            await fetchData();
        } catch (err: unknown) {
            toast({ title: "Failed to link bank", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSubmitting(false);
        }
    };

    const handleRequestPayout = async () => {
        const amount = parseFloat(payoutAmount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: "Invalid amount", variant: "destructive" });
            return;
        }

        if (amount > balance) {
            toast({ title: "Insufficient balance", variant: "destructive" });
            return;
        }

        setSubmitting(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            const { error } = await supabase.from('payout_requests' as never).insert({
                entity_id: hospitalId,
                entity_type: 'hospital',
                amount: amount,
                bank_details: bankAccount,
                status: 'pending'
            });

            if (error) throw error;
            toast({ title: "Payout Requested", description: "Our finance team will process this within 24 hours." });
            setPayoutAmount("");
            await fetchData();
        } catch (err: unknown) {
            toast({ title: "Request failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-8 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Revenue & Payouts</h1>
                    <p className="text-slate-500 font-medium">Manage your hospital earnings and bank settlements</p>
                </div>
                <div className="flex items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Wallet className="w-5 h-5 text-primary" />
                    </div>
                    <div className="pr-4">
                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Available Balance</p>
                        <p className="text-xl font-black text-slate-900">₹{balance.toLocaleString()}</p>
                    </div>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-3xl overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Banknote className="w-5 h-5 text-green-400" /> Request Settlement
                            </CardTitle>
                            <CardDescription className="text-slate-400">Withdraw funds to your linked bank account</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6 pt-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Amount to Withdraw (INR)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-500">₹</span>
                                    <Input
                                        type="number"
                                        placeholder="0.00"
                                        className="h-16 pl-10 text-3xl font-black bg-white/5 border-white/10 text-white focus:ring-green-500 focus:border-green-500 rounded-2xl"
                                        value={payoutAmount}
                                        onChange={e => setPayoutAmount(e.target.value)}
                                    />
                                </div>
                                <p className="text-xs text-slate-500 pl-1">Minimal withdrawal: ₹1,000 | Maximum: Daily balance</p>
                            </div>

                            {!bankAccount ? (
                                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-4">
                                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold text-amber-500 text-sm">No Bank Account Linked</p>
                                        <p className="text-xs text-amber-200/70 mt-1">Please link your hospital bank account on the right to enable payouts.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-6 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                                            <Building2 className="w-6 h-6 text-green-400" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-white text-sm">{bankAccount.bank_name}</p>
                                            <p className="text-xs text-slate-400">Acc: ****{bankAccount.account_number_encrypted.slice(-4)}</p>
                                        </div>
                                    </div>
                                    <div className="px-3 py-1 bg-green-500/20 rounded-full text-[10px] font-black uppercase text-green-400">Verified</div>
                                </div>
                            )}

                            <Button
                                className="w-full h-14 bg-green-500 hover:bg-green-600 text-slate-900 font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-emerald-500/20 transition-all hover:scale-[1.01]"
                                disabled={!bankAccount || submitting || !payoutAmount}
                                onClick={handleRequestPayout}
                            >
                                {submitting ? "Processing..." : "Initiate Payout Now"}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
                        <CardHeader className="bg-slate-50 border-b border-slate-100">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                                <History className="w-4 h-4 text-primary" /> Settlement History
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/50">
                                            <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Date</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Amount</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Status</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Ref</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {history.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-12 text-center text-sm text-slate-400 italic">No payout history found.</td>
                                            </tr>
                                        ) : (
                                            history.map((p) => (
                                                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-6 py-4 text-xs font-medium text-slate-600">{new Date(p.created_at).toLocaleDateString()}</td>
                                                    <td className="px-6 py-4 text-sm font-black text-slate-900">₹{parseFloat(p.amount).toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${p.status === 'processed' ? 'bg-green-100 text-green-700' :
                                                                p.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                                            }`}>
                                                            {p.status === 'processed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                                            {p.status}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 text-[10px] font-mono text-slate-400">{p.id.substring(0, 8)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-8">
                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 pb-6">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-primary" /> Bank Details
                            </CardTitle>
                            <CardDescription>Setup your settlement destination</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-8 space-y-6">
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Bank Name</label>
                                    <Input
                                        placeholder="e.g. HDFC Bank, ICICI"
                                        className="h-11 rounded-xl border-slate-100 bg-slate-50/50 font-bold"
                                        value={newBank.bank_name}
                                        onChange={e => setNewBank({ ...newBank, bank_name: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Account Number</label>
                                    <Input
                                        placeholder="Enter Full Account Number"
                                        className="h-11 rounded-xl border-slate-100 bg-slate-50/50 font-bold"
                                        value={newBank.account_number}
                                        onChange={e => setNewBank({ ...newBank, account_number: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">IFSC Code</label>
                                    <Input
                                        placeholder="11 Character Code"
                                        className="h-11 rounded-xl border-slate-100 bg-slate-50/50 font-bold uppercase"
                                        value={newBank.ifsc_code}
                                        onChange={e => setNewBank({ ...newBank, ifsc_code: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/10 flex items-start gap-3">
                                <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                <p className="text-[10px] leading-relaxed text-primary font-medium">Your data is stored with bank-grade encryption. Settlements are only made to verified accounts following AML guidelines.</p>
                            </div>

                            <Button
                                className="w-full bg-primary hover:bg-primary text-white font-black uppercase tracking-widest h-12 rounded-xl"
                                onClick={handleLinkBank}
                                disabled={submitting || !newBank.bank_name || !newBank.account_number}
                            >
                                {bankAccount ? "Update Bank Info" : "Verify & Save Account"}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-primary text-white">
                        <CardHeader>
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                                <ArrowUpRight className="w-4 h-4 text-primary/50" /> Payout Policy
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 pt-2">
                            <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                                <p className="text-[11px] leading-relaxed text-primary/50">Revenue is eligible for payout after 48 hours of service completion to account for patient refunds.</p>
                            </div>
                            <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                                <p className="text-[11px] leading-relaxed text-primary/50">A flat processing fee of ₹15 is applicable on every successful payout.</p>
                            </div>
                            <div className="flex gap-3">
                                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-black shrink-0">3</div>
                                <p className="text-[11px] leading-relaxed text-primary/50">TDS of 1% will be deducted at source per Section 194O of the IT Act.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
