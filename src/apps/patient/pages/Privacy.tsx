import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";

export default function Privacy() {
  const navigate = useNavigate();
  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground mb-8">Last Updated: 10 February 2026</p>
        <p className="text-muted-foreground leading-relaxed mb-6">Aasaanop ("Company", "we", "our", or "Platform") operates an online healthcare discovery and appointment booking platform that enables users ("Patients") to search, connect with, and book appointments with independent medical practitioners ("Doctors/Clinics").</p>
        <p className="text-muted-foreground leading-relaxed mb-6">We are committed to protecting the privacy and personal data of our users in accordance with the Information Technology Act, 2000 and applicable Indian data protection laws.</p>
        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-base font-semibold mb-2">1. Information We Collect</h2>
            <h3 className="text-sm font-medium mt-3 mb-1 text-foreground">A. Personal Information (Patients)</h3>
            <ul className="text-muted-foreground space-y-1">
              {["Full name", "Mobile number", "Email address", "Age and gender (optional)", "City/location", "Appointment booking details", "Medical concerns or symptoms entered during booking"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <h3 className="text-sm font-medium mt-3 mb-1 text-foreground">B. Sensitive Personal Data</h3>
            <ul className="text-muted-foreground space-y-1">
              {["Health-related information voluntarily provided by the patient while booking an appointment", "Consultation requirements or medical notes shared by the user"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <h3 className="text-sm font-medium mt-3 mb-1 text-foreground">C. Doctor Information</h3>
            <ul className="text-muted-foreground space-y-1">
              {["Doctor name and qualifications", "Clinic address and availability", "Medical registration details (as provided by doctor)", "Bank/payment details for settlement (processed securely)"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <h3 className="text-sm font-medium mt-3 mb-1 text-foreground">D. Automatically Collected Information</h3>
            <ul className="text-muted-foreground space-y-1">
              {["IP address", "Device information", "Browser type", "Pages visited", "Date and time of visit", "Cookies and session data"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">2. Purpose of Data Collection</h2>
            <ul className="text-muted-foreground space-y-1">
              {["Scheduling and confirming appointments", "Connecting patients with doctors", "Sending booking confirmations, reminders, and notifications", "Customer support and dispute resolution", "Payment processing and invoice generation", "Improving platform services and user experience", "Preventing fraud and misuse"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">3. Payment Information</h2>
            <p className="text-muted-foreground leading-relaxed">All payments on Aasaanop are processed through secure third-party payment gateways such as <strong>Razorpay</strong>.</p>
            <p className="text-muted-foreground leading-relaxed mt-2">We <strong>do not store</strong>:</p>
            <ul className="text-muted-foreground space-y-1 mt-1">
              {["Debit/credit card numbers", "UPI PIN", "Net banking passwords"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">Payment data is handled directly by the payment gateway provider in compliance with RBI security standards.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">4. Sharing of Information</h2>
            <p className="text-muted-foreground leading-relaxed">We may share necessary information with:</p>
            <ul className="text-muted-foreground space-y-1 mt-1">
              {["The doctor/clinic with whom you book an appointment", "Payment gateway providers (e.g., Razorpay)", "SMS/communication providers for appointment notifications", "Hosting/cloud service providers", "Government or regulatory authorities when legally required"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">We do <strong>not sell or rent</strong> user personal data to advertisers or third parties.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">5. Data Security</h2>
            <ul className="text-muted-foreground space-y-1">
              {["HTTPS secure connection (SSL encryption)", "Restricted administrative access", "Password-protected systems", "Secure hosting infrastructure"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">However, no internet system is completely secure and we cannot guarantee absolute security.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">6. Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">Aasaanop uses cookies and similar technologies to:</p>
            <ul className="text-muted-foreground space-y-1 mt-1">
              {["Maintain login sessions", "Remember user preferences", "Improve website performance", "Analyze usage trends"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">Users may disable cookies through browser settings, but some services may not function properly.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">7. User Rights</h2>
            <ul className="text-muted-foreground space-y-1">
              {["Update or correct personal information", "Request account deletion", "Withdraw consent for data usage"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-2">Requests can be made by contacting us at the email below.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">8. Data Retention</h2>
            <p className="text-muted-foreground leading-relaxed">We retain user data only as long as necessary to:</p>
            <ul className="text-muted-foreground space-y-1 mt-1">
              {["Provide services", "Comply with legal obligations", "Resolve disputes and enforce policies"].map(item => (
                <li key={item} className="flex items-start gap-2"><span className="text-primary mt-1">•</span><span>{item}</span></li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">9. Children's Privacy</h2>
            <p className="text-muted-foreground leading-relaxed">Our services are intended for users above 18 years of age. Minors may use the platform only under supervision of a parent or guardian.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">10. Changes to This Policy</h2>
            <p className="text-muted-foreground leading-relaxed">We may update this Privacy Policy periodically. Updated versions will be posted on this page with a revised date.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-2">11. Contact Us</h2>
            <p className="text-muted-foreground leading-relaxed">
              Business Name: Aasaanop<br />
              Email: <a href="mailto:support@aasaanop.com" className="text-primary hover:underline">support@aasaanop.com</a><br />
              Location: Andhra Pradesh, India
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">For any privacy-related queries or complaints, please contact us using the above details.</p>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
