import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function Refund() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Refund & Cancellation Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">Aasaanop</p>
        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-base font-semibold mb-2">Appointment Cancellation</h2>
            <p className="text-muted-foreground leading-relaxed">Users may cancel an appointment at least <strong>4 hours before</strong> the scheduled time.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">Refund Eligibility</h2>
            <ul className="text-muted-foreground space-y-1">
              {[
                "If cancelled before allowed time → refund processed",
                "If doctor cancels → full refund",
                "If patient does not attend (no-show) → no refund",
              ].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">Refund Method</h2>
            <p className="text-muted-foreground leading-relaxed">Refunds will be credited to the original payment method within <strong>5–7 business days</strong>.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">Service Fee</h2>
            <p className="text-muted-foreground leading-relaxed">Platform convenience/service fee (if any) is non-refundable.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">Contact for Refund Support</h2>
            <p className="text-muted-foreground leading-relaxed">Email: <a href="mailto:support@aasaanop.com" className="text-primary hover:underline">support@aasaanop.com</a></p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
