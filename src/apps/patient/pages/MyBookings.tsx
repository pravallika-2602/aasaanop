import { useEffect, useState, type ComponentType } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock, Building2, Stethoscope, CheckCircle2, XCircle, AlertCircle, RefreshCw } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { useToast } from "@/shared/hooks/use-toast";

import { bookingService } from "@/modules/booking/booking.service";

type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

interface BookingItem {
  id: string;
  status: BookingStatus;
  type: string;
  slot_id: string;
  doctor_id: string | null;
  hospital_id: string;
  amount: number;
  cancellation_reason?: string | null;
  slots?: {
    date: string;
    time: string;
  } | null;
}

const STATUS_CONFIG: Record<BookingStatus, { label: string; icon: ComponentType<{ className?: string }>; color: string; bg: string }> = {
  pending: { label: "Pending", icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-50" },
  confirmed: { label: "Confirmed", icon: CheckCircle2, color: "text-primary", bg: "bg-primary/10" },
  completed: { label: "Completed", icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "text-destructive", bg: "bg-destructive/10" },
};

const CANCEL_REASONS = [
  "Schedule conflict",
  "Found another doctor/hospital",
  "Feeling better, no longer needed",
  "Doctor/slot not suitable",
  "Financial reasons",
  "Other",
];

interface Slot { id: string; date: string; time: string; is_booked: boolean; is_locked: boolean; lock_expires_at: string | null; locked_by_patient_id: string | null; }

export default function MyBookings() {
  const { patient } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  // Cancellation dialog state
  const [cancelBooking, setCancelBooking] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelOther, setCancelOther] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Reschedule dialog state
  const [rescheduleBooking, setRescheduleBooking] = useState<BookingItem | null>(null);
  const [rescheduleSlots, setRescheduleSlots] = useState<Slot[]>([]);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState<Slot | null>(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });

  useEffect(() => {
    if (!patient) return;
    setLoading(true);
    bookingService.getPatientBookings(patient.id)
      .then((data) => setBookings((data as BookingItem[]) || []))
      .finally(() => setLoading(false));
  }, [patient]);

  // Load slots when reschedule date changes
  useEffect(() => {
    if (!rescheduleBooking || !rescheduleDate) return;
    setSlotsLoading(true);
    setRescheduleSlot(null);
    const entityId = rescheduleBooking.doctor_id || rescheduleBooking.hospital_id;
    bookingService.getAvailableSlots(entityId, rescheduleDate)
      .then((data) => setRescheduleSlots((data as Slot[]) || []))
      .finally(() => setSlotsLoading(false));
  }, [rescheduleBooking, rescheduleDate]);

  const now = new Date().toISOString().split("T")[0];
  const upcoming = bookings.filter((b) => b.slots?.date >= now && b.status !== "cancelled" && b.status !== "completed");
  const past = bookings.filter((b) => b.slots?.date < now || b.status === "completed" || b.status === "cancelled");
  const displayed = tab === "upcoming" ? upcoming : past;

  const openCancelDialog = (booking: BookingItem) => {
    setCancelBooking(booking);
    setCancelReason("");
    setCancelOther("");
  };

  const openRescheduleDialog = (booking: BookingItem) => {
    setRescheduleBooking(booking);
    setRescheduleDate(dates[0]);
    setRescheduleSlot(null);
    setRescheduleSlots([]);
  };

  const handleCancel = async () => {
    if (!cancelReason) {
      toast({ title: "Select a reason", description: "Please choose a cancellation reason.", variant: "destructive" });
      return;
    }
    if (cancelReason === "Other" && !cancelOther.trim()) {
      toast({ title: "Provide details", description: "Please describe your reason.", variant: "destructive" });
      return;
    }
    setCancelling(true);
    const finalReason = cancelReason === "Other" ? cancelOther.trim() : cancelReason;
    const { error } = await bookingService.cancelBooking(cancelBooking.id, finalReason);
    setCancelling(false);
    if (error) {
      toast({ title: "Error", description: "Failed to cancel booking. Try again.", variant: "destructive" });
      return;
    }
    setBookings((prev) => prev.map((b) => b.id === cancelBooking.id ? { ...b, status: "cancelled", cancellation_reason: finalReason } : b));
    toast({ title: "Booking cancelled", description: "Your appointment has been cancelled." });
    setCancelBooking(null);
  };

  const handleReschedule = async () => {
    if (!rescheduleSlot || !patient) {
      toast({ title: "Select a slot", description: "Please pick a new time slot.", variant: "destructive" });
      return;
    }
    setRescheduling(true);

    // Lock the new slot
    const { error: lockErr } = await bookingService.lockSlot(rescheduleSlot.id, patient.id);

    if (lockErr) {
      setRescheduling(false);
      toast({ title: "Slot unavailable", description: "This slot was just taken. Please pick another.", variant: "destructive" });
      return;
    }

    // Release old slot
    await bookingService.releaseSlot(rescheduleBooking.slot_id);

    // Update booking with new slot
    const { error: bookErr } = await bookingService.updateBookingSlot(rescheduleBooking.id, rescheduleSlot.id);

    // Mark new slot as booked
    await bookingService.markSlotAsBooked(rescheduleSlot.id);

    setRescheduling(false);

    if (bookErr) {
      toast({ title: "Error", description: "Failed to reschedule. Try again.", variant: "destructive" });
      return;
    }

    setBookings((prev) => prev.map((b) => b.id === rescheduleBooking.id
      ? { ...b, slot_id: rescheduleSlot.id, slots: { date: rescheduleSlot.date, time: rescheduleSlot.time } }
      : b
    ));
    toast({ title: "Rescheduled!", description: `Appointment moved to ${rescheduleSlot.date} at ${rescheduleSlot.time.slice(0, 5)}.` });
    setRescheduleBooking(null);
  };

  const formatDate = (d: string) => {
    const date = new Date(d + "T00:00:00");
    return date.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-4">My Bookings</h1>
        <div className="flex gap-2 mb-6">
          {(["upcoming", "past"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize ${tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
              {t} {t === "upcoming" ? `(${upcoming.length})` : `(${past.length})`}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col gap-3">{[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No {tab} bookings</p>
            <p className="text-sm text-muted-foreground mt-1">{tab === "upcoming" ? "Book an appointment to get started." : "Your past appointments will appear here."}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {displayed.map((b, i) => {
              const status = (b.status || "pending") as BookingStatus;
              const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
              const Icon = cfg.icon;
              const canCancel = status === "pending" || status === "confirmed";
              const canReschedule = status === "pending" || status === "confirmed";
              return (
                <motion.div key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.04 }}>
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          {b.type === "op" ? <Stethoscope className="w-4 h-4 text-primary" /> : <Building2 className="w-4 h-4 text-primary" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground capitalize">{b.type === "op" ? "OP Consultation" : b.type}</p>
                          <p className="text-xs text-muted-foreground font-mono">{b.id.slice(0, 8).toUpperCase()}</p>
                        </div>
                      </div>
                      <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${cfg.bg} ${cfg.color}`}>
                        <Icon className="w-3 h-3" />{cfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{b.slots?.date}</div>
                      <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{b.slots?.time?.slice(0, 5)}</div>
                      <div className="ml-auto font-semibold text-primary text-sm">₹{b.amount}</div>
                    </div>
                    {b.cancellation_reason && status === "cancelled" && (
                      <p className="mt-2 text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
                        Reason: {b.cancellation_reason}
                      </p>
                    )}
                    {status === "completed" && (
                      <button onClick={() => navigate(`/review/${b.id}`)} className="mt-3 w-full text-xs text-primary font-medium border border-primary/20 bg-primary/5 py-2 rounded-xl hover:bg-primary/10 transition-colors">
                        Rate & Review
                      </button>
                    )}
                    {(canReschedule || canCancel) && (
                      <div className="flex gap-2 mt-3">
                        {canReschedule && (
                          <button onClick={() => openRescheduleDialog(b)} className="flex-1 flex items-center justify-center gap-1.5 text-xs text-primary font-medium border border-primary/20 bg-primary/5 py-2 rounded-xl hover:bg-primary/10 transition-colors">
                            <RefreshCw className="w-3 h-3" /> Reschedule
                          </button>
                        )}
                        {canCancel && (
                          <button onClick={() => openCancelDialog(b)} className="flex-1 text-xs text-destructive font-medium border border-destructive/20 bg-destructive/5 py-2 rounded-xl hover:bg-destructive/10 transition-colors">
                            Cancel
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancellation Dialog */}
      <Dialog open={!!cancelBooking} onOpenChange={(open) => { if (!open) setCancelBooking(null); }}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">Please tell us why you're cancelling this appointment.</p>

          <RadioGroup value={cancelReason} onValueChange={setCancelReason} className="gap-2 mt-1">
            {CANCEL_REASONS.map((r) => (
              <div key={r} className="flex items-center gap-3 border border-border rounded-xl px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors">
                <RadioGroupItem value={r} id={`reason-${r}`} />
                <Label htmlFor={`reason-${r}`} className="cursor-pointer text-sm font-normal">{r}</Label>
              </div>
            ))}
          </RadioGroup>

          {cancelReason === "Other" && (
            <Textarea
              placeholder="Please describe your reason..."
              value={cancelOther}
              onChange={(e) => setCancelOther(e.target.value)}
              className="mt-1 resize-none"
              rows={3}
            />
          )}

          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={() => setCancelBooking(null)} disabled={cancelling}>Keep Booking</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={cancelling || !cancelReason}>
              {cancelling ? <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />Cancelling...</span> : "Confirm Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reschedule Dialog */}
      <Dialog open={!!rescheduleBooking} onOpenChange={(open) => { if (!open) setRescheduleBooking(null); }}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground -mt-2">Pick a new date and time slot.</p>

          {/* Date picker */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 mt-1 no-scrollbar">
            {dates.map((d) => (
              <button key={d} onClick={() => setRescheduleDate(d)}
                className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border text-xs font-medium transition-all ${rescheduleDate === d ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/40"}`}>
                <span className="text-[10px] uppercase">{formatDate(d).split(",")[0]}</span>
                <span className="text-sm font-bold">{new Date(d + "T00:00:00").getDate()}</span>
                <span className="text-[10px]">{formatDate(d).split(" ").slice(-1)[0]}</span>
              </button>
            ))}
          </div>

          {/* Slots */}
          <div className="mt-1">
            {slotsLoading ? (
              <div className="grid grid-cols-3 gap-2">
                {[...Array(6)].map((_, i) => <div key={i} className="h-9 rounded-xl bg-muted animate-pulse" />)}
              </div>
            ) : rescheduleSlots.length === 0 ? (
              <p className="text-sm text-center text-muted-foreground py-4">No available slots on this date.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto">
                {rescheduleSlots.map((s) => {
                  const isLocked = s.is_locked && s.lock_expires_at && new Date(s.lock_expires_at) > new Date();
                  const disabled = isLocked && s.locked_by_patient_id !== patient?.id;
                  return (
                    <button key={s.id} disabled={!!disabled} onClick={() => setRescheduleSlot(s)}
                      className={`py-2 rounded-xl text-xs font-medium border transition-all ${rescheduleSlot?.id === s.id ? "bg-primary text-primary-foreground border-primary" : disabled ? "bg-muted/50 text-muted-foreground border-border opacity-50 cursor-not-allowed" : "border-border text-foreground hover:border-primary/40 hover:bg-muted/50"}`}>
                      {s.time.slice(0, 5)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={() => setRescheduleBooking(null)} disabled={rescheduling}>Cancel</Button>
            <Button onClick={handleReschedule} disabled={rescheduling || !rescheduleSlot}>
              {rescheduling ? <span className="flex items-center gap-2"><span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />Rescheduling...</span> : "Confirm Reschedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
