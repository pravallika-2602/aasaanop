import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-footer text-footer-foreground">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Heart className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-primary-foreground font-bold text-lg">Aasaanop</span>
            </div>
            <p className="text-sm text-footer-foreground/70 leading-relaxed mb-4">
              Making healthcare accessible and affordable for everyone in Andhra Pradesh & Telangana.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" /><span className="text-footer-foreground/70">Hyderabad, Telangana, India</span></div>
              <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-primary shrink-0" /><a href="tel:+918008808080" className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">+91 800 880 8080</a></div>
              <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-primary shrink-0" /><a href="mailto:support@aasaanop.com" className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">support@aasaanop.com</a></div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-primary-foreground font-semibold text-sm mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Home", to: "/" },
                { label: "About Us", to: "/about" },
                { label: "Find Doctors", to: "/doctors" },
                { label: "Hospitals", to: "/hospitals" },
                { label: "Scans & Imaging", to: "/scans" },
                { label: "Lab Tests", to: "/labs" },
              ].map(({ label, to }) => (
                <li key={to}><Link to={to} className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>

          {/* For Patients */}
          <div>
            <h4 className="text-primary-foreground font-semibold text-sm mb-4">For Patients</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Login / Register", to: "/login" },
                { label: "My Bookings", to: "/bookings" },
                { label: "Medical Reports", to: "/reports" },
                { label: "Prescriptions", to: "/prescriptions" },
                { label: "Help & Support", to: "/support" },
              ].map(({ label, to }) => (
                <li key={to}><Link to={to} className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>

          {/* For Partners */}
          <div>
            <h4 className="text-primary-foreground font-semibold text-sm mb-4">For Partners</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Join as a Clinic", to: "/join" },
                { label: "Hospital Portal", to: "/hospital/login" },
              ].map(({ label, to }) => (
                <li key={to}><Link to={to} className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-primary-foreground font-semibold text-sm mb-4">Legal</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Terms & Conditions", to: "/terms" },
                { label: "Privacy Policy", to: "/privacy" },
                { label: "Refund & Cancellation", to: "/refund" },
                { label: "Medical Disclaimer", to: "/disclaimer" },
                { label: "Data Security", to: "/data-security" },
                { label: "Cookie Policy", to: "/cookies" },
              ].map(({ label, to }) => (
                <li key={to}><Link to={to} className="text-footer-foreground/70 hover:text-primary-foreground transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-footer-foreground/20 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-footer-foreground/50">
          <p>© {new Date().getFullYear()} Aasaanop. All rights reserved.</p>
          <p>Made with <Heart className="w-3 h-3 inline text-red-400 fill-red-400" /> for better healthcare</p>
        </div>
      </div>
    </footer>
  );
}
