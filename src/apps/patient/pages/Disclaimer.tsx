import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function Disclaimer() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Medical Disclaimer</h1>
        <p className="text-sm text-muted-foreground mb-8">Aasaanop</p>
        <div className="space-y-6 text-foreground">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-amber-800 text-sm font-medium">⚠️ Important: Please read this disclaimer carefully before using Aasaanop.</p>
          </div>
          <section>
            <p className="text-muted-foreground leading-relaxed">Aasaanop is a technology platform that connects patients with independent doctors and clinics for appointment booking.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Aasaanop does not provide medical advice, diagnosis, prescription, or treatment of any kind.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">All medical consultations, opinions, prescriptions, and treatments are provided solely by the consulting doctor or clinic. The doctors available on the platform are independent medical practitioners and are not employees of Aasaanop.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">Aasaanop is not responsible for:</h2>
            <ul className="text-muted-foreground space-y-1">
              {[
                "Medical decisions taken by doctors",
                "Treatment outcomes",
                "Prescriptions issued",
                "Medical negligence",
                "Health complications after consultation",
              ].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
          </section>
          <section>
            <p className="text-muted-foreground leading-relaxed">Users are advised to consult a qualified healthcare professional for any medical condition. In case of medical emergency, please visit the nearest hospital immediately.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">By using this platform, you agree that Aasaanop is only an appointment facilitation service.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
