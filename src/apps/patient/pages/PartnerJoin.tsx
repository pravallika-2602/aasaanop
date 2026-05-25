import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Stethoscope, Building2, ArrowRight, CheckCircle2, ShieldCheck, Zap, Globe, MessageSquare, Mail, Phone, Lock } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { supabase } from "@/lib/supabase/client";

type PartnerType = "doctor" | "clinic";

export default function PartnerJoin() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Create Auth User
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            role: "clinic",
            name: formData.name,
            phone: formData.phone,
          }
        }
      });

      if (authError) throw authError;

      setSuccess(true);
      toast({
        title: "Application Submitted! 🚀",
        description: "Our team will review your credentials and contact you shortly.",
      });
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AppLayout>
        <div className="min-h-[80vh] flex items-center justify-center px-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-card border border-border rounded-3xl p-8 text-center shadow-premium"
          >
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-3">Welcome to the Network!</h1>
            <p className="text-muted-foreground mb-8 text-balance">
              Your application as a Clinic has been received. Please check your email ({formData.email}) to verify your account.
            </p>
            <Button className="w-full h-12 rounded-2xl font-bold shadow-lg shadow-primary/20" onClick={() => window.location.href = "/"}>
              Return to Homepage
            </Button>
          </motion.div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: Branding/Copy */}
          <div className="space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider"
            >
              <Zap className="w-3 h-3 fill-primary" /> Partner with Aasaanop
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl md:text-6xl font-bold text-foreground tracking-tight leading-[1.1]"
            >
              Digitize Your <br />
              <span className="text-primary italic">Clinical Center.</span>
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-lg leading-relaxed"
            >
              Join the largest medical network in Andhra Pradesh & Telangana. Scale your clinic with our unified booking engine and digital toolkit.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="grid sm:grid-cols-2 gap-6 pt-4"
            >
              <FeatureItem icon={Globe} title="Marketplace Visibility" desc="Connect with thousands of patients searching for your expertise." />
              <FeatureItem icon={ShieldCheck} title="Verified Badge" desc="Build trust with our platform-certified blue tick verification." />
              <FeatureItem icon={MessageSquare} title="Unified Booking" desc="Manage appointments, walk-ins, and online consultations." />
              <FeatureItem icon={Zap} title="Instant Payouts" desc="Transparent commission model with real-time wallet tracking." />
            </motion.div>
          </div>

          {/* Right: Registration Form */}
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-primary/5 to-secondary/5 blur-3xl -z-10 rounded-full" />
            
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-card border border-border rounded-3xl p-8 shadow-premium"
            >
              <h2 className="text-xl font-bold text-foreground mb-6 text-center">Clinic / Diagnostic Registration</h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase ml-1">Clinic Name</label>
                    <Input 
                      placeholder="e.g. Vizag Diagnostics"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      required
                      className="h-11 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground uppercase ml-1">Contact Phone</label>
                    <Input 
                      placeholder="9876543210"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      required
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase ml-1">Professional Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="email"
                      placeholder="admin@yourclinic.com"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                      className="h-11 pl-10 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase ml-1">Secure Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      type="password"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      required
                      className="h-11 pl-10 rounded-xl font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase ml-1">Facility Address</label>
                  <Input 
                    placeholder="Full address in AP/Telangana"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 rounded-2xl font-bold text-base shadow-lg shadow-primary/20 mt-4 transition-all active:scale-[0.98]"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Processing...
                    </span>
                  ) : "Register Clinical Center"}
                </Button>
                
                <p className="text-[10px] text-center text-muted-foreground px-4">
                  By submitting, you agree to Aasaanop's Terms of Service and Professional Compliance Standards.
                </p>
              </form>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}


function FeatureItem({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="flex gap-4">
      <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <h4 className="text-sm font-bold text-foreground">{title}</h4>
        <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
