import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Switch } from "@/shared/components/ui/switch";
import { useToast } from "@/shared/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { ListFilter, Plus, FileText, FlaskConical } from "lucide-react";

interface Service {
    id: string;
    name: string;
    service_type: string;
    price: number;
    is_active: boolean;
}

import { authService } from "@/modules/auth/auth.service";
import { diagnosticService } from "@/modules/diagnostic/diagnostic.service";

export default function Services() {
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const { toast } = useToast();

    const [newName, setNewName] = useState("");
    const [newType, setNewType] = useState("lab");
    const [newPrice, setNewPrice] = useState("500");

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchServices = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context missing");

            const { data, error } = await diagnosticService.getHospitalServices(hospitalId);

            if (error) throw error;
            setServices((data || []) as Service[]);
        } catch (err: unknown) {
            toast({ title: "Failed to load services", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchServices();
    }, [fetchServices]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName || !newPrice) return;
        setAdding(true);

        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            const { data, error } = await diagnosticService.createHospitalService({
                hospital_id: hospitalId,
                name: newName,
                service_type: newType,
                price: parseFloat(newPrice)
            });

            if (error) throw error;
            toast({ title: "Line Item Added", description: `${newName} is now available for patient booking.` });
            const created = (Array.isArray(data) ? data[0] : data) as Service | undefined;
            if (created) setServices([created, ...services]);
            setNewName("");
            setNewPrice("500");
        } catch (err: unknown) {
            toast({ title: "Creation failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setAdding(false);
        }
    };

    const toggleStatus = async (id: string, current: boolean) => {
        const updated = !current;

        // Optimistic UI updates
        setServices(services.map(s => s.id === id ? { ...s, is_active: updated } : s));

        try {
            const { error } = await diagnosticService.updateHospitalServiceStatus(id, updated);

            if (error) throw error;
        } catch (err: unknown) {
            // Revert optimism
            setServices(services.map(s => s.id === id ? { ...s, is_active: current } : s));
            toast({ title: "Toggle failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Ancillary Services</h1>
                    <p className="text-sm text-slate-500">Configure your Lab Tests and Scans inventory.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchServices} disabled={loading} className="gap-2">
                    <ListFilter className="w-4 h-4" /> Load Matrix
                </Button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                    <Card className="border-slate-200">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-primary" /> Procedures & Lab Tests
                                </CardTitle>
                                <CardDescription>Available to patient discovery algorithms</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[80px]">Status</TableHead>
                                        <TableHead>Nomenclature</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Pricing</TableHead>
                                        <TableHead className="text-right">Public</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {services.length === 0 && !loading && (
                                        <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-8">No specific service lines available yet.</TableCell></TableRow>
                                    )}
                                    {services.map(s => (
                                        <TableRow key={s.id}>
                                            <TableCell>
                                                <div className={`w-2 h-2 rounded-full ${s.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                                            </TableCell>
                                            <TableCell className="font-medium text-slate-900">{s.name}</TableCell>
                                            <TableCell>
                                                <span className="capitalize text-xs px-2 py-1 bg-slate-100 rounded-md text-slate-600">
                                                    {s.service_type}
                                                </span>
                                            </TableCell>
                                            <TableCell className="font-mono text-slate-700">₹{s.price}</TableCell>
                                            <TableCell className="text-right flex justify-end">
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
                </div>

                <div>
                    <Card className="border-slate-200 sticky top-4">
                        <CardHeader className="pb-3 border-b border-slate-100">
                            <CardTitle className="text-base text-slate-800">New Item Registration</CardTitle>
                            <CardDescription>Inject offerings into ecosystem</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <form onSubmit={handleAdd} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Service Category</label>
                                    <Select onValueChange={setNewType} value={newType}>
                                        <SelectTrigger className="w-full text-slate-900">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="lab">Lab Pathology (Blood/Fluid)</SelectItem>
                                            <SelectItem value="scan">Radiology (XRay/MRI/CT)</SelectItem>
                                            <SelectItem value="other">General Operational Room</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Detailed Name</label>
                                    <Input
                                        placeholder="e.g. Complete Blood Count (CBC)"
                                        value={newName}
                                        onChange={e => setNewName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Base Cost (₹)</label>
                                    <Input
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        placeholder="500.00"
                                        value={newPrice}
                                        onChange={e => setNewPrice(e.target.value)}
                                        required
                                    />
                                </div>

                                <Button type="submit" className="w-full mt-2" disabled={adding || !newName}>
                                    {adding ? 'Synchronizing...' : <><Plus className="w-4 h-4 mr-2" /> Add Service</>}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
