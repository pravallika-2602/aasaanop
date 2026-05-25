import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, Trash2, Plus } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";

import { patientService } from "@/modules/patient/patient.service";

interface MedicalReport {
  id: string;
  file_name: string;
  file_path: string;
  uploaded_at: string;
}

export default function MedicalReports() {
  const { patient } = useAuth();
  const { toast } = useToast();
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchReports = useCallback(async () => {
    if (!patient) return;
    const { data } = await patientService.getMedicalReports(patient.id);
    setReports((data as MedicalReport[]) || []);
    setLoading(false);
  }, [patient]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (!patient || files.length === 0) return;
    setUploading(true);
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: `${file.name} too large`, description: "Max 5MB per file", variant: "destructive" });
        continue;
      }
      const { error } = await patientService.uploadMedicalReport(patient.id, file);
      if (error) {
        toast({ title: "Upload failed", description: error.message, variant: "destructive" });
        continue;
      }
    }
    setUploading(false);
    fetchReports();
    toast({ title: "Reports uploaded!" });
  };

  const handleDelete = async (report: MedicalReport) => {
    const { error } = await patientService.deleteMedicalReport(report.id, report.file_path);
    if (!error) {
      setReports((r) => r.filter((x) => x.id !== report.id));
      toast({ title: "Report deleted" });
    }
  };

  const viewReport = async (report: MedicalReport) => {
    const { data } = await patientService.getMedicalReportUrl(report.file_path);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-foreground">Medical Reports</h1>
          <label className="cursor-pointer">
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple className="hidden" onChange={handleUpload} />
            <div className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">
              {uploading ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Plus className="w-4 h-4" />}
              Upload
            </div>
          </label>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Upload up to 3 files at a time. Accepted: PDF, JPG, PNG. Max 5MB each.</p>

        {loading ? (
          <div className="flex flex-col gap-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : reports.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No reports yet</p>
            <p className="text-sm text-muted-foreground mt-1">Upload your medical reports to keep them safe.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {reports.map((r, i) => (
              <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}>
                <div className="flex items-center gap-3 p-4 bg-card border border-border rounded-2xl shadow-card">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{r.file_name}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.uploaded_at).toLocaleDateString("en-IN")}</p>
                  </div>
                  <button onClick={() => viewReport(r)} className="text-xs text-primary font-medium hover:underline">View</button>
                  <button onClick={() => handleDelete(r)} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
