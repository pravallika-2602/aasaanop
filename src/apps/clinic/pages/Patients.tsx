import { supabase } from "@/lib/supabase/client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { 
    Users, 
    Search, 
    Upload, 
    Download, 
    RefreshCw, 
    UserPlus, 
    MessageSquare, 
    MoreHorizontal,
    FileSpreadsheet,
    Mail,
    Phone,
    Calendar,
    Tag,
    Loader2
} from "lucide-react";
import { 
    DropdownMenu, 
    DropdownMenuContent, 
    DropdownMenuItem, 
    DropdownMenuTrigger 
} from "@/shared/components/ui/dropdown-menu";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/lib/utils";

import { authService } from "@/modules/auth/auth.service";
import { clinicService, Patient } from "@/modules/clinic/clinic.service";
import { useNavigate } from "react-router-dom";

export default function Patients() {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [importing, setImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [filter, setFilter] = useState('all');
    const { toast } = useToast();
    const navigate = useNavigate();

    const fetchPatients = useCallback(async (isLoadMore = false) => {
        if (!isLoadMore) {
            setLoading(true);
        }
        try {
            const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;

            const currentPage = isLoadMore ? page + 1 : 0;
            // Note: filter is not yet implemented in the backend, but UI is ready
            console.log("FETCH clinicId:", clinicId);
           const { data, error, count } = await supabase
.from("patients")
  .select("*", { count: "exact" });
            console.log(data);
            alert(JSON.stringify(data));
            console.log(count);
            
            if (error) throw error;
            
            setTotalCount(count || 0);
            const fetchedPatients = (data as unknown as Patient[]) || [];
            
            if (isLoadMore) {
                setPatients(prev => [...prev, ...fetchedPatients]);
                setPage(currentPage);
            } else {
                setPatients(fetchedPatients);
                setPage(0);
            }
            
            setHasMore(fetchedPatients.length === 50);
        } catch (err: any) {
            toast({ title: "Error", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [search, toast]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPatients();
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchPatients]);

    const handleSync = async () => {
        setSyncing(true);
        try {
            const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            
            const { data: count, error } = await clinicService.syncPatientsFromActivity(clinicId);
            if (error) throw error;
            
            toast({ 
                title: "Sync Complete", 
                description: `Synchronized ${count} patients from clinic logs.` 
            });
            void fetchPatients();
        } catch (err: any) {
            toast({ title: "Sync failed", description: err.message, variant: "destructive" });
        } finally {
            setSyncing(false);
        }
    };

    const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            setImporting(true);
            try {
                const text = event.target?.result as string;
                const lines = text.split('\n');
                const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
                
                const patientsToImport = lines.slice(1).filter(line => line.trim()).map(line => {
                    const values = line.split(',').map(v => v.trim());
                    const patient: any = {};
                    headers.forEach((header, index) => {
                        if (header === 'name' || header === 'full_name') patient.full_name = values[index];
                        else if (header === 'phone' || header === 'mobile') patient.phone = values[index];
                        else if (header === 'email') patient.email = values[index];
                        else if (header === 'age') patient.age = parseInt(values[index]) || null;
                        else if (header === 'gender') patient.gender = values[index];
                    });
                    return patient;
                }).filter(p => p.full_name && p.phone);
                if (patientsToImport.length === 0) {
                    throw new Error("No valid patient records found in CSV");
                }

                const { data: { session } } = await authService.getSession();
                const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;

                const { error } = await clinicService.importPatients(clinicId, patientsToImport);
                if (error) throw error;

                toast({ title: "Import Successful", description: `Imported ${patientsToImport.length} patients.` });
                void fetchPatients();
            } catch (err: any) {
                toast({ title: "Import failed", description: err.message, variant: "destructive" });
            } finally {
                setImporting(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Patient Registry</h1>
                    <p className="text-sm text-slate-500 font-medium tracking-tight">Manage your clinic's local patient database and history.</p>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleSync}
                        disabled={syncing}
                        className="flex-1 sm:flex-none rounded-xl border-slate-200 hover:bg-primary/10 hover:text-primary hover:border-primary/10 transition-all font-black text-[10px] uppercase tracking-widest px-6 h-11"
                    >
                        {syncing ? <RefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-2" />}
                        Sync Activity
                    </Button>
                    <Button 
                        variant="default" 
                        size="sm" 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={importing}
                        className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 rounded-xl font-black text-[10px] uppercase tracking-widest px-6 h-11 shadow-sm"
                    >
                        {importing ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-2" />}
                        Import CSV
                    </Button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImportCSV} 
                        accept=".csv" 
                        className="hidden" 
                    />
                </div>
            </div>

            <Card className="border-slate-100 shadow-sm rounded-[2.5rem] overflow-hidden">
                <CardHeader className="bg-white/50 border-b border-slate-100 px-8 py-8">
                    <div className="flex flex-col gap-8">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-1">
                                <CardTitle className="text-2xl font-bold flex items-center gap-3">
                                    <Users className="w-7 h-7 text-primary" /> Clinic Database
                                </CardTitle>
                                <CardDescription className="font-semibold text-slate-500">
                                    {patients.length} Registered Patients
                                </CardDescription>
                            </div>
                            <div className="relative w-full md:w-96 group">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
                                <Input 
                                    placeholder="Search by name or phone..." 
                                    className="pl-12 h-14 bg-slate-50/50 border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary/10 focus:border-primary/20 transition-all font-bold text-lg placeholder:text-slate-300"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                />
                            </div>
                        </div>

                        {/* Compact Filters Bar */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                            <div className="flex items-center gap-2 pr-4 border-r border-slate-200 mr-2">
                                <Tag className="w-4 h-4 text-slate-400" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 whitespace-nowrap">Quick Filters</span>
                            </div>
                            {['all', 'high-value', 'chronic', 'recent', 'follow-up', 'new', 'critical'].map((f) => (
                                <Button
                                    key={f}
                                    variant={filter === f ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setFilter(f)}
                                    className={cn(
                                        "rounded-full px-4 h-8 text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                                        filter === f 
                                            ? "bg-primary text-white border-primary/20 shadow-lg shadow-primary/20" 
                                            : "border-slate-200 text-slate-500 hover:bg-primary/10 hover:text-primary hover:border-primary/10 bg-white"
                                    )}
                                >
                                    {f.replace('-', ' ')}
                                </Button>
                            ))}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="px-8 py-5 font-black uppercase tracking-widest text-[10px] text-slate-400">Patient Details</TableHead>
                                    <TableHead className="px-8 py-5 font-black uppercase tracking-widest text-[10px] text-slate-400">Stats</TableHead>
                                    <TableHead className="px-8 py-5 font-black uppercase tracking-widest text-[10px] text-slate-400">Last Seen</TableHead>
                                    <TableHead className="px-8 py-5 font-black uppercase tracking-widest text-[10px] text-slate-400">Source</TableHead>
                                    <TableHead className="text-right px-8 py-5 font-black uppercase tracking-widest text-[10px] text-slate-400">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading && patients.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-24">
                                            <div className="flex flex-col items-center gap-4">
                                                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                                                <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Loading Database...</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!loading && patients.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-24">
                                            <div className="flex flex-col items-center gap-4 text-slate-300">
                                                <Users className="w-20 h-20 opacity-20" />
                                                <div className="space-y-1">
                                                    <p className="text-xl font-bold text-slate-400">No patients found</p>
                                                    <p className="text-sm text-slate-300 font-medium tracking-tight">Try syncing or importing records.</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {patients.map((patient) => (
                                    <TableRow key={patient.id} className="group hover:bg-slate-50/30 transition-colors">
                                        <TableCell className="px-8 py-6">
                                            <div className="font-bold text-slate-900 text-lg tracking-tight leading-none mb-2">{patient.full_name}</div>
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                                                    <Phone className="w-3 h-3" /> {patient.phone}
                                                </div>
                                                {patient.email && (
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                                                        <Mail className="w-3 h-3" /> {patient.email}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8">
                                            <div className="flex flex-col">
                                                <span className="text-lg font-black text-slate-900 tracking-tighter">{patient.total_visits}</span>
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Visits</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-slate-700">
                                                    {patient.last_visit_date ? new Date(patient.last_visit_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Never'}
                                                </span>
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                    {patient.last_visit_date ? new Date(patient.last_visit_date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-8">
                                            <Badge variant="outline" className={`rounded-lg font-black text-[10px] uppercase px-3 py-1 border-2 tracking-widest ${
                                                patient.source === 'walk-in' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                                                patient.source === 'import' ? 'bg-primary/10 text-primary border-primary/10' : 
                                                'bg-green-50 text-green-600 border-green-100'
                                            }`}>
                                                {patient.source}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right px-8">
                                            <div className="flex justify-end gap-2">
                                                <Button 
                                                    size="sm" 
                                                    variant="secondary" 
                                                    className="h-10 w-10 p-0 rounded-xl bg-slate-100 hover:bg-slate-200 transition-all"
                                                    onClick={() => navigate(`/clinic/chat?phone=${patient.phone}`)}
                                                >
                                                    <MessageSquare className="w-4 h-4 text-slate-600" />
                                                </Button>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button size="sm" variant="ghost" className="h-10 w-10 p-0 rounded-xl hover:bg-slate-100">
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="rounded-2xl p-2 border-slate-100 shadow-2xl">
                                                        <DropdownMenuItem className="rounded-xl font-bold text-xs py-3 px-4 focus:bg-primary/10 focus:text-primary cursor-pointer">
                                                            <Calendar className="w-4 h-4 mr-2" /> View History
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className="rounded-xl font-bold text-xs py-3 px-4 focus:bg-primary/10 focus:text-primary cursor-pointer">
                                                            <Tag className="w-4 h-4 mr-2" /> Add Tags
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className="rounded-xl font-bold text-xs py-3 px-4 focus:bg-red-50 focus:text-red-600 cursor-pointer">
                                                            <Download className="w-4 h-4 mr-2" /> Export Medical Summary
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    {hasMore && (
                        <div className="p-6 border-t border-slate-100 flex justify-center">
                            <Button 
                                variant="outline" 
                                className="rounded-xl border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                                onClick={() => fetchPatients(true)}
                                disabled={loading}
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                Load More Patients
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
