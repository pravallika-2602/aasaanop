import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function Terms() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Terms & Conditions</h1>
        <p className="text-sm text-muted-foreground mb-8">Aasaanop</p>
        <p className="text-muted-foreground leading-relaxed mb-6">By using Aasaanop, you agree to the following terms:</p>
        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-base font-semibold mb-2">1. Platform Nature</h2>
            <p className="text-muted-foreground leading-relaxed">Aasaanop is a <strong>technology platform only</strong> that connects patients with independent doctors and clinics. We do not provide medical advice, diagnosis, or treatment.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Doctors are solely responsible for consultation, prescription, and medical care.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">2. Appointment Booking</h2>
            <p className="text-muted-foreground leading-relaxed">Users can book appointments through the platform. Appointment timing is subject to doctor availability.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Aasaanop is not liable if a doctor reschedules, delays, or cancels an appointment.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">3. Payments</h2>
            <p className="text-muted-foreground leading-relaxed">Payments are collected online through secure third-party payment gateways (Razorpay).</p>
            <p className="text-muted-foreground leading-relaxed mt-2">Aasaanop collects payment on behalf of the doctor/clinic for facilitating the booking service.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">4. No Medical Liability</h2>
            <p className="text-muted-foreground leading-relaxed">Aasaanop shall <strong>not be responsible</strong> for:</p>
            <ul className="text-muted-foreground mt-2 space-y-1">
              {["Medical negligence", "Wrong diagnosis", "Treatment outcome", "Prescription issues"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">All medical responsibility lies with the consulting doctor.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">5. User Responsibilities</h2>
            <p className="text-muted-foreground leading-relaxed">Users must provide accurate information while booking. Fake bookings or misuse may lead to account blocking.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">6. Doctor Responsibilities</h2>
            <p className="text-muted-foreground leading-relaxed">Doctors listed on the platform confirm they are licensed practitioners and responsible for their services.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">7. Platform Rights</h2>
            <p className="text-muted-foreground leading-relaxed">We may suspend users or doctors for misuse, fraud, or policy violations.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">8. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">Aasaanop is not liable for indirect losses, health complications, or disputes between patient and doctor.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">9. Governing Law</h2>
            <p className="text-muted-foreground leading-relaxed">These terms shall be governed under the laws of India, specifically the jurisdiction of Telangana/Andhra Pradesh.</p>
          </section>
          <section className="pt-4 border-t">
            <h2 className="text-base font-semibold mb-2">Contact Us</h2>
            <p className="text-muted-foreground leading-relaxed italic text-xs">For legal or support inquiries: legal@aasaanop.com | support@aasaanop.com</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
