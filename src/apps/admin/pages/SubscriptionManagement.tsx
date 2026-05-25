import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/shared/components/ui/dialog";
import { useToast } from "@/shared/hooks/use-toast";
import { adminService } from "@/modules/admin/admin.service";
import { RefreshCw, Plus, Edit2, Trash2, CheckCircle, XCircle, Clock } from "lucide-react";

interface Plan {
    id: string;
    name: string;
    price: number;
    duration_days: number;
    features: string[];
    is_active: boolean;
}

interface Subscription {
    id: string;
    entity_type: string;
    status: string;
    starts_at: string;
    expires_at: string;
    hospitals?: { name: string };
    clinics?: { name: string };
    subscription_plans?: { name: string; price: number };
}

const statusColor: Record<string, string> = {
    active: "bg-green-100 text-green-700",
    expired: "bg-red-100 text-red-700",
    cancelled: "bg-slate-100 text-slate-600",
    pending: "bg-yellow-100 text-yellow-700",
};

export default function SubscriptionManagement() {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [showPlanDialog, setShowPlanDialog] = useState(false);
    const [editPlan, setEditPlan] = useState<Plan | null>(null);
    const [planForm, setPlanForm] = useState({ name: "", price: "", duration_days: "", features: "" });
    const [extendId, setExtendId] = useState<string | null>(null);
    const [extendDays, setExtendDays] = useState("30");
    const { toast } = useToast();

    const fetchAll = async () => {
        setLoading(true);
        const [plansRes, subsRes] = await Promise.all([
            adminService.getSubscriptionPlans(),
            adminService.getAllSubscriptions(),
        ]);
        setPlans((plansRes.data as Plan[]) || []);
        setSubscriptions((subsRes.data as Subscription[]) || []);
        setLoading(false);
    };

    useEffect(() => { fetchAll(); }, []);

    const openCreate = () => {
        setEditPlan(null);
        setPlanForm({ name: "", price: "", duration_days: "30", features: "" });
        setShowPlanDialog(true);
    };

    const openEdit = (p: Plan) => {
        setEditPlan(p);
        setPlanForm({
            name: p.name,
            price: String(p.price),
            duration_days: String(p.duration_days),
            features: Array.isArray(p.features) ? p.features.join(", ") : "",
        });
        setShowPlanDialog(true);
    };

    const savePlan = async () => {
        const payload = {
            name: planForm.name,
            price: parseFloat(planForm.price),
            duration_days: parseInt(planForm.duration_days),
            features: planForm.features.split(",").map(f => f.trim()).filter(Boolean),
            is_active: true,
        };
        if (editPlan) {
            const { error } = await adminService.updateSubscriptionPlan(editPlan.id, payload);
            if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
            toast({ title: "Plan updated" });
        } else {
            const { error } = await adminService.createSubscriptionPlan(payload);
            if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
            toast({ title: "Plan created" });
        }
        setShowPlanDialog(false);
        fetchAll();
    };

    const deletePlan = async (id: string) => {
        const { error } = await adminService.deleteSubscriptionPlan(id);
        if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
        toast({ title: "Plan deleted" });
        fetchAll();
    };

    const cancelSub = async (id: string) => {
        const { error } = await adminService.cancelSubscription(id);
        if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
        toast({ title: "Subscription cancelled" });
        fetchAll();
    };

    const extendSub = async () => {
        if (!extendId) return;
        const { error } = await adminService.extendSubscription(extendId, parseInt(extendDays));
        if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
        toast({ title: `Extended by ${extendDays} days` });
        setExtendId(null);
        fetchAll();
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Subscription Management</h1>
                    <p className="text-sm text-slate-500">Manage plans, active subscriptions, and marketplace access</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                </Button>
            </div>

            {/* Plans */}
            <Card className="border-slate-200">
                <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <CardTitle className="text-base font-bold">Subscription Plans</CardTitle>
                        <CardDescription>Define pricing and duration for marketplace access</CardDescription>
                    </div>
                    <Button size="sm" onClick={openCreate} className="gap-2">
                        <Plus className="w-4 h-4" /> New Plan
                    </Button>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead>Plan Name</TableHead>
                                <TableHead>Price (₹)</TableHead>
                                <TableHead>Duration</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {plans.map(plan => (
                                <TableRow key={plan.id}>
                                    <TableCell className="font-semibold">{plan.name}</TableCell>
                                    <TableCell>₹{plan.price.toLocaleString()}</TableCell>
                                    <TableCell>{plan.duration_days} days</TableCell>
                                    <TableCell>
                                        <Badge className={plan.is_active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}>
                                            {plan.is_active ? "Active" : "Inactive"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button size="sm" variant="ghost" onClick={() => openEdit(plan)}><Edit2 className="w-4 h-4" /></Button>
                                            <Button size="sm" variant="ghost" className="text-red-500" onClick={() => deletePlan(plan.id)}><Trash2 className="w-4 h-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Active Subscriptions */}
            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-100">
                    <CardTitle className="text-base font-bold">All Subscriptions</CardTitle>
                    <CardDescription>View and manage subscriptions for hospitals and clinics</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead>Entity</TableHead>
                                <TableHead>Plan</TableHead>
                                <TableHead>Expires</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {subscriptions.map(sub => (
                                <TableRow key={sub.id}>
                                    <TableCell className="font-semibold">
                                        {(sub.hospitals?.name || sub.clinics?.name) ?? "—"}
                                        <div className="text-[10px] text-slate-400 uppercase">{sub.entity_type}</div>
                                    </TableCell>
                                    <TableCell>{sub.subscription_plans?.name ?? "—"}</TableCell>
                                    <TableCell className="text-sm text-slate-600">{sub.expires_at ? new Date(sub.expires_at).toLocaleDateString('en-IN') : "—"}</TableCell>
                                    <TableCell>
                                        <Badge className={statusColor[sub.status] || "bg-slate-100 text-slate-600"}>
                                            {sub.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => { setExtendId(sub.id); setExtendDays("30"); }}>
                                                <Clock className="w-3 h-3" /> Extend
                                            </Button>
                                            {sub.status === 'active' && (
                                                <Button size="sm" variant="outline" className="gap-1 text-xs h-7 text-red-600 border-red-200" onClick={() => cancelSub(sub.id)}>
                                                    <XCircle className="w-3 h-3" /> Cancel
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Plan Dialog */}
            <Dialog open={showPlanDialog} onOpenChange={setShowPlanDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editPlan ? "Edit Plan" : "Create New Plan"}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div>
                            <label className="text-xs font-medium text-slate-600 mb-1 block">Plan Name</label>
                            <Input value={planForm.name} onChange={e => setPlanForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Standard, Premium" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-medium text-slate-600 mb-1 block">Price (₹)</label>
                                <Input type="number" value={planForm.price} onChange={e => setPlanForm(p => ({ ...p, price: e.target.value }))} placeholder="4999" />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-slate-600 mb-1 block">Duration (days)</label>
                                <Input type="number" value={planForm.duration_days} onChange={e => setPlanForm(p => ({ ...p, duration_days: e.target.value }))} placeholder="30" />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-medium text-slate-600 mb-1 block">Features (comma-separated)</label>
                            <Input value={planForm.features} onChange={e => setPlanForm(p => ({ ...p, features: e.target.value }))} placeholder="Marketplace listing, Priority support" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowPlanDialog(false)}>Cancel</Button>
                        <Button onClick={savePlan}>{editPlan ? "Update Plan" : "Create Plan"}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Extend Dialog */}
            <Dialog open={!!extendId} onOpenChange={() => setExtendId(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Extend Subscription</DialogTitle></DialogHeader>
                    <div className="py-2">
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Extra Days</label>
                        <Input type="number" value={extendDays} onChange={e => setExtendDays(e.target.value)} />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setExtendId(null)}>Cancel</Button>
                        <Button onClick={extendSub}>Extend</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
