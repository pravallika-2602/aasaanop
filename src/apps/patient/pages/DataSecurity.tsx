import { ArrowLeft, Shield, Lock, Server, Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function DataSecurity() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Data Security</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: March 2025</p>

        {/* Security badges */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          {[
            { icon: Shield, label: "End-to-End Encrypted" },
            { icon: Lock, label: "Secure Authentication" },
            { icon: Server, label: "Secure Data Storage" },
            { icon: Eye, label: "Privacy by Design" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>

        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-base font-semibold mb-2">1. How We Protect Your Data</h2>
            <p className="text-muted-foreground leading-relaxed">All data transmitted between your device and our servers is encrypted using TLS 1.3. Your personal and medical information is stored in encrypted databases with strict access controls.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">2. Authentication Security</h2>
            <p className="text-muted-foreground leading-relaxed">We use OTP-based authentication, eliminating the need for passwords that can be stolen or guessed. Each session is secured with a unique, time-limited token stored in an HTTP-only cookie.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">3. Data Access Controls</h2>
            <p className="text-muted-foreground leading-relaxed">Row-level security policies ensure that each user can only access their own data. Internal staff access to patient data is strictly limited and logged for audit purposes.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">4. Infrastructure Security</h2>
            <p className="text-muted-foreground leading-relaxed">Our infrastructure is hosted on industry-leading cloud providers with SOC 2 Type II certification. Regular security audits and penetration tests are conducted to identify and address vulnerabilities.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">5. Data Retention</h2>
            <p className="text-muted-foreground leading-relaxed">Your data is retained for as long as your account is active or as required by law. You may request data deletion at any time by contacting support@aasaanop.com. Medical records are retained for 7 years as per Indian healthcare regulations.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">6. Reporting Security Issues</h2>
            <p className="text-muted-foreground leading-relaxed">If you discover a security vulnerability, please report it responsibly to security@aasaanop.com. We take all security reports seriously and will respond within 48 hours.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
