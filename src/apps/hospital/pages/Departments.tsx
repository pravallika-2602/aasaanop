import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Switch } from "@/shared/components/ui/switch";
import { useToast } from "@/shared/hooks/use-toast";
import { Building2, Plus, RefreshCw } from "lucide-react";

interface Department {
    id: string;
    name: string;
    description: string;
    is_active: boolean;
}

import { authService } from "@/modules/auth/auth.service";
import { hospitalService } from "@/modules/hospital/hospital.service";

export default function Departments() {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [newName, setNewName] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [adding, setAdding] = useState(false);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchDepts = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context not found");

            const { data, error } = await hospitalService.getDepartments(hospitalId);

            if (error) throw error;
            setDepartments(data || []);
        } catch (err: unknown) {
            toast({ title: "Failed to load departments", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchDepts();
    }, [fetchDepts]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName) return;
        setAdding(true);

        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context not found");

            const { error } = await hospitalService.createDepartment({
                hospital_id: hospitalId,
                name: newName,
                description: newDesc
            });

            if (error) throw error;
            toast({ title: "Department added", description: `${newName} is now active.` });
            setNewName("");
            setNewDesc("");
            await fetchDepts();
        } catch (err: unknown) {
            toast({ title: "Creation failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setAdding(false);
        }
    };

    const toggleStatus = async (id: string, current: boolean) => {
        try {
            setDepartments(departments.map(d => d.id === id ? { ...d, is_active: !current } : d));
            const { error } = await hospitalService.updateDepartmentStatus(id, !current);

            if (error) throw error;
        } catch (err: unknown) {
            setDepartments(departments.map(d => d.id === id ? { ...d, is_active: current } : d));
            toast({ title: "Update failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hospital Departments</h1>
                    <p className="text-sm text-slate-500">Organize logical specializations for your facility structure.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchDepts} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card className="border-slate-200">
                        <CardHeader className="bg-slate-50 border-b border-slate-100 pb-3 flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Building2 className="w-5 h-5 text-blue-600" /> Wards & Divisions
                                </CardTitle>
                                <CardDescription>Internal configuration mappings</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[80px]">Status</TableHead>
                                        <TableHead>Department</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {departments.length === 0 && !loading && (
                                        <TableRow><TableCell colSpan={3} className="text-center text-slate-500 py-8">No departments defined.</TableCell></TableRow>
                                    )}
                                    {departments.map((dept) => (
                                        <TableRow key={dept.id}>
                                            <TableCell>
                                                <div className={`w-2 h-2 rounded-full ${dept.is_active ? 'bg-green-500' : 'bg-red-500'}`} />
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium text-slate-900">{dept.name}</div>
                                                <div className="text-xs text-slate-500 line-clamp-1">{dept.description}</div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Switch
                                                    checked={dept.is_active}
                                                    onCheckedChange={() => toggleStatus(dept.id, dept.is_active)}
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
                            <CardTitle className="text-base text-slate-800">Add New Department</CardTitle>
                            <CardDescription>Categorize your physicians</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <form onSubmit={handleAdd} className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Name</label>
                                    <Input
                                        placeholder="e.g. Cardiology"
                                        value={newName}
                                        onChange={e => setNewName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-700">Description (Optional)</label>
                                    <Input
                                        placeholder="Brief detail"
                                        value={newDesc}
                                        onChange={e => setNewDesc(e.target.value)}
                                    />
                                </div>
                                <Button type="submit" className="w-full mt-2" disabled={adding || !newName}>
                                    {adding ? 'Creating...' : <><Plus className="w-4 h-4 mr-2" /> Complete Addition</>}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
