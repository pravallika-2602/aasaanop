import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";
import { Switch } from "@/shared/components/ui/switch";
import { useToast } from "@/shared/hooks/use-toast";
import {
    Plus,
    FlaskConical,
    Scan,
    Trash2,
    Save,
    HelpCircle,
    Home,
    Clock
} from "lucide-react";

interface DiagnosticService {
    id: string;
    center_id: string;
    name: string;
    category: string;
    price: number;
    preparation_instructions: string;
    sample_type: string;
    turnaround_time_hours: number;
    home_collection_available: boolean;
    is_active: boolean;
}

import { authService } from "@/modules/auth/auth.service";
import { diagnosticService } from "@/modules/diagnostic/diagnostic.service";

export default function DiagnosticServiceManagement() {
    const [services, setServices] = useState<DiagnosticService[]>([]);
    const [loading, setLoading] = useState(true);
    const [centerId, setCenterId] = useState<string | null>(null);
    const { toast } = useToast();

    // Form State for new service
    const [newService, setNewService] = useState({
        name: "",
        category: "Pathology",
        price: 0,
        preparation_instructions: "",
        sample_type: "Blood",
        turnaround_time_hours: 24,
        home_collection_available: false
    });

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const diagnosticId = session?.user.user_metadata?.diagnostic_id || session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!diagnosticId) throw new Error("Diagnostic center context missing");
            setCenterId(diagnosticId);

            const { data, error } = await diagnosticService.getDiagnosticServices(diagnosticId);

            if (error) throw error;
            setServices(data || []);
        } catch (err: unknown) {
            toast({ title: "Fetch failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const handleAdd = async () => {
        if (!newService.name || !centerId) return;
        try {
            const { error } = await diagnosticService.createDiagnosticService({
                ...newService,
                center_id: centerId
            });
            if (error) throw error;
            toast({ title: "Service Added", description: "Test has been added to the catalogue." });
            await fetchData();
            setNewService({
                name: "",
                category: "Pathology",
                price: 0,
                preparation_instructions: "",
                sample_type: "Blood",
                turnaround_time_hours: 24,
                home_collection_available: false
            });
        } catch (err: unknown) {
            toast({ title: "Error", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const toggleStatus = async (id: string, current: boolean) => {
        try {
            const { error } = await diagnosticService.updateDiagnosticServiceStatus(id, !current);
            if (error) throw error;
            setServices(services.map(s => s.id === id ? { ...s, is_active: !current } : s));
        } catch (err: unknown) {
            toast({ title: "Update failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Diagnostic Catalogue</h1>
                    <p className="text-sm text-slate-500">Manage lab tests, radiology scans and specialized diagnostics</p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                    <CardHeader className="border-b border-slate-100">
                        <CardTitle className="text-base font-bold">Active Service Inventory</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow>
                                    <TableHead>Test Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Details</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {services.map((s) => (
                                    <TableRow key={s.id}>
                                        <TableCell>
                                            <div className="font-bold text-slate-900">{s.name}</div>
                                            <div className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">{s.category}</div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className="text-[10px]">
                                                {s.sample_type}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-bold text-primary">₹{s.price}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-1 text-[10px] text-slate-500">
                                                    <Clock className="w-3 h-3" /> {s.turnaround_time_hours}h TAT
                                                </div>
                                                {s.home_collection_available && (
                                                    <div className="flex items-center gap-1 text-[10px] text-green-600 font-bold italic">
                                                        <Home className="w-3 h-3" /> Home Collection
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Switch
                                                checked={s.is_active}
                                                onCheckedChange={() => toggleStatus(s.id, s.is_active)}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="h-fit">
                    <CardHeader className="bg-slate-50 border-b border-slate-100">
                        <CardTitle className="text-base font-bold">Onboard New Test</CardTitle>
                        <CardDescription>Expand your facility's clinical portfolio</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Test Name</label>
                            <Input
                                placeholder="e.g. CBC, HBA1C, MRI Brain"
                                value={newService.name}
                                onChange={e => setNewService({ ...newService, name: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase">Category</label>
                                <select
                                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                                    value={newService.category}
                                    onChange={e => setNewService({ ...newService, category: e.target.value })}
                                >
                                    <option>Pathology</option>
                                    <option>Radiology</option>
                                    <option>Cardiology</option>
                                    <option>Specialized</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-slate-500 uppercase">Price (₹)</label>
                                <Input
                                    type="number"
                                    value={newService.price}
                                    onChange={e => setNewService({ ...newService, price: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Sample Type / Preparation</label>
                            <Input
                                placeholder="Blood / Fasting required"
                                value={newService.preparation_instructions}
                                onChange={e => setNewService({ ...newService, preparation_instructions: e.target.value })}
                            />
                        </div>
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="flex items-center gap-2">
                                <Home className="w-4 h-4 text-green-600" />
                                <span className="text-xs font-bold text-slate-700">Home Collection</span>
                            </div>
                            <Switch
                                checked={newService.home_collection_available}
                                onCheckedChange={val => setNewService({ ...newService, home_collection_available: val })}
                            />
                        </div>
                        <Button className="w-full bg-primary hover:bg-primary mt-2" onClick={handleAdd}>
                            <Save className="w-4 h-4 mr-2" /> Publish Test
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
