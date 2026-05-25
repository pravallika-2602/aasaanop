import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Input } from "@/shared/components/ui/input";
import {
    CalendarCheck,
    Search,
    RefreshCw,
    UserCircle,
    Building2,
    Calendar,
    Clock,
    MoreHorizontal,
    MoreVertical,
    AlertTriangle,
    CheckCircle,
    XCircle,
    History,
    FileText
} from "lucide-react";
import { useToast } from "@/shared/hooks/use-toast";
import { adminService } from "@/modules/admin/admin.service";
import { format } from "date-fns";

interface Booking {
    id: string;
    amount: number;
    status: string;
    created_at: string;
    patients: { name: string; phone: string };
    hospitals: { name: string };
    doctors: { name: string };
    slots: { date: string; time: string };
    admin_note?: string;
}

const statusColors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    confirmed: "bg-green-50 text-green-700 border-green-200",
    completed: "bg-blue-50 text-blue-700 border-blue-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    disputed: "bg-violet-50 text-violet-700 border-violet-200"
};

export default function BookingsOverride() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("");
    const { toast } = useToast();

    const fetchBookings = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getAllBookings();
            if (error) throw error;
            setBookings((data as Booking[]) || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Fetch error";
            toast({ title: "Fetch Error", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => { void fetchBookings(); }, [fetchBookings]);

    const updateStatus = async (id: string, status: string) => {
        try {
            const note = prompt("Reason for manual override:");
            if (note === null) return;

            setBookings(prev => prev.map(b => b.id === id ? { ...b, status, admin_note: note } : b));
            const { error } = await adminService.overrideBookingStatus(id, status, note);
            if (error) throw error;

            toast({ title: "Booking Overridden", description: `Status changed to ${status}.` });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Override failed";
            toast({ title: "Error", description: message, variant: "destructive" });
            void fetchBookings();
        }
    };

    const filtered = bookings.filter(b =>
        b.patients.name.toLowerCase().includes(filter.toLowerCase()) ||
        b.hospitals.name.toLowerCase().includes(filter.toLowerCase()) ||
        b.id.toLowerCase().includes(filter.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bookings Control</h1>
                    <p className="text-sm text-slate-500">Manual override for slot disputes and emergency cancellations</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchBookings} className="bg-white">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Sync Global Feed
                    </Button>
                </div>
            </div>

            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-4 flex-wrap">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Search by Patient, ID or Hospital..."
                            className="pl-9 h-9 text-xs"
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow>
                                <TableHead className="w-[100px]">ID</TableHead>
                                <TableHead>Patient & Facility</TableHead>
                                <TableHead>Slot Metadata</TableHead>
                                <TableHead>Status Ledger</TableHead>
                                <TableHead className="text-right">Overrides</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.length === 0 && !loading && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-20 text-slate-400">
                                        <div className="flex flex-col items-center gap-2">
                                            <CalendarCheck className="w-10 h-10 opacity-10" />
                                            <p className="text-xs">No booking records found across the network.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                            {filtered.map(b => (
                                <TableRow key={b.id} className="hover:bg-slate-50/20 group">
                                    <TableCell className="align-top py-4">
                                        <div className="font-mono text-[10px] text-slate-400 font-bold tracking-tighter uppercase whitespace-nowrap">
                                            #{b.id.slice(0, 8)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top py-4">
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2">
                                                <UserCircle className="w-4 h-4 text-slate-400" />
                                                <div className="flex flex-col leading-tight">
                                                    <span className="text-xs font-bold text-slate-900">{b.patients.name}</span>
                                                    <span className="text-[10px] text-slate-500 font-medium">{b.patients.phone}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                <Building2 className="w-3.5 h-3.5 text-blue-500" />
                                                <div className="flex flex-col leading-none">
                                                    <span className="text-[11px] font-bold text-slate-700">{b.hospitals.name}</span>
                                                    <span className="text-[10px] text-slate-400 mt-1 uppercase">Dr. {b.doctors.name}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top py-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                                {format(new Date(b.slots.date), 'dd MMM yyyy')}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                                <Clock className="w-3.5 h-3.5 text-slate-300" />
                                                {b.slots.time}
                                            </div>
                                            <div className="text-[10px] font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded inline-block">
                                                ₹{Number(b.amount).toLocaleString()}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top py-4">
                                        <div className="space-y-2">
                                            <Badge variant="outline" className={`text-[10px] font-black tracking-widest uppercase ${statusColors[b.status] || "bg-slate-50 text-slate-400"}`}>
                                                {b.status}
                                            </Badge>
                                            {b.admin_note && (
                                                <div className="flex items-start gap-1 p-2 bg-amber-50 rounded border border-amber-100 max-w-[200px]">
                                                    <AlertTriangle className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                                                    <p className="text-[9px] text-amber-700 font-medium leading-tight">
                                                        <span className="font-bold">ADMIN:</span> {b.admin_note}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right align-top py-4">
                                        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {b.status === 'confirmed' && (
                                                <Button size="sm" variant="outline" className="h-7 text-[10px] font-bold text-red-600 border-red-100 hover:bg-red-50" onClick={() => updateStatus(b.id, 'cancelled')}>
                                                    <XCircle className="w-3 h-3 mr-1" /> FORCE CANCEL
                                                </Button>
                                            )}
                                            {b.status === 'pending' && (
                                                <Button size="sm" variant="outline" className="h-7 text-[10px] font-bold text-blue-600 border-blue-100 hover:bg-blue-50" onClick={() => updateStatus(b.id, 'confirmed')}>
                                                    <CheckCircle className="w-3 h-3 mr-1" /> FORCE CONFIRM
                                                </Button>
                                            )}
                                            <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold text-slate-400 gap-1">
                                                <History className="w-3 h-3" /> Audit
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
