import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, ExternalLink } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { patientService } from "@/modules/patient/patient.service";

interface Prescription {
  id: string;
  file_path: string;
  uploaded_at: string;
}

export default function Prescriptions() {
  const { patient } = useAuth();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patient) return;
    patientService.getPrescriptions(patient.id).then(({ data }) => {
      setPrescriptions((data as Prescription[]) || []);
      setLoading(false);
    });
  }, [patient]);

  const handleView = async (p: Prescription) => {
    const { data } = await patientService.getPrescriptionUrl(p.file_path);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-2">Prescriptions</h1>
        <p className="text-sm text-muted-foreground mb-6">Prescriptions uploaded by your doctor after appointments.</p>

        {loading ? (
          <div className="flex flex-col gap-3">{[...Array(3)].map((_, i) => <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : prescriptions.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl">
            <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No prescriptions yet</p>
            <p className="text-sm text-muted-foreground mt-1">Your doctor's prescriptions will appear here after appointments.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {prescriptions.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }}>
                <div className="flex items-center gap-3 p-4 bg-card border border-border rounded-2xl shadow-card">
                  <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">Prescription</p>
                    <p className="text-xs text-muted-foreground">{new Date(p.uploaded_at).toLocaleDateString("en-IN")}</p>
                  </div>
                  <button onClick={() => handleView(p)} className="flex items-center gap-1 text-xs text-primary font-medium hover:underline">
                    View <ExternalLink className="w-3 h-3" />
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
