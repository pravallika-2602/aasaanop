import { useState, useEffect, useCallback } from "react";
import { 
    FileText, 
    Plus, 
    Minus, 
    Save, 
    Search,
    UserCircle,
    Printer,
    History
} from "lucide-react";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { Label } from "@/shared/components/ui/label";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { doctorService, type DoctorAppointment } from "@/modules/doctor/doctor.service";

export default function Prescriptions() {
    const [loading, setLoading] = useState(true);
    const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
    const [search, setSearch] = useState("");
    const [selectedPatient, setSelectedPatient] = useState<DoctorAppointment | null>(null);
    const [medicines, setMedicines] = useState([{ name: "", dose: "", duration: "", frequency: "" }]);
    const [notes, setNotes] = useState("");
    const [diagnosis, setDiagnosis] = useState("");
    const [saving, setSaving] = useState(false);
    const { toast } = useToast();

    const fetchPatients = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) return;

            // Fetch today's appointments for quick selection
            const todayAppts = await doctorService.getTodaysSchedule(doctorId);
            // Filter out cancelled
            setAppointments(todayAppts.filter(a => a.status !== 'cancelled'));
        } catch (err) {
            console.error("Failed to fetch patients:", err);
            toast({ title: "Failed to load patients", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchPatients();
    }, [fetchPatients]);

    const handleSave = async () => {
        if (!selectedPatient) return;
        const validMedicines = medicines.filter(m => m.name.trim());
        if (validMedicines.length === 0 && !notes.trim() && !diagnosis.trim()) {
            toast({ title: "Prescription is empty", variant: "destructive" });
            return;
        }

        setSaving(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            const doctorName = session?.user.user_metadata?.name || "Doctor";
            if (!doctorId) return;

            // Save to medical_reports via saveQuickPrescription (which creates a rich report)
            // or we could use the prescriptions table directly.
            // Using saveQuickPrescription for uniformity with Dashboard
            await doctorService.saveQuickPrescription({
                appointmentId: selectedPatient.id,
                source: selectedPatient.source,
                patientName: selectedPatient.patient_name,
                doctorId,
                clinicId: 'online', // Or infer from activeClinic
                doctorName,
                medicines: validMedicines.map(m => ({ name: m.name, dose: `${m.dose} | ${m.frequency} | ${m.duration}` })),
                notes: `Diagnosis: ${diagnosis}\n\nNotes: ${notes}`,
            });

            toast({ title: "Prescription Saved Successfully" });
            
            // Reset
            setMedicines([{ name: "", dose: "", duration: "", frequency: "" }]);
            setNotes("");
            setDiagnosis("");
            setSelectedPatient(null);
            
        } catch (err) {
            console.error(err);
            toast({ title: "Failed to save prescription", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const filteredAppointments = appointments.filter(a => 
        a.patient_name.toLowerCase().includes(search.toLowerCase()) ||
        a.patient_phone.includes(search)
    );

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Digital Prescription Builder</h1>
                    <p className="text-sm text-slate-500">Create, save, and print patient prescriptions</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Panel: Patient Selection */}
                <div className="lg:col-span-1 space-y-4">
                    <Card className="border-slate-200">
                        <CardContent className="p-4 space-y-4">
                            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                <History className="w-4 h-4 text-primary" />
                                Select Patient
                            </h3>
                            
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input 
                                    placeholder="Search today's patients..." 
                                    className="pl-9 bg-slate-50"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2 max-h-[500px] overflow-y-auto no-scrollbar">
                                {loading ? (
                                    <p className="text-sm text-slate-500 text-center py-4">Loading...</p>
                                ) : filteredAppointments.length === 0 ? (
                                    <p className="text-sm text-slate-500 text-center py-4">No patients found today.</p>
                                ) : (
                                    filteredAppointments.map(appt => (
                                        <div 
                                            key={appt.id}
                                            onClick={() => setSelectedPatient(appt)}
                                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                                selectedPatient?.id === appt.id 
                                                    ? 'bg-primary/10 border-primary/20' 
                                                    : 'bg-white border-slate-100 hover:border-primary/10 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="font-semibold text-slate-900 text-sm">{appt.patient_name}</div>
                                            <div className="text-[11px] text-slate-500 flex justify-between mt-1">
                                                <span>{new Date(appt.appointment_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                                                <span className="capitalize">{appt.source}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Panel: Rx Builder */}
                <div className="lg:col-span-2">
                    <Card className={`border-slate-200 transition-opacity ${!selectedPatient ? 'opacity-50 pointer-events-none' : ''}`}>
                        <CardContent className="p-0">
                            {/* Rx Header */}
                            <div className="bg-slate-50 border-b border-slate-200 p-4 sm:p-6 rounded-t-xl flex justify-between items-center">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <FileText className="w-5 h-5 text-primary" />
                                        Rx Details
                                    </h2>
                                    {selectedPatient ? (
                                        <p className="text-sm text-slate-600 mt-1">
                                            Prescribing for <strong className="text-slate-900">{selectedPatient.patient_name}</strong>
                                        </p>
                                    ) : (
                                        <p className="text-sm text-slate-500 mt-1">Select a patient first to start</p>
                                    )}
                                </div>
                                {selectedPatient && (
                                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-200">
                                        <UserCircle className="w-6 h-6 text-slate-400" />
                                    </div>
                                )}
                            </div>

                            <div className="p-4 sm:p-6 space-y-6">
                                {/* Diagnosis */}
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-slate-800">Diagnosis / Chief Complaint</Label>
                                    <Input 
                                        placeholder="E.g. Viral Fever, Upper Respiratory Tract Infection" 
                                        className="h-11"
                                        value={diagnosis}
                                        onChange={(e) => setDiagnosis(e.target.value)}
                                    />
                                </div>

                                {/* Medicines */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-sm font-semibold text-slate-800">Medicines</Label>
                                        <Button 
                                            variant="ghost" 
                                            size="sm" 
                                            className="h-8 text-primary hover:bg-primary/10"
                                            onClick={() => setMedicines([...medicines, { name: "", dose: "", duration: "", frequency: "" }])}
                                        >
                                            <Plus className="w-4 h-4 mr-1" /> Add Row
                                        </Button>
                                    </div>

                                    <div className="space-y-3">
                                        {medicines.map((med, idx) => (
                                            <div key={idx} className="flex flex-col sm:flex-row gap-2 items-start bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 flex-1 w-full">
                                                    <Input 
                                                        placeholder="Medicine Name (e.g. Paracetamol 500mg)" 
                                                        className="sm:col-span-2"
                                                        value={med.name}
                                                        onChange={(e) => {
                                                            const newMeds = [...medicines];
                                                            newMeds[idx].name = e.target.value;
                                                            setMedicines(newMeds);
                                                        }}
                                                    />
                                                    <Input 
                                                        placeholder="Dose (e.g. 1 Tab)" 
                                                        value={med.dose}
                                                        onChange={(e) => {
                                                            const newMeds = [...medicines];
                                                            newMeds[idx].dose = e.target.value;
                                                            setMedicines(newMeds);
                                                        }}
                                                    />
                                                    <Input 
                                                        placeholder="Freq (e.g. 1-0-1)" 
                                                        value={med.frequency}
                                                        onChange={(e) => {
                                                            const newMeds = [...medicines];
                                                            newMeds[idx].frequency = e.target.value;
                                                            setMedicines(newMeds);
                                                        }}
                                                    />
                                                    <Input 
                                                        placeholder="Duration (e.g. 5 Days)" 
                                                        className="sm:col-span-4"
                                                        value={med.duration}
                                                        onChange={(e) => {
                                                            const newMeds = [...medicines];
                                                            newMeds[idx].duration = e.target.value;
                                                            setMedicines(newMeds);
                                                        }}
                                                    />
                                                </div>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="shrink-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                                    onClick={() => setMedicines(medicines.filter((_, i) => i !== idx))}
                                                    disabled={medicines.length === 1}
                                                >
                                                    <Minus className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* General Instructions */}
                                <div className="space-y-2">
                                    <Label className="text-sm font-semibold text-slate-800">Advice / General Instructions</Label>
                                    <Textarea 
                                        placeholder="Special instructions, diet recommendations, follow-up advice..." 
                                        rows={4}
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        className="resize-none"
                                    />
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="bg-slate-50 border-t border-slate-200 p-4 sm:p-6 rounded-b-xl flex flex-col sm:flex-row gap-3 justify-end">
                                <Button 
                                    variant="outline" 
                                    className="h-12 border-slate-200 gap-2 w-full sm:w-auto"
                                    onClick={() => window.print()}
                                    disabled={!selectedPatient}
                                >
                                    <Printer className="w-4 h-4" /> Print
                                </Button>
                                <Button 
                                    className="h-12 bg-primary hover:bg-primary text-white font-medium gap-2 w-full sm:w-auto px-8"
                                    onClick={handleSave}
                                    disabled={!selectedPatient || saving}
                                >
                                    {saving ? 'Saving...' : <><Save className="w-4 h-4" /> Save Rx</>}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
