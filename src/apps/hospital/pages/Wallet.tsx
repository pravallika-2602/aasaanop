import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import {
    Wallet as WalletIcon,
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCcw,
    Zap,
    History,
    TrendingUp,
    MessageSquare
} from "lucide-react";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { walletService } from "@/modules/wallet/wallet.service";

interface WalletTransaction {
    id: string;
    created_at: string;
    type: "credit" | "debit";
    reason: string;
    amount: number;
}

export default function Wallet() {
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital identity lost. Please re-authenticate.");

            const { data: wallet } = await walletService.getBalance(hospitalId, 'hospital');
            setBalance(Number((wallet as { balance?: number | string } | null)?.balance || 0));

            const { data: txs } = await walletService.getTransactions(hospitalId, 'hospital');
            setTransactions((txs || []) as WalletTransaction[]);
        } catch (err: unknown) {
            toast({ title: "Ledger Access Denied", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    const handleRecharge = async (amount: number) => {
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital identity lost. Please re-authenticate.");

            toast({ title: "Redirecting to Gateway", description: `Initiating recharge for ₹${amount}...` });

            const data = await walletService.initiateRecharge(hospitalId, 'hospital', amount);
            if (data?.redirectUrl) {
                window.location.href = data.redirectUrl;
            }
        } catch (err: unknown) {
            toast({ title: "Payment Failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Communication Wallet</h1>
                <p className="text-sm text-slate-500">Manage prepaid credits for high-priority WhatsApp and SMS traffic.</p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="bg-slate-900 border-none shadow-2xl text-white lg:col-span-1 overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <WalletIcon className="w-32 h-32 rotate-12" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-slate-400 uppercase text-[10px] font-bold tracking-widest flex items-center justify-between">
                            Available Balance <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="relative z-10">
                        <div className="text-5xl font-bold flex items-baseline gap-1">
                            <span className="text-xl opacity-50 font-normal">₹</span>
                            {balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-8">
                            {[500, 1000, 2000].map(amt => (
                                <Button
                                    key={amt}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleRecharge(amt)}
                                    className="bg-white/5 border-white/10 hover:bg-white/20 text-white font-bold"
                                >
                                    +₹{amt}
                                </Button>
                            ))}
                        </div>
                        <Button
                            onClick={() => handleRecharge(5000)}
                            className="w-full mt-2"
                        >
                            Custom Recharge
                        </Button>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-slate-200">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
                        <div>
                            <CardTitle className="text-base">Consumption Insights</CardTitle>
                            <CardDescription>Real-time traffic cost analysis</CardDescription>
                        </div>
                        <TrendingUp className="w-4 h-4 text-green-500" />
                    </CardHeader>
                    <CardContent className="pt-6 grid grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 uppercase font-bold tracking-tighter">
                                <MessageSquare className="w-3 h-3" /> WhatsApp Traffic
                            </div>
                            <div className="text-2xl font-bold text-slate-900">₹{(balance * 0.1).toFixed(2)} <span className="text-xs font-normal text-slate-400">est.</span></div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                            <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter mb-1">Projected Expiry</div>
                            <div className="text-2xl font-bold text-slate-900">45 <span className="text-xs font-normal text-slate-400">days</span></div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2 font-semibold">
                        <History className="w-5 h-5 text-slate-400" /> Transaction Ledger
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={fetchData} className="h-8 text-xs gap-2">
                        <RefreshCcw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Sync Ledger
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50/30">
                                <TableHead className="w-[180px]">Timestamp</TableHead>
                                <TableHead>Event Type</TableHead>
                                <TableHead>Activity Detail</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.length === 0 && !loading && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-slate-400 py-20 italic">
                                        No financial activities found in this ledger cycle.
                                    </TableCell>
                                </TableRow>
                            )}
                            {transactions.map((tx) => (
                                <TableRow key={tx.id} className="hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="text-xs text-slate-500 font-medium">
                                        {new Date(tx.created_at).toLocaleString('en-IN', {
                                            day: '2-digit', month: 'short', year: 'numeric',
                                            hour: '2-digit', minute: '2-digit'
                                        })}
                                    </TableCell>
                                    <TableCell>
                                        <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase rounded-md px-2 py-1 w-fit border ${tx.type === 'credit'
                                                ? 'bg-green-50 text-green-700 border-green-100'
                                                : 'bg-slate-50 text-slate-600 border-slate-200'
                                            }`}>
                                            {tx.type === 'credit' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownLeft className="w-3 h-3" />}
                                            {tx.type}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-sm font-medium text-slate-700">{tx.reason}</TableCell>
                                    <TableCell className={`text-right font-mono font-bold ${tx.type === 'credit' ? 'text-green-700' : 'text-slate-900'}`}>
                                        {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount).toFixed(2)}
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
