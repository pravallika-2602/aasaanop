import { useState, useEffect, useCallback } from "react";
import { 
    FileText, 
    Search, 
    Calendar, 
    User, 
    ChevronRight, 
    Printer, 
    Download, 
    ExternalLink,
    Filter,
    Pill,
    MessageSquare,
    Stethoscope,
    Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/shared/components/ui/table";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/shared/components/ui/sheet";
import { useToast } from "@/shared/hooks/use-toast";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { authService } from "@/modules/auth/auth.service";
import { clinicService, Prescription } from "@/modules/clinic/clinic.service";
import { LoadingSkeleton, EmptyState } from "@/shared/components/ui";
import { cn } from "@/lib/utils";

export default function PrescriptionsPage() {
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);
    const isMobile = useIsMobile();
    const { toast } = useToast();

    const fetchPrescriptions = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
            if (!clinicId) throw new Error("Clinic ID not found");

            const data = await clinicService.getPrescriptions(clinicId, searchQuery);
            setPrescriptions(data);
        } catch (err: any) {
            toast({ title: "Load failed", description: err.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [searchQuery, toast]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchPrescriptions();
        }, 500);
        return () => clearTimeout(timer);
    }, [fetchPrescriptions]);

    const handlePrint = (rx: Prescription) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const html = `
            <html>
                <head>
                    <title>Prescription - ${rx.patient_name}</title>
                    <style>
                        body { font-family: 'Inter', sans-serif; padding: 40px; color: #1e293b; }
                        .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
                        .rx-title { font-size: 24px; font-weight: 800; color: #10b981; margin: 0; }
                        .meta { display: grid; grid-template-cols: 1fr 1fr; gap: 20px; margin-bottom: 40px; }
                        .meta-item label { display: block; font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.1em; }
                        .meta-item span { font-size: 14px; font-weight: 600; }
                        .med-table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
                        .med-table th { text-align: left; padding: 12px; background: #f8fafc; font-size: 12px; font-weight: 700; color: #64748b; border-bottom: 1px solid #e2e8f0; }
                        .med-table td { padding: 12px; font-size: 14px; border-bottom: 1px solid #f1f5f9; }
                        .notes { background: #f8fafc; padding: 20px; rounded: 12px; border-radius: 12px; }
                        .notes label { display: block; font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; margin-bottom: 8px; }
                        .footer { margin-top: 60px; text-align: center; font-size: 10px; color: #94a3b8; }
                        @media print { .no-print { display: none; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <h1 class="rx-title">AASAANOP</h1>
                            <div style="text-align: right;">
                                <p style="margin: 0; font-weight: 700; font-size: 14px;">Digital Prescription</p>
                                <p style="margin: 0; font-size: 12px; color: #64748b;">Issued on ${new Date(rx.issued_at).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>

                    <div class="meta">
                        <div class="meta-item">
                            <label>Patient Name</label>
                            <span>${rx.patient_name}</span>
                        </div>
                        <div class="meta-item">
                            <label>Consulting Doctor</label>
                            <span>Dr. ${rx.doctor_name}</span>
                        </div>
                    </div>

                    <table class="med-table">
                        <thead>
                            <tr>
                                <th style="width: 40%;">Medicine Name</th>
                                <th>Dosage</th>
                                <th>Frequency</th>
                                <th>Duration</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rx.medicines.map(m => `
                                <tr>
                                    <td style="font-weight: 700;">${m.name}</td>
                                    <td>${m.dosage}</td>
                                    <td>${m.frequency}</td>
                                    <td>${m.duration}</td>
                                </tr>
                                ${m.instructions ? `<tr><td colspan="4" style="font-size: 12px; color: #64748b; padding-top: 0; border-bottom: none;">• ${m.instructions}</td></tr>` : ''}
                            `).join('')}
                        </tbody>
                    </table>

                    ${rx.notes ? `
                        <div class="notes">
                            <label>Clinical Notes</label>
                            <p style="margin: 0; font-size: 14px; line-height: 1.6;">${rx.notes}</p>
                        </div>
                    ` : ''}

                    <div class="footer">
                        This is a computer-generated document and does not require a physical signature.
                    </div>
                    <script>window.print(); window.close();</script>
                </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    return (
        <div className="p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900">Digital Rx</h1>
                    <p className="text-slate-500 font-medium mt-1">Archived prescriptions and clinical orders.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        onClick={() => document.getElementById('rx-upload-input')?.click()}
                        className="h-10 px-5"
                    >
                        Upload Prescription
                    </Button>
                    <input 
                        type="file" 
                        id="rx-upload-input" 
                        className="hidden" 
                        accept="image/*,.pdf"
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            
                            try {
                                const { data: { session } } = await authService.getSession();
                                const clinicId = session?.user.app_metadata?.clinic_id || session?.user.user_metadata?.clinic_id;
                                if (!clinicId) throw new Error("Clinic ID not found");

                                toast({ title: "Uploading...", description: "Please wait while the file uploads." });
                                const url = await clinicService.uploadPrescriptionFile(file, clinicId);
                                
                                await clinicService.createPrescriptionRecord({
                                    uploaded_by_clinic_id: clinicId,
                                    file_url: url,
                                    report_type: 'prescription',
                                    notes: 'Manually uploaded prescription'
                                });
                                
                                toast({ title: "Success", description: "Prescription uploaded successfully." });
                                fetchPrescriptions();
                            } catch (err: any) {
                                toast({ title: "Upload Failed", description: err.message, variant: "destructive" });
                            }
                        }}
                    />
                </div>
            </div>

            {/* List and Search */}
            <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-3xl border border-slate-200">
                    <div className="flex-1 min-w-[300px] relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input 
                            placeholder="Search by patient name or medicine..." 
                            className="pl-11 h-12 bg-slate-50/50 border-none rounded-2xl text-sm font-medium"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" className="h-12 w-12 p-0 rounded-2xl border-slate-200 shrink-0">
                        <Filter className="h-4 w-4 text-slate-600" />
                    </Button>
                </div>

                <Card className="rounded-[2.5rem] border-slate-200/60 shadow-md overflow-hidden">
                    <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/30">
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-base font-black flex items-center gap-2">
                                <FileText className="h-5 w-5 text-primary" />
                                Issued Prescriptions
                            </CardTitle>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{prescriptions.length} Records found</span>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="p-6 space-y-3">
                                {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-lg" />)}
                            </div>
                        ) : prescriptions.length === 0 ? (
                            <div className="py-20 px-8 text-center bg-slate-50/30">
                                <EmptyState
                                    icon={FileText}
                                    title="No prescriptions found"
                                    description="Issued prescriptions will appear here once doctors complete consultations."
                                />
                            </div>
                        ) : isMobile ? (
                            /* Mobile: card list */
                            <div className="divide-y divide-slate-100">
                                {prescriptions.map(rx => (
                                    <button
                                        key={rx.id}
                                        className="w-full text-left p-4 hover:bg-slate-50 transition-colors flex items-start gap-3"
                                        onClick={() => setSelectedRx(rx)}
                                    >
                                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                            <FileText className="h-5 w-5 text-primary" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm text-slate-900 truncate">{rx.patient_name}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">Dr. {rx.doctor_name}</p>
                                            <p className="text-xs text-slate-400 mt-0.5 truncate">
                                                {rx.medicines.length > 0
                                                    ? `${rx.medicines.length} medicines`
                                                    : rx.notes || 'Routine consultation'}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-xs font-medium text-slate-500">
                                                {new Date(rx.issued_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                            </p>
                                            <ChevronRight className="h-4 w-4 text-slate-300 mt-1 ml-auto" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            /* Desktop: table */
                            <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-slate-50/50">
                                    <TableRow className="hover:bg-transparent border-slate-100">
                                        <TableHead className="pl-8 font-black text-[10px] uppercase tracking-widest text-slate-400">Date Issued</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Patient</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Doctor</TableHead>
                                        <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Consultation Summary</TableHead>
                                        <TableHead className="text-right pr-8 font-black text-[10px] uppercase tracking-widest text-slate-400">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {prescriptions.map(rx => (
                                        <TableRow
                                            key={rx.id}
                                            className="group hover:bg-slate-50/50 border-slate-100 transition-colors cursor-pointer"
                                            onClick={() => setSelectedRx(rx)}
                                        >
                                            <TableCell className="pl-8 font-bold text-slate-600">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center">
                                                        <Calendar className="h-5 w-5 text-slate-400" />
                                                    </div>
                                                    {new Date(rx.issued_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-black text-slate-900">{rx.patient_name}</TableCell>
                                            <TableCell className="font-bold text-slate-500">Dr. {rx.doctor_name}</TableCell>
                                            <TableCell className="max-w-xs truncate text-slate-500 font-medium">
                                                {rx.medicines.length > 0
                                                    ? `${rx.medicines.length} Medicines: ${rx.medicines.map(m => m.name).join(', ')}`
                                                    : rx.notes || 'Routine consultation'
                                                }
                                            </TableCell>
                                            <TableCell className="text-right pr-8">
                                                <Button variant="ghost" className="h-10 w-10 p-0 rounded-lg hover:bg-slate-100">
                                                    <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-primary transition-colors" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Detailed View Sheet */}
            <Sheet open={!!selectedRx} onOpenChange={() => setSelectedRx(null)}>
                <SheetContent side={isMobile ? "bottom" : "right"} className={cn("sm:max-w-2xl p-0 overflow-hidden", isMobile ? "rounded-t-[2.5rem] h-[95vh]" : "rounded-l-[2.5rem]")}>
                    {selectedRx && (
                        <div className="h-full flex flex-col">
                            <div className="p-8 border-b border-slate-100 bg-slate-50/30">
                                <SheetHeader>
                                    <div className="flex items-center gap-4 mb-2">
                                        <div className="h-12 w-12 rounded-2xl bg-green-100 flex items-center justify-center text-green-600">
                                            <FileText className="h-6 w-6" />
                                        </div>
                                        <SheetTitle className="text-2xl font-black tracking-tight">Prescription Details</SheetTitle>
                                    </div>
                                    <SheetDescription className="text-slate-500 font-medium flex items-center gap-4">
                                        <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Issued on {new Date(selectedRx.issued_at).toLocaleDateString()}</span>
                                        <span className="flex items-center gap-1.5"><Stethoscope className="h-3.5 w-3.5" /> Dr. {selectedRx.doctor_name}</span>
                                    </SheetDescription>
                                </SheetHeader>
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 space-y-8">
                                {/* Patient Info */}
                                <div className="p-6 bg-slate-50 rounded-[2rem] flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center text-slate-400 border border-slate-100">
                                            <User className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Patient</p>
                                            <p className="text-lg font-black text-slate-900">{selectedRx.patient_name}</p>
                                        </div>
                                    </div>
                                    {selectedRx.patient_phone && (
                                        <div className="text-right">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Phone</p>
                                            <p className="font-bold text-slate-700">{selectedRx.patient_phone}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Medicines List */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                        <Pill className="h-4 w-4 text-green-500" />
                                        Medication Order
                                    </h3>
                                    <div className="space-y-3">
                                        {selectedRx.medicines.length === 0 ? (
                                            <p className="text-sm text-slate-500 font-medium italic">No structured medicines recorded.</p>
                                        ) : selectedRx.medicines.map((m, idx) => (
                                            <div key={idx} className="p-5 bg-white border border-slate-100 rounded-3xl group hover:border-green-100 transition-colors shadow-sm">
                                                <div className="flex items-start justify-between mb-2">
                                                    <h4 className="font-black text-slate-900">{m.name}</h4>
                                                    <span className="text-xs font-black bg-green-50 text-green-600 px-3 py-1 rounded-full">{m.dosage}</span>
                                                </div>
                                                <div className="flex items-center gap-4 text-xs font-bold text-slate-500 uppercase tracking-widest">
                                                    <span className="flex items-center gap-1.5"><Clock className="h-3 w-3" /> {m.frequency}</span>
                                                    <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {m.duration}</span>
                                                </div>
                                                {m.instructions && (
                                                    <p className="mt-3 text-xs text-slate-600 font-medium bg-slate-50 p-2.5 rounded-xl border border-dotted border-slate-200">
                                                        {m.instructions}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Clincal Notes */}
                                {selectedRx.notes && (
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                            <MessageSquare className="h-4 w-4 text-primary" />
                                            Clinical Notes
                                        </h3>
                                        <div className="p-6 bg-primary/5 border border-primary/10 rounded-[2rem] text-sm text-slate-900 leading-relaxed font-medium">
                                            {selectedRx.notes}
                                        </div>
                                    </div>
                                )}

                                {/* Attachments */}
                                {selectedRx.file_url && (
                                    <div className="space-y-4">
                                        <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Supporting Documents</h3>
                                        <Button variant="outline" className="w-full h-14 rounded-2xl border-slate-200 font-bold gap-3" asChild>
                                            <a href={selectedRx.file_url} target="_blank" rel="noreferrer">
                                                <ExternalLink className="h-5 w-5 text-blue-600" />
                                                View Original Report / Rx
                                            </a>
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="p-8 bg-white border-t border-slate-100 flex gap-3">
                                <Button 
                                    className="flex-1 h-16 rounded-[1.5rem] text-base font-black tracking-tight gap-2 shadow-xl shadow-primary/20"
                                    onClick={() => handlePrint(selectedRx)}
                                >
                                    <Printer className="h-5 w-5" />
                                    Print Prescription
                                </Button>
                                <Button 
                                    variant="outline" 
                                    className="h-16 w-16 p-0 rounded-[1.5rem] border-slate-200"
                                    onClick={() => {
                                        // Simple browser download if URL exists, or toast feature coming soon
                                        toast({ title: "Feature Coming Soon", description: "Mobile sharing will be available in the next update." });
                                    }}
                                >
                                    <Download className="h-6 w-6 text-slate-600" />
                                </Button>
                            </div>
                        </div>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}
