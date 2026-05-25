import { ArrowLeft, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function AboutUs() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {/* Hero */}
        <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-6 mb-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">About Aasaanop</h1>
        </div>

        <div className="space-y-6 text-foreground">
          <section>
            <p className="text-muted-foreground leading-relaxed">Aasaanop is an online healthcare appointment booking platform that helps patients connect with nearby doctors and clinics.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Our platform allows patients to search doctors by location and specialty and schedule appointments conveniently through our website. Aasaanop acts only as a facilitator between patients and independent medical practitioners.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">We do not provide medical consultation or treatment. All medical advice, diagnosis, and treatment are provided directly by the respective doctor or clinic.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Our goal is to simplify the appointment booking process and reduce waiting time for patients.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
