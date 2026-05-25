import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import { Label } from "@/shared/components/ui/label";
import { Alert, AlertTitle, AlertDescription } from "@/shared/components/ui/alert";
import { useToast } from "@/shared/hooks/use-toast";
import { supabase } from "@/lib/supabase/client";
import { 
    Users, 
    Plus, 
    MessageSquare, 
    CheckCircle2, 
    UserPlus, 
    RefreshCw, 
    Hash, 
    AlertTriangle, 
    CalendarCheck, 
    Loader2,
    Upload,
    Download,
    CalendarDays,
    Filter,
    ChevronDown
} from "lucide-react";
import { StatusBadge } from "@/shared/components/ui";

import { authService } from "@/modules/auth/auth.service";
import { clinicService } from "@/modules/clinic/clinic.service";
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger,
    DialogDescription 
} from "@/shared/components/ui/dialog";
import { cn } from "@/lib/utils";

interface QueueEntry {
    id: string;
     clinic_id?: string;
    patient_name: string;
    patient_phone: string;
    token_number: number | null;
    token_prefix: string | null;
    slot?: string;
    status: string;
    whatsapp_sent: boolean;
    created_at: string;
}

interface EnrollmentResponse {
    id: string;
    token: string;
    token_number: number;
    queue_position: number;
}
const generateSlots = () => {

    const slots: string[] = [];

    let hour = 10;
    let minute = 0;

    while (
        hour < 18 ||
        (hour === 18 && minute === 0)
    ) {

        const date = new Date();

        date.setHours(hour);
        date.setMinutes(minute);

        slots.push(
            date.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
            })
        );

        minute += 15;

        if (minute === 60) {
            hour++;
            minute = 0;
        }
    }

    return slots;
};

const clinicSlots = generateSlots();
export default function Queue() {
    const [entries, setEntries] = useState<QueueEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    
    // Enrollment Form State
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [fee, setFee] = useState("");
    const [age, setAge] = useState("");
    const [weight, setWeight] = useState("");
    const [height, setHeight] = useState("");
    const [concern, setConcern] = useState("");
    const [slot, setSlot] = useState("");
    const [paymentMode, setPaymentMode] = useState<"cash" | "upi" | "">("");
    const [gender, setGender] = useState("");
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedDate, setSelectedDate] = useState("");
    const [filterType, setFilterType] = useState("today");
    const [showFilters, setShowFilters] = useState(false);
    const location = useLocation();

    // Auto-open dialog if on /walkin route
    useEffect(() => {
        if (location.pathname.includes('/walkin')) {
            setIsDialogOpen(true);
        }
    }, [location.pathname]);
    
    // Duplicate Check State
    const [checkResult, setCheckResult] = useState<{
        queueMatch: any | null;
        bookingMatch: any | null;
        profile: any | null;
    } | null>(null);
    const [checking, setChecking] = useState(false);

    const { toast } = useToast();
