import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Wallet,
    Search,
    History,
    CreditCard,
    ArrowUpCircle,
    Building2,
    RefreshCw
} from "lucide-react";

import { adminService } from "@/modules/admin/admin.service";

interface PayerWallet {
    id: string;
    entity_id: string;
    entity_type: 'hospital' | 'clinic';
    balance: number;
    hospitals?: { name: string };
    clinics?: { name: string };
}

export default function WalletManagement() {
    const [wallets, setWallets] = useState<PayerWallet[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [creditAmount, setCreditAmount] = useState<string>("");
    const [targetWallet, setTargetWallet] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchWallets = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getAllWallets();

            if (error) throw error;
            setWallets((data as PayerWallet[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Fetch error";
            toast({ title: "Fetch Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    const handleRecharge = async (walletId: string, entityId: string, entityType: string) => {
        if (!creditAmount || isNaN(Number(creditAmount))) return;

        try {
            // Using the RPC we created in migration 0010
            const { data, error } = await adminService.adjustWalletBalance(
                entityId,
                entityType,
                Number(creditAmount),
                'recharge',
                { admin_at: new Date().toISOString(), note: 'Admin top-up' }
            );

            if (error) throw error;

            toast({ title: "Recharge Successful", description: `Wallet credited with ₹${creditAmount}` });
            setCreditAmount("");
            setTargetWallet(null);
            fetchWallets();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Recharge failed";
            toast({ title: "Recharge Failed", description: message, variant: "destructive" });
        }
    };

    useEffect(() => {
        void fetchWallets();
    }, [fetchWallets]);

    const filteredWallets = wallets.filter(w =>
        (w.hospitals?.name || w.clinics?.name || '').toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Wallet Management</h1>
                    <p className="text-sm text-slate-500">Monitor and credit messaging wallets</p>
                </div>
            </div>

            <div className="grid md:grid-cols-4 gap-4">
                <Card className="md:col-span-3 border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div className="relative w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search by name..."
                                className="pl-9 text-xs"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" size="sm" onClick={fetchWallets}>
                            <RefreshCw className={`w-3 h-3 mr-2 ${loading ? 'animate-spin' : ''}`} />
                            Sync
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-3 text-[10px] font-bold uppercase text-slate-500">Entity</th>
                                    <th className="px-6 py-3 text-[10px] font-bold uppercase text-slate-500">Balance</th>
                                    <th className="px-6 py-3 text-[10px] font-bold uppercase text-slate-500 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredWallets.map(w => (
                                    <tr key={w.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-semibold text-slate-900">
                                                        {w.hospitals?.name || w.clinics?.name || 'Unknown'}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400 uppercase">{w.entity_type}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`text-sm font-bold ${w.balance < 50 ? 'text-red-500' : 'text-green-600'}`}>
                                                ₹{Number(w.balance).toLocaleString()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {targetWallet === w.id ? (
                                                <div className="flex items-center justify-end gap-2">
                                                    <Input
                                                        type="number"
                                                        placeholder="Amt"
                                                        className="h-8 w-20 text-xs"
                                                        value={creditAmount}
                                                        onChange={(e) => setCreditAmount(e.target.value)}
                                                    />
                                                    <Button size="sm" className="h-8 h-8 px-2" onClick={() => handleRecharge(w.id, w.entity_id, w.entity_type)}>
                                                        Add
                                                    </Button>
                                                    <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-400" onClick={() => setTargetWallet(null)}>
                                                        X
                                                    </Button>
                                                </div>
                                            ) : (
                                                <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => setTargetWallet(w.id)}>
                                                    <ArrowUpCircle className="w-3 h-3 text-green-500" />
                                                    Credit
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    <Card className="border-slate-200">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-bold uppercase text-slate-400">Total System Float</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-xl font-bold flex items-center gap-1">
                                <Wallet className="w-4 h-4 text-primary" />
                                ₹{wallets.reduce((a, b) => a + Number(b.balance), 0).toLocaleString()}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 bg-slate-50 border-dashed">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-bold uppercase text-slate-400 flex items-center gap-2">
                                <History className="w-3 h-3" /> Audit Policy
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-[10px] text-slate-500 leading-relaxed">
                                All wallet top-ups are recorded in global audit logs. Manual reversals must be documented with a ticket ID.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
