import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Switch } from "@/shared/components/ui/switch";
import {
    Users,
    Search,
    Calendar,
    Phone,
    Mail,
    ShieldCheck,
    RefreshCw,
    UserCircle,
    FileText
} from "lucide-react";
import { useToast } from "@/shared/hooks/use-toast";
import { adminService } from "@/modules/admin/admin.service";
import { format } from "date-fns";

interface Patient {
    id: string;
    full_name: string;
    phone: string;
    email: string | null;
    is_active: boolean;
    created_at: string;
    last_booking_at?: string;
}

export default function PatientsManagement() {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const fetchPatients = useCallback(async (query?: string) => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getAllPatients(query);
            if (error) throw error;
            setPatients((data as Patient[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching patients";
            toast({ title: "Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        const timer = setTimeout(() => { void fetchPatients(search); }, 300);
        return () => clearTimeout(timer);
    }, [search, fetchPatients]);

    const toggleStatus = async (id: string, current: boolean) => {
        try {
            // Update UI optimistically
            setPatients(prev => prev.map(p => p.id === id ? { ...p, is_active: !current } : p));
            const { error } = await adminService.updatePatientStatus(id, !current);
            if (error) throw error;
            toast({ title: "Status Updated", description: `Patient is now ${!current ? 'active' : 'suspended'}.` });
        } catch (err: unknown) {
            setPatients(prev => prev.map(p => p.id === id ? { ...p, is_active: current } : p));
            const message = err instanceof Error ? err.message : "Failed to update status";
            toast({ title: "Error", description: message, variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">User Registry</h1>
                    <p className="text-sm text-slate-500">Manage all registered patients across the platform</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => fetchPatients(search)} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </Button>
            </div>

            <div className="grid gap-6">
                <Card className="border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div className="relative w-full max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search by name or phone..."
                                className="pl-9"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100">
                                {patients.length} Total Patients
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                    <TableHead>Patient Details</TableHead>
                                    <TableHead>Contact Info</TableHead>
                                    <TableHead>Joined</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {patients.length === 0 && !loading && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10 text-slate-400">
                                            <div className="flex flex-col items-center gap-2">
                                                <Users className="w-8 h-8 opacity-20" />
                                                <p>No patients found matching your search.</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {patients.map((p) => (
                                    <TableRow key={p.id} className="group hover:bg-slate-50/30">
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                                                    <UserCircle className="w-full h-full text-slate-400" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-slate-900 capitalize">{p.full_name || 'Anonymous User'}</span>
                                                    <span className="text-[10px] text-slate-400 font-mono select-all">UID: {p.id.slice(0, 8)}...</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                                    <Phone className="w-3 h-3 text-slate-400" />
                                                    {p.phone}
                                                </div>
                                                {p.email && (
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                        <Mail className="w-3 h-3 text-slate-300" />
                                                        {p.email}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                                <Calendar className="w-3 h-3 text-slate-300" />
                                                {format(new Date(p.created_at), 'dd MMM yyyy')}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Switch
                                                    checked={p.is_active}
                                                    onCheckedChange={() => toggleStatus(p.id, p.is_active)}
                                                />
                                                <Badge variant={p.is_active ? "outline" : "secondary"} className={`text-[10px] font-bold ${p.is_active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                                    {p.is_active ? 'ACTIVE' : 'SUSPENDED'}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm" className="h-8 text-xs font-bold gap-2 text-slate-500 hover:text-blue-600">
                                                <FileText className="w-3.5 h-3.5" /> Case History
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