const fetchQueue = useCallback(async () => {

    try {

        setLoading(true);

        const { data, error } = await supabase
            .from("clinic_queues")
            .select("*")
            .order("token_number", { ascending: true })

        if (error) {
            console.error(error);
            return;
        }

        setEntries(data || []);

    } catch (err) {

        console.error("Fetch queue failed:", err);

    } finally {

        setLoading(false);
    }

}, []);

    useEffect(() => {
        void fetchQueue();
    }, [fetchQueue]);

    const resetForm = () => {
        setName("");
        setPhone("");
        setFee("");
        setPaymentMode("");
        setSubmitAttempted(false);
        setCheckResult(null);
    };

    const handleAddPatient = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitAttempted(true);

        if (!name || !phone || !paymentMode) {
            if (!paymentMode) {
                toast({ 
                    title: "Selection Required", 
                    description: "Please select a payment mode (Cash or UPI)", 
                    variant: "destructive" 
                });
            }
            return;
        }

        setAdding(true);

        try {
            const { data: { session } } =
    await supabase.auth.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;

const today = new Date().toDateString();

const todayEntries = entries.filter(
    entry =>
        new Date(entry.created_at)
            .toDateString() === today
);

const maxToken = todayEntries.reduce(
    (max, entry) => {

        const current =
            entry.token_number || 0;

        return current > max
            ? current
            : max;
    },
    0
);

const tokenNumber = maxToken + 1;


const bookedSlots = todayEntries.map(
    entry => entry.slot
);

const selectedIndex =
    clinicSlots.indexOf(slot);

let assignedSlot = slot;

if (bookedSlots.includes(slot)) {

    const nextAvailable =
        clinicSlots
            .slice(selectedIndex + 1)
            .find(
                s => !bookedSlots.includes(s)
            );

    assignedSlot =
        nextAvailable || "Next Available";
}

const generatedToken = `W-${tokenNumber
    .toString()
    .padStart(3, "0")}`;

const { data, error } = await supabase
    .from("clinic_queues")
    .insert([
        {
            clinic_id: clinicId,

            patient_name: name,

            patient_phone: phone,

            token_number: tokenNumber,

            token_prefix: "W",

            status: "waiting",

            whatsapp_sent: false,

            age: age ? Number(age) : null,

            gender: gender || null,

            payment_mode: paymentMode || "cash",

            consultation_fee: fee
                ? Number(fee)
                : 500,

            height_cm: height
                ? Number(height)
                : null,

            weight_kg: weight
                ? Number(weight)
                : null,

            chief_complaint: concern || null,
            slot: assignedSlot
        }
    ])
    .select()
    .single();

if (error) {
    console.error(error);
    throw error;
}
const { data: existingPatient } = await supabase
    .from("patients")
    .select("*")
    .eq("phone", phone)
    .single();

if (existingPatient) {

    await supabase
        .from("patients")
        .update({
            total_visits:
            (Number(existingPatient?.total_visits) || 0) + 1,
            last_visit_date:
                new Date().toISOString()
        })
        .eq("id", existingPatient.id);

} else {
    console.log("Clinic ID:", clinicId);
    const insertPatient = await supabase
    .from("patients")
    .insert([
        {
            clinic_id: clinicId,

            full_name: name,

            phone: phone,

            gender: gender || null,

            total_visits: 1,

            last_visit_date: new Date().toISOString(),

            source: "walk-in"
        }
    ]);

console.log(insertPatient);
console.log(insertPatient);

console.log(insertPatient);
}
setEntries((prev) => [data, ...prev]);

toast({
    title: "Patient Registered",
    description: `Token ${generatedToken} assigned successfully`
});

resetForm();

setAge("");
setWeight("");
setHeight("");
setConcern("");

setIsDialogOpen(false);

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Enrollment failed";
            toast({ title: "Enrollment failed", description: message, variant: "destructive" });
        } finally {
            setAdding(false);
        }
    };

 

const updateStatus = async (
    id: string,
    status: string
) => {

    try {

        const { error } = await supabase
            .from("clinic_queues")
            .update({ status })
            .eq("id", id);

        if (error) {
            console.error(error);
            return;
        }

        setEntries(prev =>
            prev.map(entry =>
                entry.id === id
                    ? { ...entry, status }
                    : entry
            )
        );

        toast({
            title: "Status Updated",
            description: `Patient marked as ${status}`
        });

    } catch (err) {

        console.error(err);
    }
};

const formatToken = (entry: QueueEntry) => {

    if (entry.token_number && entry.token_prefix) {
        return `${entry.token_prefix}-${entry.token_number
            .toString()
            .padStart(3, "0")}`;
    }

    if (entry.token_number) {
        return `W-${entry.token_number
            .toString()
            .padStart(3, "0")}`;
    }

    return `W-??? (${entry.id.substring(0, 4)})`;
};

    const filteredEntries = entries.filter((entry) => {
    const entryDate = new Date(entry.created_at);
    const now = new Date();

    if (selectedDate) {
        return entryDate.toDateString() === new Date(selectedDate).toDateString();
    }

    switch (filterType) {
        case "today":
            return entryDate.toDateString() === now.toDateString();

        case "week": {
            const weekAgo = new Date();
            weekAgo.setDate(now.getDate() - 7);
            return entryDate >= weekAgo;
        }

        case "month":
            return (
                entryDate.getMonth() === now.getMonth() &&
                entryDate.getFullYear() === now.getFullYear()
            );

        case "year":
            return entryDate.getFullYear() === now.getFullYear();

        case "total":
        default:
            return true;
    }
});

