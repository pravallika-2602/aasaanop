import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { useToast } from "@/shared/hooks/use-toast";
import {
    FlaskConical,
    Scan,
    Upload,
    TrendingUp,
    ClipboardList,
    PlusCircle,
    Activity
} from "lucide-react";

import { authService } from "@/modules/auth/auth.service";
import { diagnosticService } from "@/modules/diagnostic/diagnostic.service";

interface DiagnosticServiceRow {
    service_type: string;
}

export default function DiagnosticDashboard() {
    const [stats, setStats] = useState({
        activeLabs: 0,
        activeScans: 0,
        pendingReports: 0,
        todayBookings: 0
    });
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchStats = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context missing");

            const [servicesRes, bookingsRes] = await diagnosticService.getDiagnosticStatsSummary(hospitalId);

            const rows = (servicesRes.data || []) as DiagnosticServiceRow[];
            const labs = rows.filter((service) => service.service_type === 'lab').length;
            const scans = rows.filter((service) => service.service_type === 'scan').length;

            setStats({
                activeLabs: labs,
                activeScans: scans,
                pendingReports: 12, // Conceptual mock for now
                todayBookings: bookingsRes.count || 0
            });
        } catch (err: unknown) {
            toast({ title: "Load Error", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchStats();
    }, [fetchStats]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Diagnostic Center Hub</h1>
                    <p className="text-sm text-slate-500">Service line management and clinical report workflow</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="bg-white">
                        <Upload className="w-4 h-4 mr-2" /> Bulk Upload Reports
                    </Button>
                    <Button size="sm" className="bg-primary hover:bg-primary">
                        <PlusCircle className="w-4 h-4 mr-2" /> Register New Test
                    </Button>
                </div>
            </div>

            <div className="grid md:grid-cols-4 gap-4">
                <Card className="border-slate-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-10">
                        <FlaskConical className="w-12 h-12" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Pathology Portfolio</CardDescription>
                        <CardTitle className="text-2xl font-bold text-slate-900">{stats.activeLabs}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                            <Activity className="w-3 h-3" /> Active test items
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-10">
                        <Scan className="w-12 h-12" />
                    </div>
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Radiology Portfolio</CardDescription>
                        <CardTitle className="text-2xl font-bold text-slate-900">{stats.activeScans}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-primary font-medium flex items-center gap-1">
                            <Activity className="w-3 h-3" /> Enabled imaging
                        </p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm relative overflow-hidden">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Turnaround Dues</CardDescription>
                        <CardTitle className="text-2xl font-bold text-orange-600">{stats.pendingReports}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-slate-500">Reports awaiting upload</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-900 bg-slate-900 text-white">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Intake Today</CardDescription>
                        <CardTitle className="text-2xl font-bold">+{stats.todayBookings}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-1 text-[10px] text-green-400 font-bold">
                            <TrendingUp className="w-3 h-3" /> 12% increase from yesterday
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 border-slate-200">
                    <CardHeader className="border-b border-slate-100 flex flex-row items-center justify-between pb-3">
                        <div>
                            <CardTitle className="text-base font-bold">Recent Sample Requests</CardTitle>
                            <CardDescription>Bookings across diagnostic lines</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="text-xs font-bold text-primary uppercase">View All</Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="p-12 text-center text-slate-400">
                            <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-20" />
                            <p className="text-sm font-medium">Real-time booking stream is empty</p>
                            <p className="text-xs mt-1">Confirmed labs and scans will appear here automatically.</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200">
                    <CardHeader className="pb-3 border-b border-slate-100">
                        <CardTitle className="text-base font-bold">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                        <Button variant="outline" className="w-full justify-start text-xs font-semibold py-6 border-dashed border-2 hover:border-primary/20 hover:text-primary transition-all">
                            <div className="bg-primary/10 p-2 rounded-lg mr-3">
                                <FlaskConical className="w-4 h-4 text-primary" />
                            </div>
                            Update Lab Price List
                        </Button>
                        <Button variant="outline" className="w-full justify-start text-xs font-semibold py-6 border-dashed border-2 hover:border-green-500 hover:text-green-600 transition-all">
                            <div className="bg-green-50 p-2 rounded-lg mr-3">
                                <Scan className="w-4 h-4 text-green-600" />
                            </div>
                            Manage Imaging Hours
                        </Button>
                        <Button variant="outline" className="w-full justify-start text-xs font-semibold py-6 border-dashed border-2 hover:border-orange-500 hover:text-orange-600 transition-all">
                            <div className="bg-orange-50 p-2 rounded-lg mr-3">
                                <Upload className="w-4 h-4 text-orange-600" />
                            </div>
                            Upload Test Templates
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
