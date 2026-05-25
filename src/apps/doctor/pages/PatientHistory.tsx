import { useCallback, useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardFooter,
} from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
    Users,
    Search,
    ChevronRight,
    Phone,
    Calendar,
    RefreshCw,
    UserCheck,
    Globe,
    Stethoscope
} from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/shared/hooks/use-toast";

import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";

interface PatientHistoryItem {
    patient_name: string;
    patient_phone: string;
    total_visits: number;
    last_visit: string;
    first_visit: string;
    sources: string[];
}

export default function PatientHistory() {
    const [patients, setPatients] = useState<PatientHistoryItem[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const LIMIT = 20;
    
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchPatients = useCallback(async (isLoadMore: boolean = false) => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const doctorId = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
            if (!doctorId) throw new Error("Doctor context missing");

            const currentOffset = isLoadMore ? offset : 0;
            const data = await doctorService.getPatientHistoryPaginated(
                doctorId, 
                search, 
                LIMIT, 
                currentOffset
            );

            if (isLoadMore) {
                setPatients(prev => [...prev, ...data]);
            } else {
                setPatients(data);
            }
            
            setHasMore(data.length === LIMIT);
            if (isLoadMore) setOffset(currentOffset + LIMIT);
        } catch (err: unknown) {
            toast({ 
                title: "History sync failed", 
                description: getErrorMessage(err), 
                variant: "destructive" 
            });
        } finally {
            setLoading(false);
        }
    }, [toast, search]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setOffset(0);
            void fetchPatients();
        }, 500); // Debounce search
        return () => clearTimeout(timer);
    }, [search]);

    return (
        <div className="space-y-8 max-w-5xl mx-auto p-4 sm:p-0 pb-20 sm:pb-8">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Clinical Archive</h1>
                    <p className="text-sm text-slate-500 font-medium">Authorized access to historical consultation records.</p>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => { setOffset(0); void fetchPatients(); }} 
                    disabled={loading} 
                    className="rounded-xl border-slate-200 h-10 gap-2 font-bold text-xs uppercase"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Sync Database
                </Button>
            </header>

            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                    placeholder="Search by patient name or mobile number..."
                    className="pl-12 h-14 border-none shadow-xl shadow-slate-100/50 rounded-2xl bg-white text-base font-medium focus-visible:ring-primary"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>

            <Card className="border-none shadow-2xl shadow-slate-200/40 rounded-[2.5rem] overflow-hidden">
                <CardHeader className="p-8 pb-4 bg-slate-50/50 border-b border-slate-100/50 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-primary" /> Patient Registry
                    </CardTitle>
                    <div className="px-3 py-1 bg-white border border-slate-100 rounded-full text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                        {patients.length} Records Loaded
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-slate-100 bg-slate-50/30">
                                    <TableHead className="px-8 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Patient Details</TableHead>
                                    <TableHead className="py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Visit Metrics</TableHead>
                                    <TableHead className="py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Source</TableHead>
                                    <TableHead className="px-8 py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {patients.length === 0 && !loading && (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-32">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="p-4 bg-slate-50 rounded-3xl">
                                                    <Users className="w-8 h-8 text-slate-300" />
                                                </div>
                                                <p className="text-slate-400 font-bold text-sm tracking-tight italic">No matching consultation records found.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {patients.map(p => (
                                    <TableRow key={p.patient_phone} className="group hover:bg-primary/10/30 transition-colors border-slate-50">
                                        <TableCell className="px-8 py-6">
                                            <div className="flex items-center gap-5">
                                                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center border border-slate-200 font-black text-slate-500 group-hover:bg-white group-hover:text-primary group-hover:border-primary/10 group-hover:shadow-lg transition-all">
                                                    {p.patient_name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="font-black text-slate-900 group-hover:text-primary transition-colors">{p.patient_name}</div>
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold mt-0.5">
                                                        <Phone className="w-3 h-3 text-slate-300" /> {p.patient_phone}
                                                    </div>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-6">
                                            <div className="space-y-1.5">
                                                <div className="flex items-center gap-2">
                                                    <div className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-black uppercase tracking-tighter">
                                                        {p.total_visits} Visits
                                                    </div>
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tight flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> Last: {new Date(p.last_visit).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-6 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                {p.sources.includes('walkin') && (
                                                    <div title="Walk-in Clinic" className="w-6 h-6 rounded-lg bg-green-50 text-green-600 flex items-center justify-center shadow-sm">
                                                        <Stethoscope className="w-3.5 h-3.5" />
                                                    </div>
                                                )}
                                                {p.sources.includes('marketplace') && (
                                                    <div title="Online Marketplace" className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                                                        <Globe className="w-3.5 h-3.5" />
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8 py-6 text-right">
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                className="h-10 px-5 text-primary font-black text-[10px] uppercase tracking-widest hover:bg-white hover:shadow-md rounded-xl group-hover:translate-x-1 transition-all" 
                                                asChild
                                            >
                                                <Link to={`/doctor?search=${encodeURIComponent(p.patient_phone)}`}>
                                                    View History <ChevronRight className="w-4 h-4 ml-1" />
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
                {hasMore && (
                    <CardFooter className="p-8 pt-0 flex justify-center">
                        <Button 
                            variant="ghost" 
                            size="lg" 
                            onClick={() => void fetchPatients(true)} 
                            disabled={loading}
                            className="w-full sm:w-auto px-10 rounded-2xl font-black text-xs uppercase tracking-[0.2em] text-slate-400 hover:text-primary hover:bg-slate-50"
                        >
                            {loading ? "Decrypting..." : "Load More Patients"}
                        </Button>
                    </CardFooter>
                )}
            </Card>
        </div>
    );
}
