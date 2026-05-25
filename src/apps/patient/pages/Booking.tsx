import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Calendar, User, Tag, CreditCard, CheckCircle2 } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { Button } from "@/shared/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/shared/hooks/use-toast";

import { bookingService } from "@/modules/booking/booking.service";

const STEPS = ["Date & Slot", "Details", "Coupon", "Payment", "Confirm"];

interface Slot { id: string; date: string; time: string; is_booked: boolean; is_locked: boolean; lock_expires_at: string | null; }

interface BookableEntity {
  id?: string;
  name: string;
  consultation_fee?: number;
  hospital_id?: string;
}

export default function Booking() {
  const { type, entityId } = useParams<{ type: string; entityId: string }>();
  const navigate = useNavigate();
  const { patient } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [entity, setEntity] = useState<BookableEntity | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookingRef, setBookingRef] = useState("");
  const [basePrice, setBasePrice] = useState(500);

  // Next 7 days
  const dates = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  }), []);

  const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

  useEffect(() => {
    if (!entityId) return;
    setLoading(true);
    const fetchEntity = async () => {
      try {
        if (type === "op") {
          const data = await bookingService.getDoctor(entityId);
          setEntity(data);
          if (data?.consultation_fee) setBasePrice(data.consultation_fee);
        } else {
          const data = await bookingService.getHospital(entityId);
          setEntity(data);
        }
      } catch (e: unknown) {
        toast({ title: "Error", description: "Failed to load details", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    void fetchEntity();
    if (!selectedDate) setSelectedDate(dates[0]);
  }, [entityId, type, selectedDate, dates, toast]);

  useEffect(() => {
    if (!entityId || !selectedDate) return;
    void bookingService.getAvailableSlots(entityId, selectedDate)
      .then(setSlots)
      .catch(() => toast({ title: "Error", description: "Failed to load slots", variant: "destructive" }));
  }, [entityId, selectedDate, toast]);

  const goStep = (s: number) => { setDirection(s > step ? 1 : -1); setStep(s); };

  const lockSlot = async (slot: Slot) => {
    setSelectedSlot(slot);
    return true;
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setLoading(true);
    try {
      const data = await bookingService.validateCoupon(couponCode);
      if (!data) { setCouponMsg("Invalid or expired coupon"); setCouponDiscount(0); return; }
      if (data.valid_until && new Date(data.valid_until) < new Date()) { setCouponMsg("Coupon expired"); setCouponDiscount(0); return; }
      if (data.max_uses && data.used_count >= data.max_uses) { setCouponMsg("Coupon limit reached"); setCouponDiscount(0); return; }
      const discount = data.discount_type === "percent" ? Math.round(basePrice * data.discount_value / 100) : data.discount_value;
      setCouponDiscount(discount);
      setCouponMsg(`✓ Saved ₹${discount}`);
    } catch {
      setCouponMsg("Error validating coupon");
    } finally {
      setLoading(false);
    }
  };

  const confirmBooking = async () => {
    if (!patient || !selectedSlot) return;
    setLoading(true);
    try {
      const data = await bookingService.createBooking({
        doctorId: type === "op" ? entityId : null,
        hospitalId: type === "op" ? entity?.hospital_id || entityId : entityId,
        type: type || "op",
        slotDate: selectedSlot.date,
        slotTime: selectedSlot.time,
        chiefComplaint,
        amount: Math.max(0, basePrice - couponDiscount),
      });

      setBookingRef(data.booking_id.slice(0, 8).toUpperCase());
      goStep(4);

      bookingService.sendBookingConfirmation(data.booking_id).catch(() => { });
    } catch (e: unknown) {
      toast({ title: "Booking failed", description: getErrorMessage(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const stepVariants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  const finalAmount = Math.max(0, basePrice - couponDiscount);

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <button onClick={() => step > 0 ? goStep(step - 1) : navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> {step > 0 ? "Back" : "Cancel"}
        </button>

        {entity && (
          <div className="mb-4 p-3 bg-primary/5 rounded-xl border border-primary/20">
            <p className="text-xs text-muted-foreground">Booking for</p>
            <p className="text-sm font-semibold text-foreground">{entity.name}</p>
          </div>
        )}

        {/* Step indicators */}
        {step < 4 && (
          <div className="flex items-center gap-1 mb-6">
            {STEPS.slice(0, 4).map((s, i) => (
              <div key={s} className="flex items-center gap-1 flex-1">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${i < step ? "bg-primary text-primary-foreground" : i === step ? "bg-primary text-primary-foreground ring-4 ring-primary/20" : "bg-muted text-muted-foreground"}`}>
                  {i < step ? <Check className="w-3 h-3" /> : i + 1}
                </div>
                {i < 3 && <div className={`flex-1 h-0.5 rounded transition-all ${i < step ? "bg-primary" : "bg-muted"}`} />}
              </div>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          {/* STEP 0: Date & Slot */}
          {step === 0 && (
            <motion.div key="s0" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: "easeOut" }} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Select Date & Time</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {dates.map((d) => {
                  const dt = new Date(d);
                  return (
                    <button key={d} onClick={() => { setSelectedDate(d); setSelectedSlot(null); }}
                      className={`shrink-0 flex flex-col items-center p-3 rounded-xl border min-w-[52px] transition-all ${selectedDate === d ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50"}`}>
                      <span className="text-[10px] font-medium opacity-75">{dt.toLocaleDateString("en", { weekday: "short" })}</span>
                      <span className="text-base font-bold">{dt.getDate()}</span>
                    </button>
                  );
                })}
              </div>
              {slots.length === 0 ? (
                <div className="text-center py-8 bg-muted/40 rounded-xl">
                  <Calendar className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No slots available for this date</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const isLocked = slot.is_locked && slot.lock_expires_at && new Date(slot.lock_expires_at) > new Date();
                    return (
                      <button key={slot.id} disabled={!!isLocked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2.5 rounded-xl border text-sm font-medium transition-all ${selectedSlot?.id === slot.id ? "border-primary bg-primary text-primary-foreground" : isLocked ? "border-border bg-muted text-muted-foreground opacity-50 cursor-not-allowed" : "border-border bg-card text-foreground hover:border-primary/50"}`}>
                        {slot.time.slice(0, 5)}
                      </button>
                    );
                  })}
                </div>
              )}
              <Button className="w-full" disabled={!selectedSlot} onClick={async () => { if (selectedSlot && await lockSlot(selectedSlot)) goStep(1); }}>
                Continue <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </motion.div>
          )}

          {/* STEP 1: Patient Details */}
          {step === 1 && (
            <motion.div key="s1" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: "easeOut" }} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Patient Details</h2>
              <div className="bg-card border border-border rounded-xl p-4 space-y-1">
                <p className="text-xs text-muted-foreground">Patient</p>
                <p className="font-semibold text-foreground">{patient?.name || "Not set"}</p>
                <p className="text-sm text-muted-foreground">+91 {patient?.phone}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Chief Complaint <span className="text-destructive">*</span></label>
                <textarea value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="Describe your symptoms or reason for visit (10–500 characters)"
                  rows={4}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none" />
                <p className={`text-xs mt-1 text-right ${chiefComplaint.length < 10 ? "text-muted-foreground" : chiefComplaint.length > 500 ? "text-destructive" : "text-green-600"}`}>
                  {chiefComplaint.length}/500
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Upload Reports <span className="text-muted-foreground text-xs font-normal">(optional, max 3 files, 5MB each)</span></label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple
                  onChange={(e) => {
                    const f = Array.from(e.target.files || []).slice(0, 3);
                    setFiles(f);
                  }}
                  className="w-full rounded-xl border border-dashed border-input bg-muted/40 px-4 py-3 text-sm text-muted-foreground file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary file:text-xs file:font-medium cursor-pointer"
                />
                {files.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {files.map((f, i) => <span key={i} className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-lg">{f.name}</span>)}
                  </div>
                )}
              </div>
              <Button className="w-full" disabled={chiefComplaint.length < 10 || chiefComplaint.length > 500} onClick={() => goStep(2)}>
                Continue <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </motion.div>
          )}

          {/* STEP 2: Coupon */}
          {step === 2 && (
            <motion.div key="s2" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: "easeOut" }} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Apply Coupon</h2>
              <div className="flex gap-2">
                <input type="text" value={couponCode} onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setCouponMsg(""); setCouponDiscount(0); }}
                  placeholder="Enter coupon code"
                  className="flex-1 h-11 px-4 rounded-xl border border-input bg-card text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
                <Button variant="outline" onClick={applyCoupon} disabled={loading || !couponCode}>Apply</Button>
              </div>
              {couponMsg && <p className={`text-sm font-medium ${couponMsg.startsWith("✓") ? "text-green-600" : "text-destructive"}`}>{couponMsg}</p>}
              <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Consultation fee</span><span>₹{basePrice}</span></div>
                {couponDiscount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount</span><span>-₹{couponDiscount}</span></div>}
                <div className="flex justify-between font-semibold text-foreground border-t border-border pt-2"><span>Total</span><span>₹{finalAmount}</span></div>
              </div>
              <Button className="w-full" onClick={() => goStep(3)}>Continue <ArrowRight className="w-4 h-4 ml-1" /></Button>
            </motion.div>
          )}

          {/* STEP 3: Payment */}
          {step === 3 && (
            <motion.div key="s3" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25, ease: "easeOut" }} className="space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Payment</h2>
              <div className="bg-card border border-border rounded-xl p-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground text-sm">Amount to pay</span>
                  <span className="text-2xl font-bold text-primary">₹{finalAmount}</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-4 bg-card border-2 border-primary rounded-xl cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">PhonePe / UPI</p>
                    <p className="text-xs text-muted-foreground">Pay via any UPI app</p>
                  </div>
                  <div className="ml-auto w-4 h-4 rounded-full bg-primary border-4 border-primary-foreground ring-2 ring-primary" />
                </div>
              </div>
              <div className="bg-green-50 rounded-xl p-3 border border-green-100 flex items-center justify-center gap-2">
                <p className="text-[10px] text-green-700 font-bold uppercase tracking-wider flex items-center gap-1">
                  🔒 Secure checkout by PhonePe
                </p>
              </div>
              <Button className="w-full" size="lg" onClick={confirmBooking} disabled={loading}>
                {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />Processing...</span> : `Confirm Booking • ₹${finalAmount}`}
              </Button>
            </motion.div>
          )}

          {/* STEP 4: Confirmation */}
          {step === 4 && (
            <motion.div key="s4" custom={direction} variants={stepVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.4, ease: "easeOut" }} className="text-center py-8">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
                className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </motion.div>
              <h2 className="text-xl font-bold text-foreground mb-2">Booking Confirmed!</h2>
              <p className="text-muted-foreground text-sm mb-4">Your appointment has been successfully booked.</p>
              <div className="bg-card border border-border rounded-2xl p-5 text-left mb-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Reference</span><span className="font-mono font-semibold text-foreground">{bookingRef}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Date</span><span className="font-medium">{selectedSlot?.date}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Time</span><span className="font-medium">{selectedSlot?.time?.slice(0, 5)}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Amount</span><span className="font-semibold text-primary">₹{finalAmount}</span></div>
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => navigate("/bookings")}>My Bookings</Button>
                <Button className="flex-1" onClick={() => navigate("/")}>Go Home</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout >
  );
}
