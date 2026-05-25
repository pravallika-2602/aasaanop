import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { useToast } from "@/shared/hooks/use-toast";
import { Calendar as CalendarIcon, Clock, Users, Plus, Trash2, RefreshCw } from "lucide-react";

import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";

interface SlotTemplate {
    id: string;
    doctor_id: string;
    day_of_week: number; // 0=Sunday, 1=Monday...
    start_time: string;
    end_time: string;
    duration_minutes: number;
    max_patients: number;
}

interface MappedDoctor {
    id: string;
    name: string;
    specialty?: string;
}

interface GenerateSlotsResult {
    generated?: number;
    errors?: number;
}

export default function SlotManagement() {
    const [templates, setTemplates] = useState<SlotTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [doctors, setDoctors] = useState<MappedDoctor[]>([]);

    const [selectedDoctor, setSelectedDoctor] = useState("");
    const [day, setDay] = useState("1");
    const [startTime, setStartTime] = useState("09:00");
    const [endTime, setEndTime] = useState("13:00");
    const [duration, setDuration] = useState("15");
    const [maxPatients, setMaxPatients] = useState("20");
    const [saving, setSaving] = useState(false);

    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context missing");

            // 1. Fetch mapped doctors for dropdown
            const { data: docData } = await doctorService.getMappedDoctors(hospitalId);
            if (docData) {
                const mapped = (docData as Array<{ doctors?: MappedDoctor | null }>)
                    .map((entry) => entry.doctors)
                    .filter((doctor): doctor is MappedDoctor => Boolean(doctor?.id));
                setDoctors(mapped);
            }

            // 2. Fetch slot definitions specifically for this hospital
            const { data: slotData, error } = await doctorService.getDoctorSlotTemplates(hospitalId);

            if (error) throw error;
            setTemplates((slotData as SlotTemplate[] | null) || []);
        } catch (err: unknown) {
            toast({ title: "Failed to load slots", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const handleAddSlot = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedDoctor) return toast({ title: "Validation Error", description: "Please select a doctor" });

        setSaving(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            // Ensure no overlapping times exist in memory (basic validation before DB)
            const existing = templates.filter(t => t.doctor_id === selectedDoctor && t.day_of_week === parseInt(day));
            const toMinutes = (time: string) => {
                const [hours, mins] = time.split(":").map(Number);
                return (hours * 60) + mins;
            };
            const start = toMinutes(startTime);
            const end = toMinutes(endTime);
            if (end <= start) throw new Error("End time must be after start time.");

            const hasOverlap = existing.some(t => {
                const existingStart = toMinutes(t.start_time);
                const existingEnd = toMinutes(t.end_time);
                return start < existingEnd && end > existingStart;
            });

            if (hasOverlap) throw new Error("Time block overlaps with an existing configuration for this day.");

            const { data, error } = await doctorService.createSlotTemplate({
                hospital_id: hospitalId,
                doctor_id: selectedDoctor,
                day_of_week: parseInt(day),
                start_time: startTime,
                end_time: endTime,
                duration_minutes: parseInt(duration),
                max_patients: parseInt(maxPatients)
            });

            if (error) throw error;

            toast({ title: "Success", description: "Timetable generated securely." });
            setTemplates([...templates, data as SlotTemplate]);

        } catch (err: unknown) {
            toast({ title: "Configuration Error", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const deleteTemplate = async (id: string) => {
        try {
            const { error } = await doctorService.deleteSlotTemplate(id);

            if (error) throw error;
            setTemplates(templates.filter(t => t.id !== id));
            toast({ title: "Erased", description: "Timetable definition removed from future generation loops." });
        } catch (err: unknown) {
            toast({ title: "Failed to delete", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const applyTimetable = async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context missing");

            const { data, error } = await doctorService.generateSlotsFromTemplates(hospitalId);

            if (error) throw error;

            const result = (data || {}) as GenerateSlotsResult;
            toast({
                title: "Schedule Deployed",
                description: `Successfully generated ${result.generated || 0} slots for the upcoming 30 days. ${result.errors || 0} conflicts skipped.`,
                className: "bg-green-50 border-green-200"
            });

            await fetchData();
        } catch (err: unknown) {
            toast({ title: "Deployment Failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Unified Slot Engine</h1>
                    <p className="text-sm text-slate-500">Configure recurring capacity mapped tightly to physical availability.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} className="gap-2">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Update Current View
                    </Button>
                    <Button variant="default" size="sm" onClick={applyTimetable} disabled={loading || templates.length === 0} className="gap-2">
                        <CalendarIcon className="w-4 h-4" /> Apply Schedule (30 Days)
                    </Button>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 border-r pr-6 border-slate-200">
                    <Card className="border-0 shadow-none">
                        <CardHeader className="px-0 pt-0">
                            <CardTitle className="text-base text-slate-800">Generate New Timetable</CardTitle>
                            <CardDescription>Engine automatically prevents clashes</CardDescription>
                        </CardHeader>
                        <CardContent className="px-0 pt-2 pb-0">
                            <form onSubmit={handleAddSlot} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Practitioner</label>
                                    <Select onValueChange={setSelectedDoctor} value={selectedDoctor}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select mapped doctor" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {doctors.map(d => (
                                                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                                            ))}
                                            {doctors.length === 0 && <SelectItem value="none" disabled>No active doctors found mapping</SelectItem>}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Day Recurrence</label>
                                    <Select onValueChange={setDay} value={day}>
                                        <SelectTrigger className="w-full text-slate-900">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {days.map((d, i) => (
                                                <SelectItem key={i} value={i.toString()}>{d}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-slate-700">Start Time</label>
                                        <div className="relative">
                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <Input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} className="pl-9" />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-slate-700">End Time</label>
                                        <div className="relative">
                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <Input type="time" required value={endTime} onChange={e => setEndTime(e.target.value)} className="pl-9" />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-slate-700">Slot Length</label>
                                        <div className="flex relative items-center">
                                            <Input type="number" required min={5} max={120} value={duration} onChange={e => setDuration(e.target.value)} />
                                            <span className="absolute right-3 text-xs text-slate-400">mins</span>
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium text-slate-700">Total Capacity</label>
                                        <div className="flex relative items-center">
                                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                            <Input type="number" required min={1} max={500} value={maxPatients} onChange={e => setMaxPatients(e.target.value)} className="pl-9" />
                                        </div>
                                    </div>
                                </div>

                                <Button type="submit" className="w-full mt-2" disabled={saving || !selectedDoctor}>
                                    {saving ? 'Validating bounds...' : <><Plus className="w-4 h-4 mr-2" /> Add Structure</>}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-2 space-y-4">
                    <Card className="border-slate-200">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <CalendarIcon className="w-5 h-5 text-primary" /> Established Schemas
                                </CardTitle>
                                <CardDescription>Blocks generated for unified booking loop</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Practitioner</TableHead>
                                        <TableHead>Day</TableHead>
                                        <TableHead>Timeframe</TableHead>
                                        <TableHead>Meta</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {templates.length === 0 && !loading && (
                                        <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-10">No timetable definitions exist yet.</TableCell></TableRow>
                                    )}
                                    {templates.map(t => {
                                        const doc = doctors.find(d => d.id === t.doctor_id);
                                        return (
                                            <TableRow key={t.id}>
                                                <TableCell className="font-medium text-slate-900">{doc?.name || 'Unknown'}</TableCell>
                                                <TableCell>{days[t.day_of_week]}</TableCell>
                                                <TableCell className="font-mono text-sm text-slate-600">
                                                    {t.start_time.slice(0, 5)} - {t.end_time.slice(0, 5)}
                                                </TableCell>
                                                <TableCell className="text-xs text-slate-500">
                                                    {t.duration_minutes}m slots • {t.max_patients} max
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="ghost" size="sm" onClick={() => deleteTemplate(t.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8 p-0">
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
