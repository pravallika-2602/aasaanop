import { useCallback, useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import {
    ArrowLeft,
    Upload,
    FileText,
    Calendar,
    CheckCircle2,
    History,
    User,
    Phone,
    Clock,
    ExternalLink,
    ClipboardList,
    Printer,
    ChevronDown
} from "lucide-react";
import { 
    Select, 
    SelectContent, 
    SelectItem, 
    SelectTrigger, 
    SelectValue 
} from "@/shared/components/ui/select";
import { Label } from "@/shared/components/ui/label";
import { generatePrescriptionHTML } from '@/shared/utils/receiptUtils';

import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";

interface AppointmentDetail {
    id: string;
    patient_id: string;
    patient_name: string;
    patient_phone: string;
    chief_complaint: string;
    hospital_name: string;
    hospital_id: string;
    clinical_notes: string;
    follow_up_date: string | null;
    appointment_time: string; // formatted from slots.date + slots.time
    status: string;
}

type QueueStatus = 'arrived' | 'in_consultation' | 'completed' | 'cancelled';

interface Medication {
    name: string;
    dosage: string;
    freq: string;
    duration: string;
}

interface MedicalReportItem {
    id: string;
    created_at: string;
    report_type?: string | null;
    file_url?: string | null;
}

interface VisitHistoryItem {
    id: string;
    created_at: string;
    chief_complaint?: string | null;
    slots?: { date?: string | null; time?: string | null } | null;
}

interface AppointmentDetailRow {
    id: string;
    patient_id: string;
    hospital_id: string;
    chief_complaint?: string | null;
    clinical_notes?: string | null;
    follow_up_date?: string | null;
    status: string;
    patients?: { name?: string | null; phone?: string | null } | null;
    hospitals?: { name?: string | null } | null;
    slots?: { date?: string | null; time?: string | null } | null;
}

export default function AppointmentDetail() {
    const { id } = useParams();
    const [appt, setAppt] = useState<AppointmentDetail | null>(null);
    const [notes, setNotes] = useState("");
    const [followUp, setFollowUp] = useState("");
    const [history, setHistory] = useState<MedicalReportItem[]>([]);
    const [visitHistory, setVisitHistory] = useState<VisitHistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [meds, setMeds] = useState<Medication[]>([]);
    const [referralTarget, setReferralTarget] = useState("");
    const [facilities, setFacilities] = useState<Array<{id: string, name: string, type: string}>>([]);
    const [doctorProfile, setDoctorProfile] = useState<{name: string} | null>(null);
    const [lastSavedRx, setLastSavedRx] = useState<{
        patientName: string;
        medicines: Medication[];
        notes: string;
        doctorName: string;
        issuedAt: string;
    } | null>(null);

    const navigate = useNavigate();
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const handleAddMed = () => {
        setMeds([...meds, { name: "", dosage: "", freq: "", duration: "" }]);
    };

    const handleRemoveMed = (index: number) => {
        setMeds(meds.filter((_, i) => i !== index));
    };

    const handleUpdateMed = (index: number, field: keyof Medication, value: string) => {
        const newMeds = [...meds];
        newMeds[index][field] = value;
        setMeds(newMeds);
    };

    const handleSavePrescription = async () => {
        if (!id || !appt || meds.length === 0) return;
        setSaving(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing. Please login again.");

            const { error } = await doctorService.savePrescription({
                booking_id: id,
                patient_id: appt.patient_id,
                doctor_id: doctorId,
                hospital_id: appt.hospital_id,
                diagnosis: notes.substring(0, 500),
                medications: meds,
                notes: notes
            });

            if (error) throw error;
            
            const doctorName = doctorProfile?.name 
                || session?.user?.user_metadata?.full_name 
                || 'Doctor';

            setLastSavedRx({
                patientName: appt.patient_name,
                medicines: meds,
                notes: notes,
                doctorName,
                issuedAt: new Date().toISOString()
            });

            toast({ title: "e-Rx Generated", description: "Prescription saved and sent to patient." });
        } catch (err: unknown) {
            toast({ title: "Save failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const updateStatus = async (status: QueueStatus) => {
        try {
            await doctorService.updateQueueStatus(id!, status);
            setAppt(prev => prev ? { ...prev, status } : null);
            toast({ title: `Status: ${status.toUpperCase()}`, description: "Queue updated in real-time." });
        } catch (err: unknown) {
            toast({ title: "Update failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const handleCreateReferral = async () => {
        if (!id || !appt || !referralTarget) return;
        setSaving(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing. Please login again.");

            const { error } = await doctorService.createReferral({
                referrer_doctor_id: doctorId,
                source_hospital_id: appt.hospital_id,
                target_hospital_id: referralTarget || appt.hospital_id,
                patient_id: appt.patient_id,
                service_requested: "Consultation/Diagnostics", // Specific service can be added later
                notes: `Clinical notes: ${referralTarget}`,
                status: 'pending'
            });

            if (error) throw error;
            toast({ title: "Referral Dispatched", description: `Referral logged to marketplace successfully.` });
            setReferralTarget("");
        } catch (err: unknown) {
            toast({ title: "Referral failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            if (!id) throw new Error("ID not found");
            const { data, error } = await doctorService.getAppointmentDetail(id);

            if (error) throw error;

            const res = data as AppointmentDetailRow;
            const slotDate = res.slots?.date ? new Date(res.slots.date).toLocaleDateString('en-IN') : '';
            const slotTime = res.slots?.time ? res.slots.time.slice(0, 5) : '';
            const formatted = {
                id: res.id,
                patient_id: res.patient_id,
                patient_name: res.patients?.name || "Patient",
                patient_phone: res.patients?.phone || "",
                chief_complaint: res.chief_complaint || "Routine",
                hospital_id: res.hospital_id,
                hospital_name: res.hospitals?.name || "Facility",
                clinical_notes: res.clinical_notes || "",
                follow_up_date: res.follow_up_date,
                appointment_time: slotDate && slotTime ? `${slotDate} at ${slotTime}` : slotDate || slotTime || "—",
                status: res.status
            };

            setAppt(formatted);
            setNotes(formatted.clinical_notes);
            setFollowUp(formatted.follow_up_date ? formatted.follow_up_date.split('T')[0] : "");

            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing. Please login again.");

            const { data: pastHistory, error: historyErr } = await doctorService.getDoctorPatientHistory(doctorId, res.patient_id);
            if (historyErr) throw historyErr;
            setHistory((pastHistory as MedicalReportItem[] | null) || []);

            const { data: previousVisits, error: visitsErr } = await doctorService.getPatientHistory(res.patient_id);
            if (visitsErr) throw visitsErr;
            setVisitHistory((previousVisits as VisitHistoryItem[] | null) || []);

            // Fetch profile and facilities
            const profileRes = await doctorService.getDoctorProfile(doctorId);
            if (!profileRes.error) setDoctorProfile(profileRes.data as {name: string});

            const facilitiesData = await doctorService.getAvailableFacilities(res.hospital_id);
            setFacilities(facilitiesData);

        } catch (err: unknown) {
            toast({ title: "Failed to load session", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [id, toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const handleSaveConsultation = async () => {
        if (!id) return;
        setSaving(true);
        try {
            const { error } = await doctorService.updateConsultation(id, {
                clinical_notes: notes,
                follow_up_date: followUp ? new Date(followUp).toISOString() : null,
                status: 'completed'
            });

            if (error) throw error;
            toast({ title: "Consultation Saved", description: "Patient records updated and session closed." });
            navigate("/doctor");
        } catch (err: unknown) {
            toast({ title: "Save failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const handleUploadRx = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !appt) return;

        setUploading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing. Please login again.");

            const publicUrl = await doctorService.uploadPrescription(file, doctorId, appt.id);

            const { data: report, error: dbError } = await doctorService.saveMedicalReport({
                patient_id: appt.patient_id,
                doctor_id: doctorId,
                hospital_id: appt.hospital_id,
                file_url: publicUrl,
                report_type: 'prescription',
                notes: `Prescription issued by Dr. ${doctorProfile?.name || 'Doctor'} on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} at ${appt.hospital_name}`
            });

            if (dbError) throw dbError;

            if (report) {
                setHistory([report as MedicalReportItem, ...history]);
            }
            toast({ title: "Prescription Digitized", description: "Uploaded Rx is now part of the patient's health record." });

        } catch (err: unknown) {
            toast({ title: "Upload failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setUploading(false);
        }
    };

    if (loading) return <div className="p-20 text-center animate-pulse text-primary">Retrieving Clinical Record...</div>;
    if (!appt) return <div className="p-20 text-center">Appointment not found.</div>;

    return (
        <div className="space-y-5 sm:space-y-8 max-w-5xl mx-auto">
            <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 sm:gap-4">
                    <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="text-slate-500 hover:text-slate-900">
                        <ArrowLeft className="w-5 h-5 mr-1" /> Back
                    </Button>
                    <div className="w-px h-6 bg-slate-200 hidden sm:block" />
                    <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-primary uppercase tracking-widest">{appt.hospital_name}</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-lg w-full sm:w-auto">
                    {['arrived', 'in_consultation', 'completed'].map((s) => (
                        <Button
                            key={s}
                            variant={appt.status === s ? "default" : "ghost"}
                            size="sm"
                            onClick={() => updateStatus(s as QueueStatus)}
                            className={`text-[10px] font-black uppercase h-8 px-3 rounded-md transition-all flex-1 sm:flex-initial ${appt.status === s ? 'bg-primary shadow-lg text-white' : 'text-slate-500 hover:bg-white'}`}
                        >
                            {s.replace('_', ' ')}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-5 sm:gap-8">
                <div className="lg:col-span-3 space-y-5 sm:space-y-8">
                    <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-3xl overflow-hidden">
                        <div className="bg-primary p-5 sm:p-8 text-white relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-6 sm:p-10 opacity-10">
                                <User className="w-32 h-32 rotate-12" />
                            </div>
                            <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                                <div className="flex items-center gap-4 sm:gap-6">
                                    <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                                        <User className="w-7 h-7 sm:w-10 sm:h-10 text-white" />
                                    </div>
                                    <div className="space-y-1">
                                        <h1 className="text-2xl sm:text-4xl font-black tracking-tight break-words">{appt.patient_name}</h1>
                                        <p className="flex flex-wrap items-center gap-2 sm:gap-3 text-primary/50 font-bold text-xs sm:text-sm tracking-wide">
                                            <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" /> {appt.patient_phone}</span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
                                            <span className="flex items-center gap-1.5 leading-none">ID: {appt.patient_id.substring(0, 8)}</span>
                                        </p>
                                    </div>
                                </div>
                                <div className="text-left sm:text-right space-y-1">
                                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/50">Session Timing</div>
                                    <div className="text-base sm:text-xl font-bold">{appt.appointment_time}</div>
                                </div>
                            </div>
                        </div>

                        <CardContent className="p-4 sm:p-8 space-y-6 sm:space-y-10">
                            <section className="space-y-4">
                                <div className="text-xs font-bold uppercase tracking-widest text-slate-500">Patient Complaint</div>
                                <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-900">
                                    {appt.chief_complaint || "No chief complaint provided at booking."}
                                </div>
                            </section>

                            <section className="space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                    <div className="flex items-center gap-2 text-slate-900">
                                        <ClipboardList className="w-5 h-5 text-primary" />
                                        <h2 className="text-sm font-black uppercase tracking-widest">Clinical Notes & Assessment</h2>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 uppercase tracking-tighter">Drafting Auto-Save Enabled</span>
                                </div>
                                <Textarea
                                    className="min-h-[160px] text-base sm:text-lg leading-relaxed bg-slate-50 border-none focus-visible:ring-primary rounded-2xl sm:rounded-3xl p-4 sm:p-6 italic shadow-inner"
                                    placeholder="Assess patient condition, document findings, and outline clinical plan..."
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                />
                            </section>

                            <section className="space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div className="flex items-center gap-2 text-slate-900">
                                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                                        <h2 className="text-sm font-black uppercase tracking-widest">Electronic Prescription (e-Rx)</h2>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={handleAddMed} className="h-8 rounded-full border-primary/10 text-primary hover:bg-primary/10 font-bold text-[10px] uppercase">
                                        + Add Medication
                                    </Button>
                                </div>

                                <div className="space-y-4">
                                    {meds.length === 0 && !lastSavedRx && (
                                        <div className="p-12 border-2 border-dashed border-slate-100 rounded-3xl text-center text-slate-400 font-medium italic bg-slate-50/50">
                                            No medications prescribed yet. Click "Add Medication" to begin.
                                        </div>
                                    )}
                                    {meds.map((med, idx) => (
                                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
                                            <div className="sm:col-span-4">
                                                <Input placeholder="Medicine Name" className="h-10 text-sm font-bold" value={med.name} onChange={e => handleUpdateMed(idx, 'name', e.target.value)} />
                                            </div>
                                            <div className="sm:col-span-2">
                                                <Input placeholder="Dosage" className="h-10 text-sm" value={med.dosage} onChange={e => handleUpdateMed(idx, 'dosage', e.target.value)} />
                                            </div>
                                            <div className="sm:col-span-3">
                                                <Input placeholder="Freq (e.g. 1-0-1)" className="h-10 text-sm" value={med.freq} onChange={e => handleUpdateMed(idx, 'freq', e.target.value)} />
                                            </div>
                                            <div className="sm:col-span-2">
                                                <Input placeholder="Days" className="h-10 text-sm" value={med.duration} onChange={e => handleUpdateMed(idx, 'duration', e.target.value)} />
                                            </div>
                                            <div className="sm:col-span-1 flex items-center justify-end sm:justify-center">
                                                <Button variant="ghost" size="sm" className="h-8 w-8 rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50" onClick={() => handleRemoveMed(idx)}>×</Button>
                                            </div>
                                        </div>
                                    ))}

                                    {meds.length > 0 && (
                                        <div className="flex justify-end p-2">
                                            <Button className="bg-green-600 hover:bg-green-700 h-10 px-6 w-full sm:w-auto rounded-2xl font-bold text-xs uppercase" onClick={handleSavePrescription} disabled={saving}>
                                                Save e-Rx
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {lastSavedRx && (
                                    <div className="mt-4 p-4 bg-green-50 border border-green-100 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="space-y-1">
                                            <p className="text-sm font-bold text-green-900">Prescription saved successfully</p>
                                            <p className="text-xs text-green-700">Digital record created and sent to patient.</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-9 rounded-xl border-green-200 text-green-700 bg-white hover:bg-green-100 gap-2"
                                                onClick={() => {
                                                    const html = generatePrescriptionHTML({
                                                        patient_name: lastSavedRx.patientName,
                                                        doctor_name: lastSavedRx.doctorName,
                                                        issued_at: lastSavedRx.issuedAt,
                                                        medicines: lastSavedRx.medicines,
                                                        notes: lastSavedRx.notes,
                                                        clinic_name: appt.hospital_name
                                                    });
                                                    const w = window.open('', '_blank');
                                                    if (!w) return;
                                                    w.document.write(html);
                                                    w.document.close();
                                                    w.print();
                                                }}
                                            >
                                                <Printer className="h-4 w-4" /> Print
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 rounded-xl text-slate-400"
                                                onClick={() => setLastSavedRx(null)}
                                            >
                                                Dismiss
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </CardContent>

                        <div className="bg-slate-50 border-t border-slate-100 p-4 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-4 w-full sm:w-auto">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Follow-up Date</p>
                                    <Input
                                        type="date"
                                        className="w-full sm:w-44 bg-white h-11 text-sm font-bold border-none shadow-sm rounded-xl px-4"
                                        value={followUp}
                                        onChange={e => setFollowUp(e.target.value)}
                                    />
                                </div>
                            </div>
                            <Button className="bg-slate-900 hover:bg-black h-12 sm:h-14 px-6 sm:px-10 w-full sm:w-auto rounded-2xl font-black uppercase tracking-widest shadow-2xl transition-all hover:scale-[1.02]" onClick={handleSaveConsultation} disabled={saving}>
                                {saving ? "Archiving..." : "Complete Consultation"}
                            </Button>
                        </div>
                    </Card>
                </div>

                <div className="space-y-5 sm:space-y-8">
                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                                <ExternalLink className="w-4 h-4 text-primary" /> Referral Loop
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Target Facility</Label>
                                <Select value={referralTarget} onValueChange={setReferralTarget}>
                                    <SelectTrigger className="w-full bg-slate-50/50 rounded-xl border-slate-100 text-xs text-left">
                                        <SelectValue placeholder="Select center" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {facilities.map(f => (
                                            <SelectItem key={f.id} value={f.id} className="text-xs">
                                                {f.name} <span className="text-[9px] opacity-50 ml-1">({f.type})</span>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button 
                                className="w-full bg-primary/10 text-primary hover:bg-primary/10 border-none font-bold text-[10px] uppercase h-10 rounded-xl" 
                                onClick={handleCreateReferral}
                                disabled={!referralTarget || saving}
                            >
                                Dispatch Referral
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
                        <CardHeader className="bg-primary/10 border-b border-primary/10">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-primary">
                                <History className="w-4 h-4" /> Previous Visits
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="max-h-[240px] overflow-y-auto">
                                {visitHistory.length === 0 ? (
                                    <div className="p-6 text-center text-xs text-slate-400 italic">No previous completed visits found.</div>
                                ) : (
                                    visitHistory.map((visit) => (
                                        <div key={visit.id} className="p-3 border-b border-slate-100 last:border-none">
                                            <div className="text-[10px] text-slate-500 font-semibold">
                                                {visit.slots?.date || new Date(visit.created_at).toLocaleDateString()} {visit.slots?.time ? `• ${visit.slots.time.slice(0, 5)}` : ""}
                                            </div>
                                            <div className="text-xs text-slate-700 mt-1">{visit.chief_complaint || "No complaint"}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden">
                        <CardHeader className="bg-amber-50 border-b border-amber-100">
                            <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2 text-amber-700">
                                <History className="w-4 h-4" /> Patient Timeline
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="max-h-[340px] overflow-y-auto">
                                {history.length === 0 ? (
                                    <div className="p-10 text-center text-xs text-slate-400 italic">Fresh Case Records.</div>
                                ) : (
                                    history.map((h) => (
                                        <div key={h.id} className="p-4 border-b border-slate-50 last:border-none flex items-center justify-between hover:bg-slate-50 transition-colors">
                                            <div className="space-y-0.5">
                                                <div className="text-[9px] text-slate-400 font-bold uppercase">{new Date(h.created_at).toLocaleDateString()}</div>
                                                <div className="text-[11px] font-black text-slate-700 uppercase">{h.report_type} record</div>
                                            </div>
                                            <a href={h.file_url} target="_blank" rel="noreferrer" className="p-2 bg-white border border-slate-100 rounded-lg shadow-sm hover:scale-110 transition-transform">
                                                <ExternalLink className="w-3 h-3 text-primary" />
                                            </a>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
            
            <section className="mt-8 border-t border-slate-100 pt-8">
                <div className="flex items-center gap-2 mb-6">
                    <FileText className="w-5 h-5 text-primary" />
                    <h2 className="text-sm font-black uppercase tracking-widest">Digitize Physical Prescription</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-6">
                    <Card className="border-2 border-dashed border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group rounded-3xl">
                        <CardContent className="flex flex-col items-center justify-center py-12">
                            <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <Upload className="w-8 h-8 text-primary" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">Upload Script</h3>
                            <p className="text-xs text-slate-500 mt-1 mb-6">PDF or High-res JPEG/PNG</p>
                            <input 
                                type="file" 
                                id="rx-upload" 
                                className="hidden" 
                                accept="image/*,application/pdf"
                                onChange={handleUploadRx}
                            />
                            <Button 
                                variant="outline" 
                                className="rounded-xl border-primary/10 text-primary font-bold"
                                onClick={() => document.getElementById('rx-upload')?.click()}
                                disabled={uploading}
                            >
                                {uploading ? "Uploading..." : "Select File"}
                            </Button>
                        </CardContent>
                    </Card>
                    <div className="bg-primary rounded-3xl p-8 text-white flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                                <CheckCircle2 className="w-6 h-6 text-primary/70" />
                            </div>
                            <span className="font-bold text-lg">Smart Digitization</span>
                        </div>
                        <p className="text-primary/50 text-sm leading-relaxed mb-6">
                            Upload a physical prescription to instantly convert it into the patient's digital health timeline. Secure, encrypted, and accessible via the patient app.
                        </p>
                        <div className="flex items-center gap-1.5 grayscale opacity-50">
                            {[1,2,3].map(i => <div key={i} className="w-8 h-1 bg-white/20 rounded-full" />)}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