const importQueueData = async (
    event: React.ChangeEvent<HTMLInputElement>
) => {

    const file = event.target.files?.[0];

    if (!file) return;

    try {

        const text = await file.text();

        const rows = text
            .split("\n")
            .slice(1)
            .filter(row => row.trim() !== "");
            const { data: { session } } =
    await supabase.auth.getSession();

const clinicId =
    session?.user.app_metadata?.clinic_id ||
    session?.user.user_metadata?.clinic_id;
            const existingMaxToken = entries.reduce(
    (max, entry) => {

        const current =
            entry.token_number || 0;

        return current > max
            ? current
            : max;
    },
    0
);

        const importedPatients = rows.map((row, index) => {

    const cols = row.split(",");

  return {

    clinic_id: clinicId,

    patient_name: cols[1]?.trim(),

    patient_phone: cols[2]?.trim(),

    token_number: existingMaxToken + index + 1,

    token_prefix: "W",

    status: "waiting",

    whatsapp_sent: false,

    slot: clinicSlots[index] || "Next Available"
};
});

        const { data, error } = await supabase
            .from("clinic_queues")
            .insert(importedPatients)
            .select();

        if (error) {
            console.error(error);
            throw error;
        }

        setEntries(prev => [
            ...(data || []),
            ...prev
        ]);

        toast({
            title: "Import Successful",
            description: `${importedPatients.length} patients imported`
        });

    } catch (err) {

        console.error(err);

        toast({
            title: "Import Failed",
            description: "CSV import failed",
            variant: "destructive"
        });
    }
};

