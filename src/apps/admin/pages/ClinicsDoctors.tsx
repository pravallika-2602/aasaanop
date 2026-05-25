import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Switch } from "@/shared/components/ui/switch";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Users,
    Building2,
    RefreshCw,
    CheckCircle,
    MoreHorizontal,
    Search,
    UserCog,
    MapPin,
    Activity,
    Stethoscope,
    ShieldCheck,
    CreditCard
} from "lucide-react";
import { adminService } from "@/modules/admin/admin.service";
import { Input } from "@/shared/components/ui/input";

interface Doctor {
    id: string;
    name: string;
    specialty: string;
    is_active: boolean;
    is_verified: boolean;
    is_marketplace_active: boolean; // New column to be added
    rating: number;
    experience_years: number;
    hospitals?: { name: string };
}

interface Clinic {
    id: string;
    name: string;
    address: string;
    is_active: boolean;
    is_marketplace_active: boolean;
}

export default function ClinicsDoctors() {
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [clinics, setClinics] = useState<Clinic[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const { toast } = useToast();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [docsRes, clinicsRes] = await Promise.all([
                adminService.getAllDoctors(),
                adminService.getAllClinics()
            ]);

            if (docsRes.error) throw docsRes.error;
            if (clinicsRes.error) throw clinicsRes.error;

            setDoctors((docsRes.data as Doctor[]) || []);
            setClinics((clinicsRes.data as Clinic[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching network data";
            toast({ title: "Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => { void fetchData(); }, [fetchData]);

    const toggleMarketplace = async (id: string, table: 'hospitals' | 'clinics', current: boolean) => {
        try {
            // Optimistic update
            if (table === 'clinics') {
                setClinics(prev => prev.map(c => c.id === id ? { ...c, is_marketplace_active: !current } : c));
            }

            const { error } = await adminService.toggleMarketplaceAccess(table, id, !current);
            if (error) throw error;
            toast({ title: "Updated Market Visibility", description: "Entity access to the patient marketplace changed." });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update marketplace access";
            toast({ title: "Error", description: message, variant: "destructive" });
            void fetchData();
        }
    };

    const toggleDoctorVerify = async (id: string, current: boolean) => {
        try {
            setDoctors(prev => prev.map(d => d.id === id ? { ...d, is_verified: !current } : d));
            const { error } = await adminService.verifyDoctor(id, !current);
            if (error) throw error;
            toast({ title: "Verification Status Updated", description: "Doctor's blue tick status has changed." });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update verification";
            toast({ title: "Error", description: message, variant: "destructive" });
            void fetchData();
        }
    };

    const filteredDocs = doctors.filter(d => d.name.toLowerCase().includes(search.toLowerCase()) || d.specialty.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medical Professional Network</h1>
                    <p className="text-sm text-slate-500">Manage doctor credentials and clinical center access</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchData} className="gap-2 bg-white">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Sync Global Network
                    </Button>
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                {/* Clinics Section */}
                <Card className="lg:col-span-1 border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-widest text-slate-500">
                                <Building2 className="w-4 h-4 text-green-500" /> Clinics
                            </CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {clinics.length === 0 && <p className="p-10 text-center text-xs text-slate-400">No clinics found.</p>}
                        {clinics.map(c => (
                            <div key={c.id} className="p-4 border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                <div className="flex items-start justify-between">
                                    <div className="space-y-1">
                                        <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                                            <MapPin className="w-3 h-3 text-slate-300" />
                                            {c.address}
                                        </div>
                                    </div>
                                    <Badge variant="outline" className={`text-[10px] font-bold ${c.is_active ? 'bg-green-50 text-green-700 border-green-100' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                        {c.is_active ? 'ACTIVE' : 'OFFLINE'}
                                    </Badge>
                                </div>
                                <div className="flex items-center justify-between mt-4">
                                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                        <Activity className="w-3 h-3 text-blue-500" /> MARKETPLACE ACCESS
                                    </span>
                                    <Switch checked={c.is_marketplace_active} onCheckedChange={() => toggleMarketplace(c.id, 'clinics', c.is_marketplace_active)} />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* Doctors Section */}
                <Card className="lg:col-span-3 border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-6">
                            <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-widest text-slate-500">
                                <Users className="w-4 h-4 text-blue-500" /> Provider Registry
                            </CardTitle>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <Input
                                    placeholder="Search by name or specialty..."
                                    className="h-8 w-64 pl-8 text-xs border-slate-200"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                    <TableHead>Practitioner</TableHead>
                                    <TableHead>Registry Info</TableHead>
                                    <TableHead>Verified</TableHead>
                                    <TableHead>Marketplace</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredDocs.map(d => (
                                    <TableRow key={d.id} className="hover:bg-slate-50/30">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center border border-blue-200">
                                                    <Stethoscope className="w-4 h-4 text-blue-600" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold text-slate-900">{d.name}</span>
                                                    <span className="text-[10px] text-slate-500 font-medium">{d.specialty}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <div className="text-[10px] text-slate-600 font-bold flex items-center gap-1 uppercase">
                                                    <Building2 className="w-3 h-3 text-slate-400" /> {d.hospitals?.name || 'Floating Practitioner'}
                                                </div>
                                                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                                    <Activity className="w-3 h-3 text-slate-300" /> {d.experience_years}y Experience • ★{d.rating}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col items-center gap-2">
                                                <Badge variant="outline" className={`text-[9px] font-black h-5 uppercase tracking-tighter ${d.is_verified ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-400 border-slate-200'}`}>
                                                    {d.is_verified ? 'VERIFIED' : 'PENDING'}
                                                </Badge>
                                                <Switch checked={d.is_verified} onCheckedChange={() => toggleDoctorVerify(d.id, d.is_verified)} />
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Switch disabled checked={d.is_active} />
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-slate-400">
                                                <UserCog className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
