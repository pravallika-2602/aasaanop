import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { 
    Dialog, 
    DialogContent, 
    DialogDescription, 
    DialogFooter, 
    DialogHeader, 
    DialogTitle 
} from "@/shared/components/ui/dialog";
import { 
    Wallet as WalletIcon, 
    ArrowUpRight, 
    ArrowDownLeft, 
    RefreshCcw, 
    History, 
    AlertCircle, 
    AlertTriangle, 
    MessageSquare,
    Loader2
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/lib/utils";

import { authService } from "@/modules/auth/auth.service";
import { clinicService } from "@/modules/clinic/clinic.service";

interface WalletTransaction {
    id: string;
    created_at: string;
    type: 'credit' | 'debit';
    description: string;
    amount: number;
}

export default function Wallet() {
    const [balance, setBalance] = useState(0);
    const [queuedMessages, setQueuedMessages] = useState(0);
    const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
    const [mtdCredits, setMtdCredits] = useState(0);
    const [mtdDebits, setMtdDebits] = useState(0);
    const [loading, setLoading] = useState(true);
    const [clinicId, setClinicId] = useState<string>("");
    
    // Recharge Dialog State
    const [showRecharge, setShowRecharge] = useState(false);
    const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
    const [customAmount, setCustomAmount] = useState('');
    const [recharging, setRecharging] = useState(false);

    const { toast } = useToast();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const id = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            setClinicId(id);

            const { balance: walletBalance, queuedCount } = await clinicService.getWalletBalance(id);
            setBalance(Number(walletBalance || 0));
            setQueuedMessages(Number(queuedCount || 0));

            const { data: txs } = await clinicService.getWalletTransactions(id);
            const txList = (txs as WalletTransaction[]) || [];
            setTransactions(txList);

            // Compute month-to-date totals from fetched transactions
            const monthStart = new Date();
            monthStart.setDate(1);
            monthStart.setHours(0, 0, 0, 0);
            const mtd = txList.filter(t => new Date(t.created_at) >= monthStart);
            setMtdCredits(mtd.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0));
            setMtdDebits(mtd.filter(t => t.type === 'debit').reduce((s, t) => s + t.amount, 0));
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Fetch failed";
            toast({ title: "Fetch failed", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchData();

        // Handle Payment Return Status
        const params = new URLSearchParams(window.location.search);
        const status = params.get('status');
        if (status === 'success') {
            toast({ 
                title: "Credits added!", 
                description: "Your wallet has been topped up. Any queued messages are being sent now.",
                variant: "default"
            });
            window.history.replaceState({}, '', '/clinic/wallet');
            void fetchData();
        }
        if (status === 'failure') {
            toast({ 
                title: "Payment failed", 
                description: "Your credits were not charged. Please try again.",
                variant: "destructive"
            });
            window.history.replaceState({}, '', '/clinic/wallet');
        }
    }, [fetchData, toast]);

    const handleRecharge = async () => {
        const amount = selectedAmount ?? parseInt(customAmount);
        if (!amount || amount < 200) {
            toast({ title: "Invalid amount", description: "Minimum top-up is ₹200", variant: "destructive" });
            return;
        }
        
        setRecharging(true);
        try {
            const { payment_url } = await clinicService.initiateRecharge(clinicId, amount);
            // In a real environment, redirectUrl would come from the function. 
            // For demo/PhonePe integration, we redirect to the provider's URL.
            window.location.href = payment_url;
        } catch (err) {
            toast({ 
                title: "Recharge failed", 
                description: "Could not initiate payment. Please try again.", 
                variant: "destructive" 
            });
        } finally {
            setRecharging(false);
        }
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Prepaid Wallet</h1>
                    <p className="text-sm text-slate-500 font-medium tracking-tight">Manage communication credits for WhatsApp and SMS traffic.</p>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={fetchData} 
                    disabled={loading}
                    className="rounded-xl border-slate-200 hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest px-6"
                >
                    <RefreshCcw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} /> Sync Balance
                </Button>
            </div>

            {/* Status Banners */}
            <div className="space-y-4">
                {balance <= 0 && (
                    <Alert variant="destructive" className="bg-red-50 border-red-200 rounded-3xl p-6">
                        <AlertCircle className="h-5 w-5 text-red-600" />
                        <AlertTitle className="text-red-900 font-black uppercase tracking-widest text-xs mb-1">Wallet Empty</AlertTitle>
                        <AlertDescription className="text-red-800 font-bold">
                            Your WhatsApp services are paused. {queuedMessages > 0 ? `Total ${queuedMessages} messages are currently queued.` : "Recharge now to avoid service interruption."}
                        </AlertDescription>
                    </Alert>
                )}

                {balance > 0 && balance < 50 && (
                    <Alert className="bg-amber-50 border-amber-200 rounded-3xl p-6">
                        <AlertTriangle className="h-5 w-5 text-amber-600" />
                        <AlertTitle className="text-amber-900 font-black uppercase tracking-widest text-xs mb-1">Urgent: Balance Very Low</AlertTitle>
                        <AlertDescription className="text-amber-800 font-bold leading-relaxed">
                            Critical: You have less than ₹50 remaining. WhatsApp tokens will stop sending soon.
                        </AlertDescription>
                    </Alert>
                )}

                {queuedMessages > 0 && (
                    <Alert className="bg-primary/10 border-primary/20 rounded-3xl p-6">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        <AlertTitle className="text-slate-900 font-black uppercase tracking-widest text-xs mb-1">Messages in Queue</AlertTitle>
                        <AlertDescription className="text-primary font-bold">
                            {queuedMessages} tokens are waiting for credit. They will be sent automatically once you recharge.
                        </AlertDescription>
                    </Alert>
                )}
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
               <Card className="bg-slate-900 border-none shadow-md text-white rounded-[4px] overflow-hidden lg:col-span-1">
                    <CardHeader className="pb-2 px-8 pt-8">
                        <CardTitle className="text-green-400 uppercase text-[10px] font-black tracking-[0.2em] flex items-center justify-between">
                            Available Balance <WalletIcon className="w-5 h-5 opacity-40 text-white" />
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="px-8 pb-8">
                        <div className="text-6xl font-black flex items-baseline gap-2 tabular-nums">
                            <span className="text-2xl opacity-40 font-bold tracking-tighter">₹</span>
                            {balance.toFixed(0)}
                            <span className="text-xl opacity-40 font-bold">.{balance.toFixed(2).split('.')[1]}</span>
                        </div>
                        <div className="mt-8 space-y-3">
                            <Button 
                                onClick={() => setShowRecharge(true)}
                                className="w-full bg-green-500 text-slate-950 hover:bg-green-700 h-14 rounded-xl font-black text-base transition-all active:scale-[0.98] shadow-sm"
                            >
                                Recharge Wallet
                            </Button>

                            <div className="text-center">
                                <p className="text-[11px] text-slate-400 font-semibold tracking-tight">
                                    Note: Minimum ₹500 balance is mandatory
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border border-slate-200 shadow-sm rounded-[4px] overflow-hidden">
                    <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 px-8 py-6">
                        <div>
                            <CardTitle className="text-lg font-bold">Wallet Analytics</CardTitle>
                            <CardDescription className="font-medium">Usage and consumption trends for current period</CardDescription>
                        </div>
                        <RefreshCcw className="w-4 h-4 text-slate-300" />
                    </CardHeader>
                    <CardContent className="p-8 grid grid-cols-2 gap-6">
                        <div className="p-6 bg-slate-50/50 rounded-3xl border border-slate-100 flex flex-col justify-between h-32">
                            <div className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Total Credits (MTD)</div>
                            <div className="text-3xl font-black text-green-600 tabular-nums">₹{mtdCredits.toFixed(2)}</div>
                        </div>
                        <div className="p-6 bg-slate-50/50 rounded-3xl border border-slate-100 flex flex-col justify-between h-32">
                            <div className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Total Consumption (MTD)</div>
                            <div className="text-3xl font-black text-red-500 tabular-nums">₹{mtdDebits.toFixed(2)}</div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="border border-slate-200 shadow-sm rounded-[4px] overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b border-slate-100 px-8 py-6">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                        <History className="w-5 h-5 text-slate-400" /> Transaction History
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-50/30">
                                <TableRow>
                                    <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Event Date</TableHead>
                                    <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Type</TableHead>
                                    <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Description</TableHead>
                                    <TableHead className="text-right px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transactions.length === 0 && !loading && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-24">
                                            <div className="flex flex-col items-center gap-4 text-slate-300">
                                                <History className="w-16 h-16 opacity-20" />
                                                <div className="space-y-1">
                                                    <p className="text-lg font-bold text-slate-400">No transactions recorded yet</p>
                                                    <p className="text-sm text-slate-300 font-medium tracking-tight">Your top-up history will appear here.</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {transactions.map(tx => (
                                    <TableRow key={tx.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <TableCell className="px-8 font-mono text-xs font-bold text-slate-500">
                                            {new Date(tx.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </TableCell>
                                        <TableCell className="px-8">
                                            <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase rounded-full px-3 py-1 w-fit tracking-widest ${
                                                tx.type === 'credit' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                            }`}>
                                                {tx.type === 'credit' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownLeft className="w-3 h-3" />}
                                                {tx.type}
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8 text-sm font-bold text-slate-700">{tx.description}</TableCell>
                                        <TableCell className={`text-right px-8 py-4 text-lg font-black tabular-nums ${tx.type === 'credit' ? 'text-green-600' : 'text-slate-900'}`}>
                                            {tx.type === 'credit' ? '+' : '-'}₹{Math.abs(tx.amount).toFixed(2)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Recharge Dialog */}
            <Dialog open={showRecharge} onOpenChange={setShowRecharge}>
                <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
                    <DialogHeader className="p-8 pb-0">
                        <DialogTitle className="text-2xl font-black tracking-tight">Top Up Credits</DialogTitle>
                        <DialogDescription className="font-bold text-slate-500 mt-2">
                            Credits are used for WhatsApp tokens to walk-in patients at ₹7 per message.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="p-8 space-y-6">
                        {/* Current balance summary */}
                        <div className="rounded-lg bg-slate-50 p-6 flex justify-between items-center border border-slate-100">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Current balance</span>
                            <div className="text-right">
                                <span className="font-black text-xl text-slate-900 tabular-nums">₹{balance}</span>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter mt-0.5">
                                    ~{Math.floor((balance ?? 0) / 7)} messages
                                </p>
                            </div>
                        </div>

                        {/* Quick select amounts */}
                        <div className="space-y-3">
                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Select amount</Label>
                            <div className="grid grid-cols-3 gap-3">
                                {[200, 500, 1000].map(amount => (
                                    <button
                                        key={amount}
                                        type="button"
                                        onClick={() => {
                                            setSelectedAmount(amount);
                                            setCustomAmount('');
                                        }}
                                        className={cn(
                                            "rounded-2xl border-2 p-4 transition-all duration-200 active:scale-95 group",
                                            selectedAmount === amount && !customAmount
                                                ? "border-green-500 bg-green-50 text-green-700"
                                                : "border-slate-100 bg-white text-slate-600 hover:border-slate-200"
                                        )}
                                    >
                                        <div className="text-lg font-black tracking-tight">₹{amount}</div>
                                        <div className={cn(
                                            "text-[10px] font-bold mt-1 uppercase tracking-tighter",
                                            selectedAmount === amount && !customAmount ? "text-green-600" : "text-slate-400"
                                        )}>
                                            ~{Math.floor(amount / 7)} msgs
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Custom amount */}
                        <div className="space-y-3">
                            <Label htmlFor="custom" className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                Or enter custom amount
                            </Label>
                            <div className="relative group">
                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-green-600 text-lg font-black transition-colors">₹</span>
                                <Input
                                    id="custom"
                                    type="number"
                                    inputMode="numeric"
                                    placeholder="Minimum ₹200"
                                    className="pl-12 h-16 rounded-2xl bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-green-500/10 focus:border-green-500 transition-all text-lg font-black placeholder:font-bold placeholder:text-slate-300"
                                    value={customAmount}
                                    onChange={e => {
                                        setCustomAmount(e.target.value);
                                        setSelectedAmount(null);
                                    }}
                                />
                            </div>
                            {customAmount && parseInt(customAmount) < 200 && (
                                <p className="text-[10px] text-red-500 font-bold ml-1 animate-in slide-in-from-left-2">
                                    Minimum top-up is ₹200
                                </p>
                            )}
                        </div>

                        {/* After top-up estimate */}
                        {(selectedAmount || (parseInt(customAmount) >= 200)) && (
                            <div className="rounded-2xl bg-green-50 border border-green-100 p-4 animate-in zoom-in-95 duration-300">
                                <p className="text-[11px] text-green-800 font-bold flex items-center gap-2">
                                    After top-up: <span className="font-black text-green-700">₹{(balance ?? 0) + (selectedAmount ?? parseInt(customAmount))} balance</span>
                                    {' '}· <span className="opacity-60">~{Math.floor(((balance ?? 0) + (selectedAmount ?? parseInt(customAmount))) / 7)} messages</span>
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="p-8 pt-4 bg-slate-50/50 border-t border-slate-100 gap-3">
                        <Button 
                            variant="ghost" 
                            onClick={() => setShowRecharge(false)}
                            className="rounded-xl font-bold text-slate-500 hover:text-slate-900"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleRecharge}
                            disabled={recharging || (!selectedAmount && parseInt(customAmount) < 200)}
                            className="flex-1 bg-slate-900 hover:bg-black text-white h-14 rounded-2xl font-black shadow-2xl shadow-slate-200 flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
                        >
                            {recharging ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <>Pay via PhonePe <ArrowUpRight className="w-5 h-5" /></>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
