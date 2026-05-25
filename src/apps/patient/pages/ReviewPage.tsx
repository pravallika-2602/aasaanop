import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, ArrowLeft, CheckCircle2, Stethoscope, Building2 } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { patientService } from "@/modules/patient/patient.service";
import { bookingService } from "@/modules/booking/booking.service";

interface BookingDetails {
  id: string;
  status: string;
  doctor_id: string | null;
  hospital_id: string;
}

interface ReviewDoctor {
  id: string;
  name: string;
  specialty: string;
  image: string | null;
}

interface ReviewHospital {
  id: string;
  name: string;
  address: string;
}

interface ExistingReview {
  id: string;
  doctor_rating: number | null;
  hospital_rating: number | null;
  comment: string | null;
}

function StarRating({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            className="transition-transform hover:scale-110 active:scale-95"
          >
            <Star
              className={`w-9 h-9 transition-colors duration-100 ${star <= (hovered || value)
                  ? "text-amber-400 fill-amber-400"
                  : "text-muted stroke-muted-foreground/30"
                }`}
            />
          </button>
        ))}
        {value > 0 && (
          <span className="ml-2 text-sm font-semibold text-amber-500">
            {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][value]}
          </span>
        )}
      </div>
    </div>
  );
}

export default function ReviewPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { patient } = useAuth();
  const { toast } = useToast();

  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [doctor, setDoctor] = useState<ReviewDoctor | null>(null);
  const [hospital, setHospital] = useState<ReviewHospital | null>(null);
  const [existingReview, setExistingReview] = useState<ExistingReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [doctorRating, setDoctorRating] = useState(0);
  const [hospitalRating, setHospitalRating] = useState(0);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!bookingId || !patient) return;

    bookingService.getBookingById(bookingId, patient.id)
      .then(async ({ data: b, error }) => {
        if (error || !b) {
          toast({ title: "Booking not found", variant: "destructive" });
          navigate("/bookings");
          return;
        }
        if (b.status !== "completed") {
          toast({ title: "Not available", description: "Reviews can only be submitted for completed appointments.", variant: "destructive" });
          navigate("/bookings");
          return;
        }
        setBooking(b);

        // Fetch doctor and hospital in parallel
        const [docRes, hosRes, reviewRes] = await Promise.all([
          b.doctor_id ? patientService.getEntityDetails('doctor', b.doctor_id) : Promise.resolve({ data: null }),
          patientService.getEntityDetails('hospital', b.hospital_id),
          patientService.getExistingReview(bookingId, patient.id),
        ]);

        setDoctor((docRes.data as ReviewDoctor) || null);
        setHospital((hosRes.data as ReviewHospital) || null);
        if (reviewRes.data) {
          const existingData = reviewRes.data as ExistingReview;
          setExistingReview(existingData);
          setDoctorRating(existingData.doctor_rating || 0);
          setHospitalRating(existingData.hospital_rating || 0);
          setComment(existingData.comment || "");
        }
        setLoading(false);
      });
  }, [bookingId, navigate, patient, toast]);

  const handleSubmit = async () => {
    if (!booking || !patient || !bookingId) {
      return;
    }
    if (hospitalRating === 0) {
      toast({ title: "Rate the hospital", description: "Please provide a hospital rating.", variant: "destructive" });
      return;
    }
    if (doctor && doctorRating === 0) {
      toast({ title: "Rate the doctor", description: "Please provide a doctor rating.", variant: "destructive" });
      return;
    }
    setSubmitting(true);

    const reviewData = {
      id: existingReview?.id,
      booking_id: bookingId,
      patient_id: patient.id,
      hospital_id: booking.hospital_id,
      doctor_id: booking.doctor_id || null,
      hospital_rating: hospitalRating,
      doctor_rating: doctor ? doctorRating : null,
      comment: comment.trim() || null,
    };

    const { error } = await patientService.upsertReview(reviewData);

    setSubmitting(false);

    if (error) {
      toast({ title: "Submission failed", description: error.message, variant: "destructive" });
      return;
    }

    setSubmitted(true);
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto px-4 py-8 space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      </AppLayout>
    );
  }

  if (submitted) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4"
          >
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </motion.div>
          <h2 className="text-xl font-bold text-foreground mb-2">Thank you!</h2>
          <p className="text-muted-foreground text-sm mb-6">
            Your review helps others find great healthcare.
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate("/bookings")}>
              My Bookings
            </Button>
            <Button onClick={() => navigate("/")}>Go Home</Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <button
          onClick={() => navigate("/bookings")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Bookings
        </button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-foreground">Rate Your Experience</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {existingReview ? "Update your review" : "Share your feedback to help others"}
            </p>
          </div>

          {/* Booking summary */}
          <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
            <p className="text-xs text-muted-foreground mb-2">Appointment Summary</p>
            <div className="flex items-center gap-3">
              {doctor && (
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    {doctor.image ? (
                      <img src={doctor.image} alt={doctor.name} className="w-9 h-9 rounded-xl object-cover" />
                    ) : (
                      <Stethoscope className="w-4 h-4 text-primary" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{doctor.name}</p>
                    <p className="text-xs text-muted-foreground">{doctor.specialty}</p>
                  </div>
                </div>
              )}
              {hospital && (
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-violet-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{hospital.name}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-[120px]">{hospital.address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Hospital rating */}
          {hospital && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-card space-y-1">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-violet-100 flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-violet-600" />
                </div>
                <p className="font-semibold text-foreground text-sm">{hospital.name}</p>
              </div>
              <StarRating
                value={hospitalRating}
                onChange={setHospitalRating}
                label="How was your overall hospital experience?"
              />
            </div>
          )}

          {/* Doctor rating */}
          {doctor && (
            <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Stethoscope className="w-4 h-4 text-primary" />
                </div>
                <p className="font-semibold text-foreground text-sm">{doctor.name}</p>
              </div>
              <StarRating
                value={doctorRating}
                onChange={setDoctorRating}
                label="How was your consultation with the doctor?"
              />
            </div>
          )}

          {/* Comment */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-card">
            <label className="text-sm font-medium text-foreground block mb-2">
              Additional comments <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share more about your experience..."
              rows={3}
              maxLength={500}
              className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
            />
            <p className="text-xs text-muted-foreground text-right mt-1">{comment.length}/500</p>
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={handleSubmit}
            disabled={submitting || hospitalRating === 0 || (!!doctor && doctorRating === 0)}
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Submitting...
              </span>
            ) : existingReview ? (
              "Update Review"
            ) : (
              "Submit Review"
            )}
          </Button>
        </motion.div>
      </div>
    </AppLayout>
  );
}
