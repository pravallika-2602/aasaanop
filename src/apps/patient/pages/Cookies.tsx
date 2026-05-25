import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function Cookies() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Cookie Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: March 2025</p>
        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-base font-semibold mb-2">1. What Are Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">Cookies are small text files stored on your device when you visit our platform. They help us remember your preferences, keep you logged in, and understand how you use Aasaanop.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">2. Types of Cookies We Use</h2>
            <div className="space-y-3">
              {[
                { name: "Essential Cookies", desc: "Required for the platform to function. These include your authentication session cookie. You cannot opt out of these." },
                { name: "Analytics Cookies", desc: "Help us understand how users interact with Aasaanop, so we can improve the experience. Data is anonymised." },
                { name: "Preference Cookies", desc: "Remember your settings such as selected city and display preferences." },
              ].map(({ name, desc }) => (
                <div key={name} className="bg-muted/50 rounded-xl p-4">
                  <p className="font-medium text-foreground text-sm mb-1">{name}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">3. Session Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">Our authentication uses a secure, HTTP-only session cookie that is never accessible to JavaScript. This protects your session from XSS attacks. The session cookie expires when you log out or after 7 days of inactivity.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">4. Managing Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">You can control non-essential cookies through your browser settings. Note that disabling essential cookies will prevent you from logging in to Aasaanop. Most browsers allow you to view, delete, and block cookies from specific websites.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">5. Third-Party Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">We may use third-party services for analytics. These services may set their own cookies governed by their respective privacy policies. We do not allow third-party advertising cookies on Aasaanop.</p>
          </section>
          <section>
            <h2 className="text-base font-semibold mb-2">6. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">For questions about our cookie usage, contact privacy@aasaanop.com.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
