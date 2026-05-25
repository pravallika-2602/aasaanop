import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Switch } from "@/shared/components/ui/switch";
import { 
    ShieldCheck, 
    Calendar, 
    Zap, 
    CheckCircle2, 
    AlertCircle, 
    AlertTriangle, 
    Users,
    ArrowRight,
    Loader2
} from "lucide-react";
import { 
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import { useToast } from "@/shared/hooks/use-toast";

import { authService } from "@/modules/auth/auth.service";
import { clinicService } from "@/modules/clinic/clinic.service";
import { cn } from "@/lib/utils";

interface DoctorSubscription {
    id: string;
    status: string;
    expires_at: string;
    current_period_end?: string;
    auto_renew: boolean;
    doctor_id: string;
    doctors: {
        id: string;
        name: string;
        marketplace_visible: boolean;
    };
}

export default function Subscription() {
    const [docs, setDocs] = useState<DoctorSubscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [clinicId, setClinicId] = useState("");
    const { toast } = useToast();
    const navigate = useNavigate();

    // Toggle confirmation state
    const [confirmToggle, setConfirmToggle] = useState<{ id: string, name: string, val: boolean } | null>(null);
    const [toggling, setToggling] = useState(false);

    const fetchSubscriptions = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const id = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            setClinicId(id);

            const data = await clinicService.getDoctorSubscriptionStatus(id);
            setDocs((data as unknown as DoctorSubscription[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Fetch failed";
            toast({ title: "Fetch failed", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchSubscriptions();
    }, [fetchSubscriptions]);

    const handleToggleMarketplace = async () => {
        if (!confirmToggle) return;
        
        setToggling(true);
        try {
            await clinicService.toggleMarketplaceVisibility(confirmToggle.id, confirmToggle.val);
            toast({ 
                title: "Visibility Updated", 
                description: `${confirmToggle.name} is now ${confirmToggle.val ? 'visible' : 'hidden'} on the marketplace.` 
            });
            await fetchSubscriptions();
        } catch (err) {
            toast({ title: "Update failed", variant: "destructive" });
        } finally {
            setToggling(false);
            setConfirmToggle(null);
        }
    };

    const isLapsed = (date?: string) => {
        if (!date) return false;
        return new Date(date) < new Date();
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto px-4 py-8 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">SaaS Membership</h1>
                    <p className="text-sm text-slate-500 font-medium">Manage your Aasaanop platform subscription and doctor marketplace visibility.</p>
                </div>
            </div>

            {/* Expired Banner */}
            {docs.some(d => isLapsed(d.current_period_end || d.expires_at)) && (
                <Alert variant="destructive" className="bg-red-50 border-red-200 rounded-[2rem] p-6 shadow-lg shadow-rose-500/5">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <AlertTitle className="text-red-900 font-black uppercase tracking-widest text-[10px] mb-2">Subscription Action Required</AlertTitle>
                    <AlertDescription className="text-red-800 font-bold flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        One or more doctor subscriptions have lapsed. Marketplace profiles for these doctors are now hidden.
                        <Button 
                            variant="destructive" 
                            size="sm" 
                            onClick={() => navigate('/clinic/wallet')}
                            className="bg-red-600 hover:bg-red-700 text-white font-black px-6 rounded-xl animate-pulse"
                        >
                            Recharge Now <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </AlertDescription>
                </Alert>
            )}

            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center gap-2 px-1">
                        <Users className="w-5 h-5 text-slate-400" />
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Linked Doctors</h3>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 bg-slate-50/50 rounded-[2.5rem] animate-pulse">
                            <Loader2 className="w-10 h-10 text-slate-200 animate-spin" />
                            <p className="mt-4 text-slate-400 font-bold uppercase tracking-widest text-xs">Syncing Doctors...</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {docs.map((sub) => {
                                const lapsed = isLapsed(sub.current_period_end || sub.expires_at);
                                return (
                                    <Card key={sub.id} className={cn(
                                        "rounded-[2.5rem] overflow-hidden border-2 transition-all duration-300",
                                        lapsed ? "border-red-100 bg-red-50/20" : "border-slate-100 bg-white hover:border-slate-200"
                                    )}>
                                        <CardContent className="p-0">
                                            <div className="flex flex-col sm:flex-row items-stretch">
                                                <div className="flex-1 p-8">
                                                    <div className="flex items-center gap-4 mb-4">
                                                        <div className={cn(
                                                            "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl",
                                                            lapsed ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"
                                                        )}>
                                                            {sub.doctors.name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-black text-slate-900 text-lg leading-tight">{sub.doctors.name}</h4>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <span className={cn(
                                                                    "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full",
                                                                    lapsed ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                                                                )}>
                                                                    {lapsed ? 'Expired' : 'Active'}
                                                                </span>
                                                                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                                    <Calendar className="w-3 h-3" /> Ends {new Date(sub.current_period_end || sub.expires_at).toLocaleDateString()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="bg-slate-50/50 rounded-3xl p-4 flex items-center justify-between">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Marketplace Visibility</span>
                                                            <span className="text-xs font-bold text-slate-600 mt-1">
                                                                {sub.doctors.marketplace_visible ? "Currently Listing" : "Hidden via Toggle"}
                                                            </span>
                                                        </div>
                                                        <Switch 
                                                            checked={sub.doctors.marketplace_visible} 
                                                            disabled={lapsed}
                                                            onCheckedChange={(val) => {
                                                                if (!val) {
                                                                    setConfirmToggle({ id: sub.doctors.id, name: sub.doctors.name, val });
                                                                } else {
                                                                    void clinicService.toggleMarketplaceVisibility(sub.doctors.id, true).then(fetchSubscriptions);
                                                                }
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className="w-full sm:w-48 bg-slate-50 p-8 flex flex-col justify-between border-t sm:border-t-0 sm:border-l border-slate-100">
                                                    <div>
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Plan</span>
                                                        <div className="text-xl font-black text-slate-900">₹1999<span className="text-xs opacity-40">/mo</span></div>
                                                    </div>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="sm" 
                                                        onClick={() => navigate('/clinic/wallet')}
                                                        className="w-full mt-4 h-10 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-white"
                                                    >
                                                        Manage Billing
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="space-y-6">
                    <div className="flex items-center gap-2 px-1">
                        <Zap className="w-5 h-5 text-amber-500" />
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Tiers</h3>
                    </div>

                    <Card className="border-slate-200 border-2 border-primary ring-8 ring-primary/5 rounded-[2.5rem] shadow-2xl shadow-primary/10 overflow-hidden">
                        <CardHeader className="p-8 pb-4">
                            <CardTitle className="text-2xl font-black text-slate-900 flex items-center gap-2">
                                Pro Plan <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                            </CardTitle>
                            <CardDescription className="font-bold text-slate-500">Scale your practice with priority listing.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-8 pt-0">
                            <div className="text-4xl font-black text-slate-900 mb-6 flex items-baseline gap-1">
                                ₹1999 <span className="text-sm text-slate-400 font-bold uppercase tracking-tight">/ Month</span>
                            </div>
                            <ul className="space-y-4">
                                {['Unlimited Doctors', 'Advanced PRM Analytics', 'Priority Marketplace Listing', 'Custom Scheduling'].map(f => (
                                    <li key={f} className="flex items-start gap-3 text-sm font-bold text-slate-600">
                                        <div className="mt-1 bg-green-100 text-green-600 rounded-full p-0.5"><CheckCircle2 className="w-3 h-3" /></div>
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            <Button className="w-full mt-10 bg-slate-900 hover:bg-black text-white h-14 rounded-2xl font-black shadow-xl shadow-slate-200" disabled>
                                Current Selection
                            </Button>
                        </CardContent>
                    </Card>

                    <div className="bg-amber-50 border border-amber-200 rounded-[2rem] p-6 flex gap-4">
                        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <div className="text-sm font-black text-amber-900 leading-none mb-2">Marketplace Rule</div>
                            <p className="text-xs text-amber-800 font-bold leading-relaxed opacity-70">
                                Hiding a doctor will remove them from Aasaanop search results immediately. Ongoing bookings remain active.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Confirmation Dialog */}
            <AlertDialog open={!!confirmToggle} onOpenChange={() => setConfirmToggle(null)}>
                <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl p-8">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-2xl font-black">Hide Doctor Listing?</AlertDialogTitle>
                        <AlertDialogDescription className="font-bold text-slate-500 mt-2">
                            This will remove <span className="text-slate-900 font-black">{confirmToggle?.name}</span> from the Aasaanop patient marketplace. New patients won't be able to find or book this doctor online.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-8 gap-3">
                        <AlertDialogCancel className="rounded-xl font-bold border-slate-200">Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleToggleMarketplace}
                            className="rounded-xl font-black bg-red-600 hover:bg-red-700 text-white px-8"
                        >
                            {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> : "Yes, Hide Listing"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

