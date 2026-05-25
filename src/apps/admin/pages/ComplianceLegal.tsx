import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Textarea } from "@/shared/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/shared/components/ui/dialog";
import { useToast } from "@/shared/hooks/use-toast";
import { adminService } from "@/modules/admin/admin.service";
import { RefreshCw, CheckCircle, XCircle, MessageSquare, Stethoscope } from "lucide-react";

interface Ticket {
    id: string;
    subject: string;
    status: string;
    category: string;
    created_at: string;
    admin_response?: string;
    patients?: { name: string; phone: string };
}

interface PendingDoctor {
    id: string;
    name: string;
    specialty: string;
    phone: string;
    created_at: string;
    hospitals?: { name: string };
}

const ticketStatusColor: Record<string, string> = {
    open: "bg-yellow-100 text-yellow-700",
    in_progress: "bg-blue-100 text-blue-700",
    resolved: "bg-green-100 text-green-700",
    closed: "bg-slate-100 text-slate-600",
};

export default function SupportDoctorVerification() {
    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [pendingDoctors, setPendingDoctors] = useState<PendingDoctor[]>([]);
    const [loading, setLoading] = useState(true);
    const [resolveTicket, setResolveTicket] = useState<Ticket | null>(null);
    const [resolution, setResolution] = useState("");
    const { toast } = useToast();

    const fetchAll = async () => {
        setLoading(true);
        const [ticketsRes, doctorsRes] = await Promise.all([
            adminService.getAllSupportTickets(),
            adminService.getDoctorsPendingVerification(),
        ]);
        setTickets((ticketsRes.data as Ticket[]) || []);
        setPendingDoctors((doctorsRes.data as PendingDoctor[]) || []);
        setLoading(false);
    };

    useEffect(() => { fetchAll(); }, []);

    const handleResolve = async () => {
        if (!resolveTicket) return;
        const { error } = await adminService.resolveSupportTicket(resolveTicket.id, resolution);
        if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
        toast({ title: "Ticket resolved" });
        setResolveTicket(null);
        fetchAll();
    };

    const handleVerifyDoctor = async (id: string, verified: boolean) => {
        const { error } = await adminService.verifyDoctor(id, verified);
        if (error) return toast({ title: "Error", description: error.message, variant: "destructive" });
        toast({ title: verified ? "Doctor verified ✅" : "Doctor rejected ❌" });
        fetchAll();
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Compliance & Support</h1>
                    <p className="text-sm text-slate-500">Resolve support tickets and verify doctor credentials</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchAll} disabled={loading} className="gap-2">
                    <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                </Button>
            </div>

            {/* Doctor Verification */}
            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <Stethoscope className="w-5 h-5 text-primary" />
                        <div>
                            <CardTitle className="text-base font-bold">Doctor Verification Queue</CardTitle>
                            <CardDescription>{pendingDoctors.length} doctor(s) pending verification</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {pendingDoctors.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
                            <CheckCircle className="w-10 h-10 text-green-300" />
                            <p className="text-sm">All doctors are verified</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow>
                                    <TableHead>Doctor</TableHead>
                                    <TableHead>Specialty</TableHead>
                                    <TableHead>Hospital</TableHead>
                                    <TableHead>Phone</TableHead>
                                    <TableHead>Registered</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pendingDoctors.map(doc => (
                                    <TableRow key={doc.id}>
                                        <TableCell className="font-semibold">{doc.name}</TableCell>
                                        <TableCell>{doc.specialty || "—"}</TableCell>
                                        <TableCell>{doc.hospitals?.name || "—"}</TableCell>
                                        <TableCell className="font-mono text-sm">{doc.phone}</TableCell>
                                        <TableCell className="text-sm text-slate-500">{new Date(doc.created_at).toLocaleDateString('en-IN')}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    className="gap-1 h-7 text-xs bg-green-600 hover:bg-green-700"
                                                    onClick={() => handleVerifyDoctor(doc.id, true)}
                                                >
                                                    <CheckCircle className="w-3 h-3" /> Verify
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="gap-1 h-7 text-xs text-red-600 border-red-200"
                                                    onClick={() => handleVerifyDoctor(doc.id, false)}
                                                >
                                                    <XCircle className="w-3 h-3" /> Reject
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Support Tickets */}
            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-blue-500" />
                        <div>
                            <CardTitle className="text-base font-bold">Support Tickets</CardTitle>
                            <CardDescription>{tickets.filter(t => t.status !== 'resolved').length} open tickets</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    {tickets.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
                            <CheckCircle className="w-10 h-10 text-green-300" />
                            <p className="text-sm">No support tickets</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-50">
                                <TableRow>
                                    <TableHead>Patient</TableHead>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Raised</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tickets.map(t => (
                                    <TableRow key={t.id}>
                                        <TableCell>
                                            <div className="font-medium text-sm">{t.patients?.name || "—"}</div>
                                            <div className="text-xs text-slate-400">{t.patients?.phone}</div>
                                        </TableCell>
                                        <TableCell className="max-w-[200px] truncate text-sm">{t.subject}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-xs capitalize">{t.category || "general"}</Badge>
                                        </TableCell>
                                        <TableCell className="text-sm text-slate-500">{new Date(t.created_at).toLocaleDateString('en-IN')}</TableCell>
                                        <TableCell>
                                            <Badge className={ticketStatusColor[t.status] || "bg-slate-100 text-slate-600"}>{t.status}</Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {t.status !== 'resolved' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-7 text-xs gap-1"
                                                    onClick={() => { setResolveTicket(t); setResolution(""); }}
                                                >
                                                    <CheckCircle className="w-3 h-3 text-green-600" /> Resolve
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Resolve Dialog */}
            <Dialog open={!!resolveTicket} onOpenChange={() => setResolveTicket(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Resolve Ticket</DialogTitle>
                    </DialogHeader>
                    <div className="py-2">
                        <p className="text-sm text-slate-600 mb-3">"{resolveTicket?.subject}"</p>
                        <label className="text-xs font-medium text-slate-600 mb-1 block">Admin Response / Resolution</label>
                        <Textarea
                            value={resolution}
                            onChange={e => setResolution(e.target.value)}
                            placeholder="Describe the resolution or action taken..."
                            className="min-h-[100px]"
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setResolveTicket(null)}>Cancel</Button>
                        <Button onClick={handleResolve}>Mark Resolved</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
