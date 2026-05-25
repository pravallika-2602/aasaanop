import { useState, useEffect, useCallback } from "react";
import { 
    CalendarClock, 
    CheckCircle2, 
    XCircle, 
    Calendar,
    Search,
    Filter,
    Activity,
    PhoneCall,
    UserCircle
} from "lucide-react";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { 
    ToggleGroup, 
    ToggleGroupItem,
    EmptyState,
    LoadingSkeleton,
    StatusBadge
} from "@/shared/components/ui";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { doctorService, type DoctorFollowUp } from "@/modules/doctor/doctor.service";
import { format, isPast, isToday, parseISO } from "date-fns";

export default function Followups() {
    const [followUps, setFollowUps] = useState<DoctorFollowUp[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<'all' | 'pending' | 'attended' | 'missed'>('pending');
    const { toast } = useToast();

    const fetchFollowUps = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            const data = await doctorService.getAllFollowUps(doctorId);
            setFollowUps(data);
        } catch (err) {
            console.error("Failed to fetch follow-ups:", err);
            toast({ title: "Error fetching follow-ups", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchFollowUps();
    }, [fetchFollowUps]);

    const handleUpdateStatus = async (id: string, newStatus: 'attended' | 'missed') => {
        try {
            await doctorService.updateFollowUpStatus(id, newStatus);
            setFollowUps(prev => prev.map(f => 
                f.id === id ? { ...f, status: newStatus } : f
            ));
            toast({ title: `Follow-up marked as ${newStatus}` });
        } catch (err) {
            toast({ title: "Update failed", variant: "destructive" });
        }
    };

    const filteredFollowUps = followUps.filter(f => {
        const matchesSearch = f.patient_name.toLowerCase().includes(search.toLowerCase()) || 
                              f.patient_phone.includes(search);
        const matchesFilter = filter === 'all' || f.status === filter;
        return matchesSearch && matchesFilter;
    });

    const pendingCount = followUps.filter(f => f.status === 'pending').length;
    const todayCount = followUps.filter(f => f.status === 'pending' && isToday(parseISO(f.follow_up_date))).length;

    return (
        <div className="space-y-6 max-w-4xl mx-auto pb-20 md:pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Follow-ups Manager</h1>
                    <p className="text-sm text-slate-500">Track and manage patient return visits</p>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3 md:gap-4">
                <Card className="border-primary/10 bg-primary/10/50">
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-2 text-primary mb-1">
                            <Activity className="w-4 h-4" />
                            <span className="text-xs font-semibold uppercase tracking-wider">Pending Total</span>
                        </div>
                        <div className="text-3xl font-black text-slate-900">{pendingCount}</div>
                    </CardContent>
                </Card>
                <Card className="border-green-100 bg-green-50/50">
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-2 text-green-600 mb-1">
                            <CalendarClock className="w-4 h-4" />
                            <span className="text-xs font-semibold uppercase tracking-wider">Due Today</span>
                        </div>
                        <div className="text-3xl font-black text-green-900">{todayCount}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input 
                        placeholder="Search patient name or phone..." 
                        className="pl-9 bg-white"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <ToggleGroup 
                    type="single" 
                    value={filter} 
                    onValueChange={(v) => v && setFilter(v as typeof filter)}
                    className="bg-white border rounded-xl p-1 shrink-0"
                >
                    <ToggleGroupItem value="all" className="h-8 px-3 text-xs rounded-lg">All</ToggleGroupItem>
                    <ToggleGroupItem value="pending" className="h-8 px-3 text-xs rounded-lg">Pending</ToggleGroupItem>
                    <ToggleGroupItem value="attended" className="h-8 px-3 text-xs rounded-lg">Attended</ToggleGroupItem>
                    <ToggleGroupItem value="missed" className="h-8 px-3 text-xs rounded-lg">Missed</ToggleGroupItem>
                </ToggleGroup>
            </div>

            {/* List */}
            {loading ? (
                <LoadingSkeleton count={3} height={120} />
            ) : filteredFollowUps.length === 0 ? (
                <EmptyState 
                    icon={CalendarClock}
                    title="No follow-ups found"
                    description={search ? "No matches for your search" : "Your follow-up queue is clear"}
                />
            ) : (
                <div className="space-y-3">
                    {filteredFollowUps.map(f => {
                        const isOverdue = f.status === 'pending' && isPast(parseISO(f.follow_up_date)) && !isToday(parseISO(f.follow_up_date));
                        
                        return (
                            <Card key={f.id} className="overflow-hidden transition-all hover:shadow-md">
                                <div className="p-4 sm:p-5">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-slate-900 text-lg flex items-center gap-2">
                                                    <UserCircle className="w-5 h-5 text-slate-400" />
                                                    {f.patient_name}
                                                </h3>
                                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                    f.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                                    f.status === 'attended' ? 'bg-green-100 text-green-700' :
                                                    'bg-red-100 text-red-700'
                                                }`}>
                                                    {f.status}
                                                </span>
                                                {isOverdue && (
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-red-100 text-red-700 border border-red-200">
                                                        Overdue
                                                    </span>
                                                )}
                                            </div>
                                            
                                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 pt-1">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar className="w-4 h-4 text-primary" />
                                                    <span className={isOverdue ? 'text-red-600 font-medium' : 'text-slate-700'}>
                                                        Due: {format(parseISO(f.follow_up_date), 'dd MMM, yyyy')}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    <PhoneCall className="w-4 h-4 text-slate-400" />
                                                    {f.patient_phone}
                                                </div>
                                                {f.clinics?.name && (
                                                    <div className="px-2 py-0.5 bg-slate-100 rounded text-xs">
                                                        {f.clinics.name}
                                                    </div>
                                                )}
                                            </div>

                                            {f.notes && (
                                                <div className="mt-3 p-3 bg-slate-50 rounded-lg text-sm text-slate-600 border border-slate-100">
                                                    <span className="font-medium text-slate-700 mr-2">Notes:</span> 
                                                    {f.notes}
                                                </div>
                                            )}
                                        </div>

                                        {f.status === 'pending' && (
                                            <div className="flex sm:flex-col gap-2 w-full sm:w-auto shrink-0 mt-4 sm:mt-0">
                                                <Button 
                                                    variant="outline" 
                                                    className="flex-1 sm:flex-none border-green-200 text-green-700 hover:bg-green-50 h-10"
                                                    onClick={() => handleUpdateStatus(f.id, 'attended')}
                                                >
                                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                                    Attended
                                                </Button>
                                                <Button 
                                                    variant="outline" 
                                                    className="flex-1 sm:flex-none border-red-200 text-red-700 hover:bg-red-50 h-10"
                                                    onClick={() => handleUpdateStatus(f.id, 'missed')}
                                                >
                                                    <XCircle className="w-4 h-4 mr-2" />
                                                    Missed
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