const exportQueueData = () => {
    const csvContent = [
        ["Token", "Patient Name", "Phone", "Status", "Date"],
        ...filteredEntries.map((e) => [
            formatToken(e),
            e.patient_name,
            e.patient_phone,
            e.status,
            new Date(e.created_at).toLocaleString()
        ])
    ]
    .map((row) => row.join(","))
    .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "patient-queue.csv";
    link.click();
};

    return (
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Patient Queue</h1>
                    <p className="text-sm text-slate-500 font-medium">Manage real-time walk-ins and physical clinic arrivals.</p>
                </div>
                <div className="flex items-center gap-3">

                            {/* Export */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={exportQueueData}
                                className="rounded-xl border-slate-200 h-10"
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Export
                            </Button>

                            {/* Import */}
                            <label>
                                <input
                                    type="file"
                                    accept=".csv"
                                    hidden
                                    onChange={importQueueData}
                                />

                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="rounded-xl border-slate-200 h-10"
                                    asChild
                                >
                                    <span>
                                        <Upload className="w-4 h-4 mr-2" />
                                        Import
                                    </span>
                                </Button>
                            </label>
                    
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={fetchQueue} 
                        disabled={loading}
                        className="rounded-xl border-slate-200 hover:bg-slate-50 transition-all font-black text-[10px] uppercase tracking-widest px-6 h-10"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </Button>

                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button 
                                className="bg-slate-900 hover:bg-black text-white rounded-xl font-black text-[10px] uppercase tracking-widest px-8 h-10 shadow-lg shadow-slate-200 transition-all active:scale-95"
                            >
                                <UserPlus className="w-4 h-4 mr-2" /> Add Walk-in
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-y-auto rounded-3xl border-none shadow-2xl p-0">
                            <DialogHeader className="bg-slate-50/50 px-8 py-8 border-b border-slate-100">
                                <DialogTitle className="text-2xl font-black text-slate-900 flex items-center gap-3">
                                    <div className="p-2 bg-amber-100 rounded-2xl">
                                        <UserPlus className="w-6 h-6 text-amber-600" />
                                    </div>
                                    Patient Enrollment
                                </DialogTitle>
                                <DialogDescription className="font-bold text-slate-500 text-base mt-1">
                                    Quickly register a walk-in patient for today's queue.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="p-8">
                                <form onSubmit={handleAddPatient} className="space-y-6">
                                    <div className="space-y-2 group">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Mobile Contact</Label>
                                        <Input 
                                            placeholder="+91 XXXXX XXXXX" 
                                            className="h-12 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all rounded-2xl text-lg font-bold font-mono placeholder:text-slate-300"
                                            value={phone} 
                                            onChange={e => setPhone(e.target.value)} 
                                            // onBlur={async (e) => {
                                            //     const phoneVal = e.target.value.trim();
                                            //     if (phoneVal.length < 10) return;
                                                
                                            //     setChecking(true);
                                            //     try {
                                            //         const { data: { session } } = await authService.getSession();
                                            //         const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
                                            //         const result = await clinicService.checkPatientToday(clinicId, phoneVal);
                                            //         setCheckResult(result);
                                                    
                                            //         if (result.profile && !name) {
                                            //             setName((result.profile as any)?.full_name || "");
                                            //         }
                                            //     } catch (err) {
                                            //         console.error("Duplicate check failed:", err);
                                            //     } finally {
                                            //         setChecking(false);
                                            //     }
                                            // }}
                                            required 
                                        />
                                        {checking && (
                                            <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 mt-1 font-bold italic ml-1">
                                                <Loader2 className="h-3 w-3 animate-spin" /> Checking records...
                                            </p>
                                        )}

                                        {/* Duplicate Alerts */}
                                        {checkResult?.queueMatch && (
                                            <Alert className="mt-4 border-amber-200 bg-amber-50 rounded-2xl animate-in slide-in-from-top-2">
                                                <AlertTriangle className="h-4 w-4 text-amber-600" />
                                                <AlertTitle className="text-xs font-black text-amber-900 uppercase tracking-widest">Already in queue</AlertTitle>
                                                <AlertDescription className="text-xs font-medium text-amber-800 mt-1">
                                                    Already assigned token <span className="font-mono font-black">{checkResult.queueMatch.token_prefix}-{String(checkResult.queueMatch.token_number).padStart(3, '0')}</span>
                                                </AlertDescription>
                                            </Alert>
                                        )}
                                    </div>

                                    <div className="space-y-2 group">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Patient Name</Label>
                                        <Input 
                                            placeholder="Enter full name" 
                                            className="h-12 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all rounded-2xl text-lg font-bold placeholder:text-slate-300"
                                            value={name} 
                                            onChange={e => setName(e.target.value)} 
                                            required 
                                        />
                                    </div>

                                    <div className="space-y-2 group">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Concern / Symptoms
                                        </Label>

                                        <textarea
                                            placeholder="Enter patient concern, symptoms, or reason for visit..."
                                            className="w-full min-h-[110px] bg-slate-50/50 border border-slate-200 focus:bg-white focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all rounded-2xl text-sm font-medium placeholder:text-slate-300 p-4 resize-none outline-none"
                                            value={concern}
                                            onChange={(e) => setConcern(e.target.value)}
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        

    {/* Age */}
    <div className="space-y-2 group">
        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
            Age
        </Label>

        <Input
            type="number"
            placeholder="25"
            className="h-12 bg-slate-50/50 border-slate-200 rounded-xl text-base font-bold placeholder:text-slate-300"
            value={age}
            onChange={(e) => setAge(e.target.value)}
        />
    </div>

    {/* Weight */}
    <div className="space-y-2 group">
        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
            Weight
        </Label>

        <Input
            type="number"
            placeholder="70"
            className="h-12 bg-slate-50/50 border-slate-200 rounded-xl text-base font-bold placeholder:text-slate-300"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
        />
    </div>

    {/* Height */}
    <div className="space-y-2 group">
        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
            Height
        </Label>

        <Input
            type="number"
            placeholder="175"
            className="h-12 bg-slate-50/50 border-slate-200 rounded-xl text-base font-bold placeholder:text-slate-300"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
        />
    </div>
    {/* Slot */}
<div className="space-y-2 group">
    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
        Slot
    </Label>

    <select
        value={slot}
        onChange={(e) => setSlot(e.target.value)}
        required
        className="w-full h-12 bg-slate-50/50 border border-slate-200 rounded-xl px-4 text-sm font-bold outline-none"
    >
        <option value="">
            Select Slot
        </option>

        {clinicSlots.map((slotTime) => (

            <option
                key={slotTime}
                value={slotTime}
            >
                {slotTime}
            </option>
        ))}
    </select>
</div>

</div>


                                    <div className="grid grid-cols-2 gap-4">
                                    
                                    {/* Consultation Fee */}
                                    <div className="space-y-2 group">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Fee (₹)
                                        </Label>

                                        <Input 
                                            type="number"
                                            inputMode="numeric"
                                            placeholder="500" 
                                            className="h-12 bg-slate-50/50 border-slate-200 rounded-2xl text-lg font-black font-mono placeholder:text-slate-300"
                                            value={fee} 
                                            onChange={e => setFee(e.target.value)} 
                                        />
                                    </div>

                                    {/* Payment */}
                                    <div className="space-y-2 group">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                                            Payment
                                        </Label>

                                        <RadioGroup 
                                            value={paymentMode} 
                                            onValueChange={(v: any) => setPaymentMode(v)} 
                                            className="flex h-12 items-center gap-4 bg-slate-50/50 border border-slate-200 px-4 rounded-2xl"
                                        >
                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="cash" id="cash" />
                                                <Label htmlFor="cash" className="text-xs font-black">
                                                    CASH
                                                </Label>
                                            </div>

                                            <div className="flex items-center space-x-2">
                                                <RadioGroupItem value="upi" id="upi" />
                                                <Label htmlFor="upi" className="text-xs font-black">
                                                    UPI
                                                </Label>
                                            </div>
                                        </RadioGroup>
                                    </div>
                                </div>

                                    <Button 
                                        type="submit" 
                                        className="w-full bg-slate-900 hover:bg-black h-16 text-xl font-black rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-2xl shadow-slate-200 mt-4" 
                                        disabled={adding || !name || !phone}
                                    >
                                        {adding ? <Loader2 className="w-6 h-6 animate-spin" /> : "Generate Token"}
                                    </Button>
                                </form>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="space-y-4">
                {/* Active Queue List - Full Width */}
                <Card className="border-slate-100 shadow-sm rounded-[2rem] overflow-hidden">
<CardHeader className="bg-white/50 border-b border-slate-100 px-8 py-6">

    <div className="flex items-start justify-between gap-4 flex-wrap">

        {/* Left Side */}
        <div className="space-y-4">

            <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <Hash className="w-5 h-5 text-green-600" />
                    Active Waiting List
                </CardTitle>

                <CardDescription className="font-medium mt-1">
                    Patients waiting for consultation
                </CardDescription>
            </div>

            {/* Filter Controls */}
            <div className="flex items-center gap-3">

                {/* Calendar */}
                <div className="relative z-50">
                    <CalendarDays className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                    <Input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="pl-10 h-10 rounded-xl border-slate-200 w-[180px] bg-white"
                    />
                </div>

                {/* Filter Dropdown */}
                <div className="relative z-50">

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowFilters(!showFilters)}
                        className="rounded-xl border-slate-200 h-10 px-4 flex items-center gap-2"
                    >
                        <Filter className="w-4 h-4" />
                        Filter
                        <ChevronDown className="w-4 h-4" />
                    </Button>

                    {showFilters && (
                       <div className="absolute top-12 left-0 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-[9999] overflow-hidden animate-in fade-in zoom-in-95">
                            {[
                                { label: "Today", value: "today" },
                                { label: "One Week", value: "week" },
                                { label: "Month", value: "month" },
                                { label: "This Year", value: "year" },
                                { label: "Total", value: "total" }
                            ].map((item) => (
                                <button
                                    key={item.value}
                                    onClick={() => {
                                        setFilterType(item.value);
                                        setSelectedDate("");
                                        setShowFilters(false);
                                    }}
                                    className={cn(
                                        "w-full text-left px-4 py-3 text-sm font-medium transition-all hover:bg-slate-50",
                                        filterType === item.value
                                            ? "bg-slate-100 text-slate-900"
                                            : "text-slate-600"
                                    )}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Right Side */}
        <div className="px-4 py-2 bg-green-50 rounded-2xl h-fit">
            <span className="text-[10px] font-black text-green-700 uppercase tracking-widest">
                {filteredEntries.filter(e => e.status === 'waiting').length} Waiting
            </span>
        </div>
    </div>
</CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow className="hover:bg-transparent">
                                        <TableHead className="w-[140px] px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Token ID</TableHead>
                                       <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">
                                            Patient Information
                                        </TableHead>

                                        <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">
                                            Contact
                                        </TableHead>

                                        <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">
                                            Visit Date
                                        </TableHead>
                                        <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">
    Slot
</TableHead>
                                        <TableHead className="px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Workflow Status</TableHead>
                                        <TableHead className="text-right px-8 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {entries.length === 0 && !loading && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-24">
                                                <div className="flex flex-col items-center gap-4 text-slate-300">
                                                    <Users className="w-16 h-16 opacity-20" />
                                                    <div className="space-y-1">
                                                        <p className="text-lg font-bold text-slate-400">Queue is empty</p>
                                                        <p className="text-sm text-slate-300 font-medium tracking-tight">New walk-ins will appear here.</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {filteredEntries.map((entry) => (
                                        <TableRow key={entry.id} id={`card-${entry.id}`} className="group hover:bg-slate-50/50 transition-colors">
                                            <TableCell className="px-8">
                                                <span className="font-mono font-black text-xl text-green-600 tracking-tighter">
                                                    {formatToken(entry)}
                                                </span>
                                            </TableCell>
                                           
                                           <TableCell className="px-8">
    <div className="font-bold text-slate-900 text-lg tracking-tight">
        {entry.patient_name}
    </div>
</TableCell>

<TableCell className="px-8">
    <div className="font-medium text-slate-700">
        {entry.patient_phone}
    </div>
</TableCell>


<TableCell className="px-8">
    <div className="text-sm font-semibold text-slate-700">
        {new Date(entry.created_at).toLocaleDateString()}
    </div>

    <div className="text-xs text-slate-400 mt-1">
        {new Date(entry.created_at).toLocaleTimeString()}
    </div>
</TableCell>
<TableCell className="px-8">
    <div className="font-medium text-slate-700">
        {entry.slot || "-"}
    </div>
</TableCell>

<TableCell className="px-8">
    <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-bold">
    {entry.status}
</span>
</TableCell>
                                            <TableCell className="text-right px-8 py-4 space-x-2">
                                                {entry.status === 'waiting' && (
                                                    <Button 
                                                        size="sm" 
                                                        variant="default" 
                                                        className="h-10 bg-primary hover:bg-primary rounded-xl font-bold shadow-sm px-5" 
                                                        onClick={() => updateStatus(entry.id, 'called')}
                                                    >
                                                        Call Next
                                                    </Button>
                                                )}
                                                {entry.status === 'called' && (
                                                    <Button 
                                                        size="sm" 
                                                        variant="default" 
                                                        className="h-10 bg-green-600 hover:bg-green-700 rounded-xl font-bold shadow-sm px-5" 
                                                        onClick={() => updateStatus(entry.id, 'completed')}
                                                    >
                                                        Mark Done
                                                    </Button>
                                                )}
                                                {entry.status === 'completed' && (
                                                    <div className="flex justify-end pr-4">
                                                        <CheckCircle2 className="w-6 h-6 text-green-500 opacity-50" />
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
