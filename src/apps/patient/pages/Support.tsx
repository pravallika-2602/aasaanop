import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, Plus, ChevronRight } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { supportService } from "@/modules/support/support.service";

const CATEGORIES = ["General", "Billing", "Appointment", "Report", "Other"];

interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: string;
}

export default function Support() {
  const { patient } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("General");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!patient) return;
    supportService.getTickets(patient.id).then(({ data }) => {
      setTickets((data as SupportTicket[]) || []);
      setLoading(false);
    });
  }, [patient]);

  const handleCreateTicket = async () => {
    if (!subject.trim() || !patient) return;
    setSubmitting(true);
    const { data, error } = await supportService.createTicket({
      patient_id: patient.id,
      subject,
      category,
      status: "open"
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    if (!data) {
      return;
    }
    setTickets((t) => [data as SupportTicket, ...t]);
    setCreating(false);
    setSubject("");
    navigate(`/support/${data.id}`);
  };

  const STATUS_COLORS: Record<string, string> = {
    open: "bg-primary/10 text-primary",
    in_progress: "bg-amber-100 text-amber-700",
    resolved: "bg-green-100 text-green-700",
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-foreground">Help & Support</h1>
          <Button size="sm" onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-1" />New Ticket</Button>
        </div>

        {creating && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4 mb-4 shadow-card space-y-3">
            <h2 className="font-semibold text-foreground">New Support Ticket</h2>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all">
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Briefly describe your issue..."
              className="w-full h-11 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setCreating(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handleCreateTicket} disabled={submitting || !subject.trim()}>{submitting ? "Creating..." : "Submit"}</Button>
            </div>
          </motion.div>
        )}

        {loading ? (
          <div className="flex flex-col gap-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-2xl">
            <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No tickets yet</p>
            <p className="text-sm text-muted-foreground mt-1">Raise a support ticket if you need help.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {tickets.map((t, i) => (
              <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.04 }}>
                <Link to={`/support/${t.id}`} className="flex items-center gap-3 p-4 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{t.subject}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{t.category}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[t.status] || "bg-muted text-muted-foreground"}`}>{t.status.replace("_", " ")}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
