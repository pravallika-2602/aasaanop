import { useState, useEffect, useCallback } from "react";
import { 
    CalendarCheck, 
    CalendarPlus, 
    Phone, 
    Clock, 
    AlertCircle, 
    CheckCircle2, 
    XCircle, 
    RotateCcw, 
    ChevronDown,
    Search,
    Calendar,
    Users,
    MoreVertical
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from "@/shared/components/ui/select";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetFooter,
} from "@/shared/components/ui/sheet";
import { Label } from "@/shared/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import { useToast } from "@/shared/hooks/use-toast";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { authService } from "@/modules/auth/auth.service";
import { clinicService, FollowUp } from "@/modules/clinic/clinic.service";
import { StatusBadge } from "@/shared/components/ui/StatusBadge";
import { SourceBadge } from "@/shared/components/ui/SourceBadge";
import { EmptyState, LoadingSkeleton } from "@/shared/components/ui";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

export default function FollowUpPage() {
    const [followUps, setFollowUps] = useState<FollowUp[]>([]);
    const [doctors, setDoctors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [clinicId, setClinicId] = useState<string>("");
    
    // Filters
    const [doctorFilter, setDoctorFilter] = useState('all');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    
    // UI State
    const [showAddSheet, setShowAddSheet] = useState(false);
    const [rescheduleId, setRescheduleId] = useState<string | null>(null);
    const [rescheduleDate, setRescheduleDate] = useState('');
    const isMobile = useIsMobile();
    const { toast } = useToast();

    // Add follow-up form state
    const [addForm, setAddForm] = useState({
        patientName: '',
        patientPhone: '',
        doctorId: '',
        source: 'walkin' as 'walkin' | 'marketplace',
        followUpDate: '',
        notes: ''
    });

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    const fetchData = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const id = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            if (!id) throw new Error("Clinic ID not found");
            setClinicId(id);

            const [followUpsData, doctorsData] = await Promise.all([
                clinicService.getFollowUps(id, {
                    doctorId: doctorFilter,
                    dateFrom,
                    dateTo
                }),
                clinicService.getLinkedDoctors(id)
            ]);

            setFollowUps(followUpsData);
            setDoctors(doctorsData);
        } catch (err: any) {
            toast({ title: "Sync failed", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [doctorFilter, dateFrom, dateTo, toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const handleAddFollowUp = async () => {
        if (!addForm.patientName || !addForm.patientPhone || !addForm.doctorId || !addForm.followUpDate) {
            toast({ title: "Validation Error", description: "Please fill all required fields", variant: "destructive" });
            return;
        }

        try {
            await clinicService.addFollowUp({
                clinicId,
                doctorId: addForm.doctorId,
                patientName: addForm.patientName,
                patientPhone: addForm.patientPhone,
                source: addForm.source,
                followUpDate: addForm.followUpDate,
                notes: addForm.notes
            });
            toast({ title: "Follow-up Added", description: "Reminder scheduled for patient." });
            setShowAddSheet(false);
            setAddForm({
                patientName: '',
                patientPhone: '',
                doctorId: '',
                source: 'walkin',
                followUpDate: '',
                notes: ''
            });
            void fetchData(true);
        } catch (err: any) {
            toast({ title: "Action failed", description: err.message, variant: "destructive" });
        }
    };

    const handleUpdateStatus = async (id: string, status: 'attended' | 'missed' | 'rescheduled', newDate?: string) => {
        try {
            await clinicService.updateFollowUpStatus(id, status, newDate);
            toast({ title: `Marked as ${status}` });
            setRescheduleId(null);
            void fetchData(true);
        } catch (err: any) {
            toast({ title: "Update failed", description: err.message, variant: "destructive" });
        }
    };

    const todayFollowUps = followUps.filter(f => f.follow_up_date === today && f.status === 'pending');
    const upcomingFollowUps = followUps.filter(f => f.follow_up_date > today || f.status === 'rescheduled' || (f.follow_up_date === today && f.status !== 'pending'));

    return (
        <div className="p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
            {/* Page header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Follow-ups</h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {todayFollowUps.length} patient{todayFollowUps.length !== 1 ? 's' : ''} due for follow-up today
                    </p>
                </div>
                <Button 
                    onClick={() => setShowAddSheet(true)}
                    className="gap-2 bg-primary hover:bg-primary/90 rounded-2xl px-6 h-12 font-bold shadow-lg shadow-primary/20"
                >
                    <CalendarPlus className="h-5 w-5" />
                    New Follow-up
                </Button>
            </div>

            {/* Today's Due Section */}
            {todayFollowUps.length > 0 && (
                <div className="bg-primary/5 border border-primary/20 rounded-[2.5rem] p-8 space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full bg-primary animate-pulse" />
                        <h2 className="text-lg font-black text-primary tracking-tight">Due Today</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {todayFollowUps.map(f => (
                            <FollowUpCard
                                key={f.id}
                                followUp={f}
                                onAttended={(id) => handleUpdateStatus(id, 'attended')}
                                onMissed={(id) => handleUpdateStatus(id, 'missed')}
                                onReschedule={(id, date) => handleUpdateStatus(id, 'rescheduled', date)}
                                isRescheduling={rescheduleId === f.id}
                                setRescheduling={(id) => setRescheduleId(id)}
                                highlight
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Controls & List */}
            <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-3xl border border-slate-200">
                    <div className="flex-1 min-w-[200px] relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input 
                            placeholder="Search patients..." 
                            className="pl-11 h-11 bg-slate-50/50 border-none rounded-2xl text-sm font-medium"
                        />
                    </div>
                    
                    <Select value={doctorFilter} onValueChange={setDoctorFilter}>
                        <SelectTrigger className="w-[200px] h-11 rounded-2xl border-slate-200 font-bold text-xs bg-slate-50/50">
                            <SelectValue placeholder="All Doctors" />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl">
                            <SelectItem value="all">All Doctors</SelectItem>
                            {doctors.map(d => (
                                <SelectItem key={d.id} value={d.id}>Dr. {d.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="flex items-center gap-2">
                        <Input
                            type="date"
                            value={dateFrom}
                            onChange={e => setDateFrom(e.target.value)}
                            className="h-11 w-auto rounded-2xl border-slate-200 text-xs font-bold bg-slate-50/50"
                        />
                        <span className="text-slate-400 font-bold">to</span>
                        <Input
                            type="date"
                            value={dateTo}
                            onChange={e => setDateTo(e.target.value)}
                            className="h-11 w-auto rounded-2xl border-slate-200 text-xs font-bold bg-slate-50/50"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 px-2">Upcoming & Recent</h2>
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[1, 2, 3].map(i => <LoadingSkeleton key={i} />)}
                        </div>
                    ) : upcomingFollowUps.length === 0 ? (
                        <Card className="rounded-[2.5rem] border-dashed border-2 py-20 bg-slate-50/50">
                            <EmptyState
                                icon={CalendarCheck}
                                title="No matching follow-ups"
                                description="Try adjusting your filters or add a new follow-up for a patient."
                            />
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <AnimatePresence>
                                {upcomingFollowUps.map(f => (
                                    <FollowUpCard
                                        key={f.id}
                                        followUp={f}
                                        onAttended={(id) => handleUpdateStatus(id, 'attended')}
                                        onMissed={(id) => handleUpdateStatus(id, 'missed')}
                                        onReschedule={(id, date) => handleUpdateStatus(id, 'rescheduled', date)}
                                        isRescheduling={rescheduleId === f.id}
                                        setRescheduling={(id) => setRescheduleId(id)}
                                    />
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>

            {/* Add Sheet */}
            <Sheet open={showAddSheet} onOpenChange={setShowAddSheet}>
                <SheetContent side={isMobile ? "bottom" : "right"} className={cn("sm:max-w-md p-0 overflow-hidden", isMobile ? "rounded-t-[2.5rem] h-[90vh]" : "rounded-l-[2.5rem]")}>
                    <div className="h-full flex flex-col">
                        <div className="p-8 border-b border-slate-100 bg-slate-50/30">
                            <SheetHeader>
                                <SheetTitle className="text-2xl font-black tracking-tight">Schedule Follow-up</SheetTitle>
                                <SheetDescription className="text-slate-500 font-medium">Add a patient to the follow-up tracker for post-consultation reminders.</SheetDescription>
                            </SheetHeader>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 space-y-6">
                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Patient Phone</Label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        type="tel" 
                                        placeholder="10-digit mobile number" 
                                        className="pl-11 h-12 bg-slate-50 border-none rounded-2xl font-bold"
                                        value={addForm.patientPhone}
                                        onChange={e => setAddForm(prev => ({ ...prev, patientPhone: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Patient Name</Label>
                                <div className="relative">
                                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        placeholder="Full Name" 
                                        className="pl-11 h-12 bg-slate-50 border-none rounded-2xl font-bold"
                                        value={addForm.patientName}
                                        onChange={e => setAddForm(prev => ({ ...prev, patientName: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Assign Doctor</Label>
                                <Select value={addForm.doctorId} onValueChange={(val) => setAddForm(prev => ({ ...prev, doctorId: val }))}>
                                    <SelectTrigger className="h-12 bg-slate-50 border-none rounded-2xl font-bold">
                                        <SelectValue placeholder="Select Doctor" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-2xl">
                                        {doctors.map(d => (
                                            <SelectItem key={d.id} value={d.id}>Dr. {d.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Source Type</Label>
                                <RadioGroup 
                                    value={addForm.source} 
                                    onValueChange={(val: any) => setAddForm(prev => ({ ...prev, source: val }))}
                                    className="flex gap-4"
                                >
                                    <div className="flex items-center space-x-2 bg-slate-50 px-4 py-3 rounded-2xl flex-1 cursor-pointer">
                                        <RadioGroupItem value="walkin" id="src-walkin" />
                                        <Label htmlFor="src-walkin" className="font-bold cursor-pointer">Walk-in</Label>
                                    </div>
                                    <div className="flex items-center space-x-2 bg-slate-50 px-4 py-3 rounded-2xl flex-1 cursor-pointer">
                                        <RadioGroupItem value="marketplace" id="src-marketplace" />
                                        <Label htmlFor="src-marketplace" className="font-bold cursor-pointer">Marketplace</Label>
                                    </div>
                                </RadioGroup>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Follow-up Date</Label>
                                <div className="relative">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        type="date" 
                                        min={tomorrow}
                                        className="pl-11 h-12 bg-slate-50 border-none rounded-2xl font-bold"
                                        value={addForm.followUpDate}
                                        onChange={e => setAddForm(prev => ({ ...prev, followUpDate: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-slate-400">Clinical Notes (Optional)</Label>
                                <Textarea 
                                    placeholder="Brief instructions or reason for follow-up..." 
                                    className="bg-slate-50 border-none rounded-2xl font-medium p-4 min-h-[100px]"
                                    value={addForm.notes}
                                    onChange={e => setAddForm(prev => ({ ...prev, notes: e.target.value }))}
                                />
                            </div>

                            {addForm.source === 'walkin' && (
                                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
                                    <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                                    <p className="text-xs text-amber-800 font-medium">₹7 credit will be deducted from your clinic wallet for the automated WhatsApp follow-up reminder.</p>
                                </div>
                            )}
                        </div>

                        <div className="p-8 bg-white border-t border-slate-100">
                            <Button className="w-full h-14 rounded-[1.25rem] text-base font-black tracking-tight" onClick={handleAddFollowUp}>
                                Schedule Follow-up
                            </Button>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}

interface FollowUpCardProps {
    followUp: FollowUp;
    onAttended: (id: string) => void;
    onMissed: (id: string) => void;
    onReschedule: (id: string, newDate: string) => void;
    isRescheduling: boolean;
    setRescheduling: (id: string | null) => void;
    highlight?: boolean;
}

function FollowUpCard({ followUp, onAttended, onMissed, onReschedule, isRescheduling, setRescheduling, highlight }: FollowUpCardProps) {
    const [resDate, setResDate] = useState('');
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
        >
            <Card className={cn(
                "group relative overflow-hidden transition-all duration-300 border-slate-200/60 shadow-md rounded-[2rem]",
                highlight ? "border-primary/30 ring-4 ring-primary/5" : "hover:border-primary/20"
            )}>
                <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <h3 className="font-black text-slate-900 tracking-tight">{followUp.patient_name}</h3>
                                <SourceBadge source={followUp.source} token="Follow-up" />
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                                <span>Dr. {followUp.doctor_name}</span>
                                <span className="h-1 w-1 rounded-full bg-slate-300" />
                                <span>{new Date(followUp.follow_up_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                            </div>
                        </div>
                        <StatusBadge status={followUp.status as any} />
                    </div>

                    {followUp.notes && (
                        <p className="text-sm text-slate-600 font-medium italic border-l-2 border-slate-200 pl-3 py-1">
                            "{followUp.notes}"
                        </p>
                    )}

                    {followUp.source === 'walkin' && followUp.status === 'pending' && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                            ₹7 credit used · WhatsApp reminder set
                        </p>
                    )}

                    {isRescheduling ? (
                        <div className="space-y-3 bg-slate-50 p-4 rounded-2xl animate-in slide-in-from-top duration-300">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">New Date</Label>
                            <div className="flex gap-2">
                                <Input 
                                    type="date" 
                                    min={tomorrow}
                                    className="h-10 bg-white border-slate-200 rounded-xl font-bold text-sm"
                                    value={resDate}
                                    onChange={e => setResDate(e.target.value)}
                                />
                                <Button 
                                    size="sm" 
                                    className="h-10 rounded-xl px-4"
                                    onClick={() => onReschedule(followUp.id, resDate)}
                                    disabled={!resDate}
                                >
                                    Save
                                </Button>
                                <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-10 rounded-xl px-4"
                                    onClick={() => setRescheduling(null)}
                                >
                                    <XCircle className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ) : followUp.status === 'pending' && (
                        <div className="flex items-center gap-2 pt-2">
                            <Button 
                                variant="default" 
                                size="sm" 
                                className="flex-1 rounded-xl h-10 font-bold gap-1.5"
                                onClick={() => onAttended(followUp.id)}
                            >
                                <CheckCircle2 className="h-4 w-4" />
                                Attended
                            </Button>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="flex-1 rounded-xl h-10 font-bold gap-1.5 border-slate-200"
                                onClick={() => setRescheduling(followUp.id)}
                            >
                                <RotateCcw className="h-4 w-4" />
                                Reschedule
                            </Button>
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="rounded-xl h-10 font-bold text-red-600 border-red-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 px-3"
                                onClick={() => onMissed(followUp.id)}
                            >
                                <XCircle className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
