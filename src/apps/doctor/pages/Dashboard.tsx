import { useCallback, useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Clock, RefreshCw, FileText, ChevronRight, Activity, UserCircle, History, CalendarCheck, UserPlus } from "lucide-react";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { doctorService, type DoctorAppointment, type DoctorFollowUp } from "@/modules/doctor/doctor.service";
import { 
  ToggleGroup, 
  ToggleGroupItem, 
  AppointmentCard, 
  EmptyState, 
  LoadingSkeleton 
} from "@/shared/components/ui";
import { AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/shared/components/ui/dialog";
import { BrainCircuit } from "lucide-react";

interface DoctorProfileSummary {
    name: string;
    specialty: string;
    experience_years: number;
    consultation_fee: number;
    is_pro_active: boolean;
}

interface RecentPatient {
    id: string;
    name: string;
    phone: string;
    lastVisit: string;
    visitCount: number;
}

interface DoctorProfileRow {
    name?: string | null;
    specialty?: string | null;
    experience_years?: number | null;
    consultation_fee?: number | null;
    is_pro_active?: boolean | null;
}

interface TreatedPatientHistoryRow {
    created_at: string;
    patients?: { id?: string | null; name?: string | null; phone?: string | null } | null;
    slots?: { date?: string | null } | null;
}

const DUMMY_PROFILE: DoctorProfileSummary = {
    name: "Dr. Demo Practitioner",
    specialty: "General Medicine",
    experience_years: 8,
    consultation_fee: 500,
    is_pro_active: false
};

const DUMMY_HISTORY: RecentPatient[] = [
    { id: "demo-p1", name: "Ravi Kumar", phone: "+91 90000 10001", lastVisit: "Today", visitCount: 3 },
    { id: "demo-p2", name: "Sneha Reddy", phone: "+91 90000 10002", lastVisit: "Yesterday", visitCount: 2 },
    { id: "demo-p3", name: "Arjun Patel", phone: "+91 90000 10003", lastVisit: "2 days ago", visitCount: 1 }
];

export default function Dashboard() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
    const [doctorProfile, setDoctorProfile] = useState<DoctorProfileSummary>(DUMMY_PROFILE);
    const [recentPatients, setRecentPatients] = useState<RecentPatient[]>([]);
    const [loading, setLoading] = useState(true);
    const [scheduleLoading, setScheduleLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'combined' | 'marketplace' | 'walkin'>('combined');
    const [followUps, setFollowUps] = useState<DoctorFollowUp[]>([]);
    const [followUpsLoading, setFollowUpsLoading] = useState(true);
    const [earningsSummary, setEarningsSummary] = useState<{
        total_earned: number;
        pending_payout: number;
        total_consultations: number;
    } | null>(null);
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const { toast } = useToast();

    // Read active clinic from localStorage (set by clinic selector in DoctorLayout)
    const activeClinic = localStorage.getItem('aasaan_doctor_active_clinic');

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchProfileAndHistory = useCallback(async () => {
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            const [profileRes, historyRes] = await Promise.all([
                doctorService.getDoctorProfile(doctorId),
                doctorService.getTreatedPatientsHistory(doctorId)
            ]);

            if (profileRes.error) throw profileRes.error;
            if (historyRes.error) throw historyRes.error;

            const p = (profileRes.data || {}) as DoctorProfileRow;
            setDoctorProfile({
                name: p?.name || DUMMY_PROFILE.name,
                specialty: p?.specialty || DUMMY_PROFILE.specialty,
                experience_years: Number(p?.experience_years || DUMMY_PROFILE.experience_years),
                consultation_fee: Number(p?.consultation_fee || DUMMY_PROFILE.consultation_fee),
                is_pro_active: p?.is_pro_active ?? DUMMY_PROFILE.is_pro_active
            });

            const patientMap = new Map<string, RecentPatient>();
            ((historyRes.data || []) as TreatedPatientHistoryRow[]).forEach((item) => {
                const pid = item.patients?.id;
                if (!pid) return;
                const visitDate = item.slots?.date
                    ? new Date(item.slots.date).toLocaleDateString("en-IN")
                    : new Date(item.created_at).toLocaleDateString("en-IN");

                if (!patientMap.has(pid)) {
                    patientMap.set(pid, {
                        id: pid,
                        name: item.patients?.name || "Unknown",
                        phone: item.patients?.phone || "",
                        lastVisit: visitDate,
                        visitCount: 1
                    });
                } else {
                    const existing = patientMap.get(pid)!;
                    existing.visitCount += 1;
                }
            });

            const historyList = Array.from(patientMap.values()).slice(0, 5);
            setRecentPatients(historyList);
        } catch (err: unknown) {
            console.error("Failed to fetch profile/history:", err);
        }
    }, []);

    const fetchFollowUps = useCallback(async () => {
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            const data = await doctorService.getTodaysFollowUps(doctorId);
            setFollowUps(data);
        } catch (err) {
            console.error("Failed to fetch follow-ups:", err);
        } finally {
            setFollowUpsLoading(false);
        }
    }, []);

    const fetchEarnings = useCallback(async () => {
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            const summary = await doctorService.getEarningsSummaryThisMonth(doctorId);
            setEarningsSummary(summary);
        } catch (err) {
            console.error("Failed to fetch earnings summary:", err);
        }
    }, []);

    const fetchSchedule = useCallback(async (showLoading = true) => {
        if (showLoading) setScheduleLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            const data = await doctorService.getTodaysSchedule(doctorId, activeClinic);
            setAppointments(data);
        } catch (err: unknown) {
            console.error("Schedule sync failed:", err);
            toast({ title: "Schedule sync failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            if (showLoading) setScheduleLoading(false);
            setLoading(false);
        }
    }, [activeClinic, toast]);

    // Initial load
    useEffect(() => {
        fetchProfileAndHistory();
        fetchSchedule();
        fetchFollowUps();
        fetchEarnings();
    }, [fetchProfileAndHistory, fetchSchedule, fetchFollowUps, fetchEarnings]);

    // Polling every 30 seconds
    useEffect(() => {
        const interval = setInterval(() => fetchSchedule(false), 30_000);
        return () => clearInterval(interval);
    }, [fetchSchedule]);

    // Realtime subscription
    useEffect(() => {
        const getDoctorId = async () => {
            const { data: { session } } = await authService.getSession();
            return session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
        };

        let channel: any;

        getDoctorId().then(doctorId => {
            if (!doctorId) return;

            channel = supabase
                .channel('doctor-schedule')
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'clinic_queues',
                    filter: `doctor_id=eq.${doctorId}`
                }, () => fetchSchedule(false))
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'bookings',
                    filter: `doctor_id=eq.${doctorId}`
                }, () => fetchSchedule(false))
                .subscribe((status, err) => {
                    if (err) console.error('Doctor realtime error:', err);
                });
        });

        return () => {
            if (channel) supabase.removeChannel(channel);
        };
    }, [fetchSchedule]);

    const handleStatus = async (
        id: string,
        source: 'walkin' | 'marketplace',
        newStatus: string
    ) => {
        // Optimistic update
        setAppointments(prev => prev.map(a =>
            a.id === id ? { ...a, status: newStatus } : a
        ));
        try {
            await doctorService.updatePatientStatus(id, source, newStatus);
            toast({ title: `Marked as ${newStatus.replace('_', ' ')}` });
        } catch (err) {
            toast({ title: "Could not update status", variant: "destructive" });
            fetchSchedule(false);
        }
    };

    const handleFollowUpStatus = async (id: string, status: 'attended' | 'missed') => {
        try {
            await doctorService.updateFollowUpStatus(id, status);
            setFollowUps(prev => prev.filter(f => f.id !== id));
            toast({ title: `Follow-up marked as ${status}` });
        } catch (err) {
            toast({ title: "Update failed", variant: "destructive" });
        }
    };

    const handleAddFollowUp = async (payload: any) => {
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            await doctorService.addFollowUp({
                ...payload,
                doctorId,
                clinicId: activeClinic || payload.clinicId // Fallback if activeClinic is not set
            });
            toast({ title: "Follow-up scheduled" });
        } catch (err) {
            toast({ title: "Failed to schedule follow-up", variant: "destructive" });
        }
    };

    const handleQuickRx = async (payload: any) => {
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            const doctorName = session?.user.user_metadata?.name || doctorProfile.name;
            if (!doctorId) return;

            await doctorService.saveQuickPrescription({
                ...payload,
                doctorId,
                doctorName,
                clinicId: activeClinic || payload.clinicId
            });
            toast({ title: "Prescription saved" });
        } catch (err) {
            toast({ title: "Failed to save prescription", variant: "destructive" });
        }
    };

    const cardProps = (appt: DoctorAppointment) => ({
        id: appt.id,
        token: appt.token,
        source: appt.source,
        patientName: appt.patient_name,
        doctorName: '',
        timeSlot: new Date(appt.appointment_time).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
        }),
        waitTime: appt.status === 'waiting' && appt.wait_minutes > 0
            ? `${appt.wait_minutes} mins`
            : undefined,
        status: appt.status as any,
        fee: appt.fee ?? undefined,
        onCall: () => handleStatus(appt.id, appt.source, 'in_consultation'),
        onComplete: () => handleStatus(appt.id, appt.source, 'completed'),
        onNoShow: () => handleStatus(appt.id, appt.source, 'no_show'),
        onAddFollowUp: handleAddFollowUp,
        onQuickRx: handleQuickRx,
        onViewDetails: () => navigate(`/doctor/appointments/${appt.id}`),
        onStartConsultation: () => {
            if (doctorProfile.is_pro_active) {
                navigate(`/doctor/consultation/${appt.id}?source=${appt.source}&patient=${encodeURIComponent(appt.patient_name)}`);
            } else {
                setShowUpgradeModal(true);
            }
        },
    });

    const searchText = (searchParams.get("search") || "").trim().toLowerCase();
    const filteredAppts = searchText
        ? appointments.filter((a) =>
            a.patient_name.toLowerCase().includes(searchText) ||
            a.patient_phone.toLowerCase().includes(searchText)
        )
        : appointments;

    const marketplaceAppts = filteredAppts.filter(a => a.source === 'marketplace');
    const walkinAppts = filteredAppts.filter(a => a.source === 'walkin');
    
    const displayAppts = 
        viewMode === 'combined' ? filteredAppts :
        viewMode === 'marketplace' ? marketplaceAppts :
        walkinAppts;

    const pendingCount = filteredAppts.filter(a => a.status !== "completed" && a.status !== "cancelled").length;
    const nextConsultation = filteredAppts.find(a => a.status !== "completed" && a.status !== "cancelled") || filteredAppts[0];

    return (
        <div className="space-y-5 max-w-2xl mx-auto">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Today Schedules</h1>
                    <p className="text-sm text-slate-500">Tap a schedule card to open patient details and consultation tools.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchSchedule()} disabled={scheduleLoading} className="shrink-0">
                    <RefreshCw className={`w-4 h-4 mr-2 ${scheduleLoading ? "animate-spin" : ""}`} /> Refresh
                </Button>
            </div>

            {/* Follow-up Today Section */}
            {followUps.length > 0 && (
                <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                <Activity className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900">Follow-up Today</h3>
                                <p className="text-[10px] text-slate-500">{followUps.length} patients expected for review</p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex overflow-x-auto gap-3 pb-2 no-scrollbar">
                        {followUps.map((f) => (
                            <div key={f.id} className="min-w-[200px] bg-slate-50 rounded-xl p-3 border border-slate-100">
                                <div className="text-sm font-medium text-slate-900 truncate">{f.patient_name}</div>
                                <div className="text-[10px] text-slate-500 mb-2 truncate">{f.clinics?.name || 'Clinic'}</div>
                                <div className="flex gap-2">
                                    <Button 
                                        size="sm" 
                                        variant="outline" 
                                        className="h-7 text-[10px] flex-1 border-green-200 text-green-700 hover:bg-green-50"
                                        onClick={() => handleFollowUpStatus(f.id, 'attended')}
                                    >
                                        Attended
                                    </Button>
                                    <Button 
                                        size="sm" 
                                        variant="outline" 
                                        className="h-7 text-[10px] flex-1 border-red-200 text-red-700 hover:bg-red-50"
                                        onClick={() => handleFollowUpStatus(f.id, 'missed')}
                                    >
                                        Missed
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Earnings Summary Widget */}
            {earningsSummary && (earningsSummary.total_earned > 0 || earningsSummary.pending_payout > 0) && (
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white border rounded-2xl p-4 shadow-sm">
                        <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Earned this month</p>
                        <p className="text-xl font-black mt-1 text-slate-900 tracking-tight">
                            ₹{earningsSummary.total_earned.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-green-600 font-bold mt-1">
                            {earningsSummary.total_consultations} consultations
                        </p>
                    </div>

                    <div className="bg-white border rounded-2xl p-4 shadow-sm">
                        <p className="text-[11px] text-slate-500 uppercase font-bold tracking-wider">Pending payout</p>
                        <p className={`text-xl font-black mt-1 tracking-tight ${
                            earningsSummary.pending_payout > 0 ? 'text-amber-600' : 'text-slate-900'
                        }`}>
                            ₹{earningsSummary.pending_payout.toLocaleString('en-IN')}
                        </p>
                        <button
                            onClick={() => navigate('/doctor/earnings')}
                            className="text-[10px] text-primary font-bold underline mt-1 block text-left"
                        >
                            View details →
                        </button>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <Card className="border-slate-200">
                    <CardContent className="pt-4 pb-4">
                        <div className="text-[11px] text-slate-500">Total Today</div>
                        <div className="text-2xl font-bold text-slate-900">{appointments.length}</div>
                    </CardContent>
                </Card>
                <Card className="border-slate-200">
                    <CardContent className="pt-4 pb-4">
                        <div className="text-[11px] text-slate-500">Pending</div>
                        <div className="text-2xl font-bold text-primary">{pendingCount}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Card className="border-slate-200">
                    <CardContent className="pt-4 pb-4 space-y-2">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1"><UserCircle className="w-3.5 h-3.5" /> Profile</div>
                        <div className="text-sm font-semibold text-slate-900">{doctorProfile.name}</div>
                        <div className="text-xs text-slate-600">{doctorProfile.specialty} • {doctorProfile.experience_years} yrs</div>
                        <div className="text-xs text-primary font-semibold">₹{doctorProfile.consultation_fee} fee</div>
                        <Button asChild variant="ghost" className="h-8 px-0 text-primary">
                            <Link to="/doctor/profile">Manage Profile <ChevronRight className="w-4 h-4 ml-1" /></Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-slate-200">
                    <CardContent className="pt-4 pb-4 space-y-2">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1"><Activity className="w-3.5 h-3.5" /> Consultation Details</div>
                        <div className="text-sm font-semibold text-slate-900">{nextConsultation?.patient_name || "No active patient"}</div>
                        <div className="text-xs text-slate-600">
                            {nextConsultation 
                                ? new Date(nextConsultation.appointment_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) 
                                : "No pending queue"}
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-1">
                            {nextConsultation?.source === 'walkin' ? 'Walk-in' : 'Online Booking'}
                        </div>
                        {nextConsultation && (
                            <Button asChild variant="ghost" className="h-8 px-0 text-primary">
                                <Link to={`/doctor/appointments/${nextConsultation.id}`}>Open Consultation <ChevronRight className="w-4 h-4 ml-1" /></Link>
                            </Button>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card className="border-slate-200">
                <CardContent className="pt-4 pb-3 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="text-[11px] text-slate-500 flex items-center gap-1"><History className="w-3.5 h-3.5" /> Patient History Snapshot</div>
                        <Button asChild variant="ghost" className="h-8 text-primary">
                            <Link to="/doctor/history">View Full History <ChevronRight className="w-4 h-4 ml-1" /></Link>
                        </Button>
                    </div>
                    <div className="space-y-2">
                        {recentPatients.length === 0 ? (
                            <p className="text-sm text-slate-400 text-center py-4">No patient history yet</p>
                        ) : recentPatients.map((patient) => (
                            <div key={patient.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white p-2.5">
                                <div>
                                    <div className="text-sm font-medium text-slate-900">{patient.name}</div>
                                    <div className="text-[11px] text-slate-500">{patient.phone}</div>
                                </div>
                                <div className="text-right">
                                    <div className="text-[11px] text-slate-500">Last: {patient.lastVisit}</div>
                                    <div className="text-[11px] font-semibold text-primary">{patient.visitCount} visits</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Section header */}
            <div className="flex items-center justify-between mb-3 border-t pt-5">
                <h2 className="text-base font-semibold">
                    Today's Schedule
                </h2>
                <span className="text-xs text-muted-foreground">
                    {appointments.length} total
                </span>
            </div>

            {/* View mode toggle */}
            <ToggleGroup
                type="single"
                value={viewMode}
                onValueChange={v => {
                    if (v) setViewMode(v as typeof viewMode);
                }}
                className="mb-4 w-full bg-slate-100/50 p-1 rounded-xl"
            >
                <ToggleGroupItem
                    value="combined"
                    className="flex-1 text-xs h-8 rounded-lg data-[state=on]:bg-white data-[state=on]:shadow-sm"
                >
                    All ({appointments.length})
                </ToggleGroupItem>
                <ToggleGroupItem
                    value="marketplace"
                    className="flex-1 text-xs h-8 rounded-lg data-[state=on]:bg-white data-[state=on]:shadow-sm"
                >
                    Marketplace ({marketplaceAppts.length})
                </ToggleGroupItem>
                <ToggleGroupItem
                    value="walkin"
                    className="flex-1 text-xs h-8 rounded-lg data-[state=on]:bg-white data-[state=on]:shadow-sm"
                >
                    Walk-in ({walkinAppts.length})
                </ToggleGroupItem>
            </ToggleGroup>

            {/* MOBILE: single column */}
            <div className="md:hidden">
                {scheduleLoading ? (
                    <LoadingSkeleton />
                ) : displayAppts.length === 0 ? (
                    <EmptyState
                        icon={CalendarCheck}
                        title="No patients today"
                        description={
                            viewMode === 'combined'
                                ? "Your schedule is clear for today"
                                : viewMode === 'marketplace'
                                    ? "No online bookings today"
                                    : "No walk-in patients today"
                        }
                    />
                ) : (
                    <AnimatePresence mode="popLayout">
                        <div className="space-y-3">
                            {displayAppts.map(appt => (
                                <AppointmentCard
                                    key={appt.id}
                                    {...cardProps(appt)}
                                />
                            ))}
                        </div>
                    </AnimatePresence>
                )}
            </div>

            {/* DESKTOP: two columns */}
            <div className="hidden md:grid md:grid-cols-2 gap-6">
                {/* Marketplace column */}
                <div>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b">
                        <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                        <h3 className="text-sm font-semibold">Marketplace</h3>
                        <span className="text-xs bg-secondary text-primary px-2 py-0.5 rounded-full ml-auto">
                            {marketplaceAppts.length}
                        </span>
                    </div>
                    {scheduleLoading ? (
                        <LoadingSkeleton />
                    ) : marketplaceAppts.length === 0 ? (
                        <EmptyState
                            icon={CalendarCheck}
                            title="No online bookings"
                            description="Marketplace bookings appear here"
                        />
                    ) : (
                        <AnimatePresence mode="popLayout">
                            <div className="space-y-3">
                                {marketplaceAppts.map(appt => (
                                    <AppointmentCard
                                        key={appt.id}
                                        {...cardProps(appt)}
                                    />
                                ))}
                            </div>
                        </AnimatePresence>
                    )}
                </div>

                {/* Walk-in column */}
                <div>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b">
                        <div className="h-2 w-2 rounded-full bg-warning flex-shrink-0" />
                        <h3 className="text-sm font-semibold">Walk-in</h3>
                        <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded-full ml-auto">
                            {walkinAppts.length}
                        </span>
                    </div>
                    {scheduleLoading ? (
                        <LoadingSkeleton />
                    ) : walkinAppts.length === 0 ? (
                        <EmptyState
                            icon={UserPlus}
                            title="No walk-ins yet"
                            description="Walk-ins added by clinic appear here"
                        />
                    ) : (
                        <AnimatePresence mode="popLayout">
                            <div className="space-y-3">
                                {walkinAppts.map(appt => (
                                    <AppointmentCard
                                        key={appt.id}
                                        {...cardProps(appt)}
                                    />
                                ))}
                            </div>
                        </AnimatePresence>
                    )}
                </div>
            </div>


            {/* AI Scribe Upgrade Modal */}
            <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <div className="mx-auto w-12 h-12 bg-teal-50 rounded-full flex items-center justify-center mb-4">
                            <BrainCircuit className="w-6 h-6 text-teal-600" />
                        </div>
                        <DialogTitle className="text-center text-xl">Unlock AI Medical Scribe</DialogTitle>
                        <DialogDescription className="text-center pt-2">
                            Automate your clinical documentation. Record consultations, transcribe in real-time, and generate structured SOAP notes instantly with Aasaanop Pro.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-slate-900">Aasaanop Pro</span>
                                <span className="font-bold text-teal-700">₹999/month</span>
                            </div>
                            <ul className="text-sm text-slate-600 space-y-2">
                                <li className="flex items-center gap-2">✓ Unlimited AI Consultations</li>
                                <li className="flex items-center gap-2">✓ Hindi & English Support</li>
                                <li className="flex items-center gap-2">✓ Secure 90-day Storage</li>
                            </ul>
                        </div>
                    </div>
                    <DialogFooter className="sm:justify-center flex-col gap-2">
                        <Button className="w-full bg-teal-600 hover:bg-teal-700 h-11" onClick={() => { setShowUpgradeModal(false); navigate('/doctor/profile'); }}>
                            Upgrade to Pro
                        </Button>
                        <Button variant="ghost" className="w-full h-11" onClick={() => setShowUpgradeModal(false)}>
                            Maybe Later
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
