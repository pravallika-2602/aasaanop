import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Switch } from "@/shared/components/ui/switch";
import { useToast } from "@/shared/hooks/use-toast";
import { MapPin, Building2, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

import { adminService } from "@/modules/admin/admin.service";

interface City {
    id: string;
    name: string;
    is_active: boolean;
    state: string;
}

interface Hospital {
    id: string;
    name: string;
    city_id: string;
    is_active: boolean;
    address: string;
}

interface DiagnosticCenter {
    id: string;
    name: string;
    city_id: string;
    is_active: boolean;
    address: string;
}

export default function CitiesHospitals() {
    const [cities, setCities] = useState<City[]>([]);
    const [hospitals, setHospitals] = useState<Hospital[]>([]);
    const [diagnostics, setDiagnostics] = useState<DiagnosticCenter[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const { data: citiesData, error: citiesError } = await adminService.getAllCities();

            if (citiesError) throw citiesError;
            setCities(citiesData || []);

            const { data: hospData, error: hospError } = await adminService.getAllHospitals();

            if (hospError) throw hospError;
            setHospitals((hospData as Hospital[]) || []);

            const { data: diagData, error: diagError } = await adminService.getAllDiagnosticCenters();

            if (diagError) throw diagError;
            setDiagnostics((diagData as DiagnosticCenter[]) || []);

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching data";
            toast({
                title: "Error fetching data",
                description: message,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    const toggleCity = async (id: string, current: boolean) => {
        try {
            setCities(cities.map(c => c.id === id ? { ...c, is_active: !current } : c));
            const { error } = await adminService.updateEntityStatus('cities', id, !current);

            if (error) {
                setCities(cities.map(c => c.id === id ? { ...c, is_active: current } : c));
                throw error;
            }
            toast({ title: "City updated", description: `City is now ${!current ? 'active' : 'inactive'}.` });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Update failed";
            toast({ title: "Update failed", description: message, variant: "destructive" });
        }
    };

    const toggleHospital = async (id: string, current: boolean) => {
        try {
            setHospitals(hospitals.map(h => h.id === id ? { ...h, is_active: !current } : h));
            const { error } = await adminService.updateEntityStatus('hospitals', id, !current);

            if (error) {
                setHospitals(hospitals.map(h => h.id === id ? { ...h, is_active: current } : h));
                throw error;
            }
            toast({ title: "Hospital updated", description: `Hospital is now ${!current ? 'active' : 'suspended'}.` });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Update failed";
            toast({ title: "Update failed", description: message, variant: "destructive" });
        }
    };

    const toggleDiagnostic = async (id: string, current: boolean) => {
        try {
            setDiagnostics(diagnostics.map(d => d.id === id ? { ...d, is_active: !current } : d));
            const { error } = await adminService.updateEntityStatus('diagnostic_centers', id, !current);

            if (error) {
                setDiagnostics(diagnostics.map(d => d.id === id ? { ...d, is_active: current } : d));
                throw error;
            }
            toast({ title: "Center updated", description: `Diagnostic center is now ${!current ? 'active' : 'inactive'}.` });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Update failed";
            toast({ title: "Update failed", description: message, variant: "destructive" });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Regional Entities</h1>
                    <p className="text-sm text-slate-500">Manage cities, hospitals, and diagnostic centers</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-green-500" /> Cities
                            </CardTitle>
                            <CardDescription>Operating regions</CardDescription>
                        </div>
                        <Button size="sm" variant="secondary" className="gap-1 h-8 text-xs">
                            <Plus className="w-3 h-3" />
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableBody>
                                {cities.map((city) => (
                                    <TableRow key={city.id}>
                                        <TableCell>
                                            <div className="font-medium text-slate-900 text-xs">{city.name}</div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Switch
                                                checked={city.is_active}
                                                onCheckedChange={() => toggleCity(city.id, city.is_active)}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-blue-500" /> Hospitals
                            </CardTitle>
                            <CardDescription>Clinical networks</CardDescription>
                        </div>
                        <Button size="sm" variant="secondary" className="gap-1 h-8 text-xs">
                            <Plus className="w-3 h-3" />
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableBody>
                                {hospitals.map((hosp) => (
                                    <TableRow key={hosp.id}>
                                        <TableCell>
                                            <div className="font-medium text-slate-900 text-xs truncate max-w-[150px]">{hosp.name}</div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Switch
                                                checked={hosp.is_active}
                                                onCheckedChange={() => toggleHospital(hosp.id, hosp.is_active)}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base flex items-center gap-2">
                                <div className="bg-primary/10 p-1 rounded"><RefreshCw className="w-3 h-3 text-primary" /></div> Diagnostics
                            </CardTitle>
                            <CardDescription>Lab & Scan networks</CardDescription>
                        </div>
                        <Button size="sm" variant="secondary" className="gap-1 h-8 text-xs">
                            <Plus className="w-3 h-3" />
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableBody>
                                {diagnostics.map((diag) => (
                                    <TableRow key={diag.id}>
                                        <TableCell>
                                            <div className="font-medium text-slate-900 text-xs truncate max-w-[150px]">{diag.name}</div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Switch
                                                checked={diag.is_active}
                                                onCheckedChange={() => toggleDiagnostic(diag.id, diag.is_active)}
                                            />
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
