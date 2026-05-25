import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Star, Clock, IndianRupee, Building2, Calendar } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { Button } from "@/shared/components/ui/button";
import { patientService } from "@/modules/patient/patient.service";

interface DoctorDetails {
  id: string;
  name: string;
  specialty: string;
  rating: number | null;
  experience_years: number;
  consultation_fee: number;
  image: string | null;
  bio: string | null;
  hospital_id: string;
}

interface HospitalSummary {
  id: string;
  name: string;
  address: string;
}

interface DoctorReview {
  id: string;
  doctor_rating: number | null;
  comment: string | null;
}

function doctorAvatar(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0ea5e9&color=fff&size=128`;
}

export default function DoctorProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<DoctorDetails | null>(null);
  const [hospital, setHospital] = useState<HospitalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<DoctorReview[]>([]);

  useEffect(() => {
    if (!id) return;
    patientService.getEntityDetails('doctor', id).then(({ data }) => {
      if (data) {
        const doctorData = data as DoctorDetails;
        setDoctor(doctorData);
        patientService.getEntityDetails('hospital', doctorData.hospital_id).then(({ data: h }) => setHospital((h as HospitalSummary) || null));
      }
      setLoading(false);
    });
    patientService.getReviews(id).then(({ data }) => setReviews((data as DoctorReview[]) || []));
  }, [id]);

  if (loading) return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="h-48 rounded-2xl bg-muted animate-pulse mb-4" />
        <div className="h-6 rounded-lg bg-muted animate-pulse mb-2 w-1/2" />
        <div className="h-4 rounded-lg bg-muted animate-pulse w-1/3" />
      </div>
    </AppLayout>
  );

  if (!doctor) return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Doctor not found.</p>
        <Button className="mt-4" onClick={() => navigate("/doctors")}>Back to Doctors</Button>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-32">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {/* Doctor card */}
          <div className="bg-card border border-border rounded-2xl p-6 mb-4 shadow-card">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0">
                <img
                  src={doctor.image || doctorAvatar(doctor.name)}
                  alt={doctor.name}
                  className="w-20 h-20 object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = doctorAvatar(doctor.name); }}
                />
              </div>
              <div className="flex-1">
                <h1 className="text-xl font-bold text-foreground">{doctor.name}</h1>
                <p className="text-primary font-medium text-sm mt-0.5">{doctor.specialty}</p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /><span className="text-sm font-medium">{doctor.rating ?? "New"}</span></div>
                  <div className="flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" /><span className="text-sm">{doctor.experience_years}y exp</span></div>
                </div>
              </div>
            </div>

            {doctor.bio && <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{doctor.bio}</p>}

            {hospital && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <div>
                  <p className="text-xs text-muted-foreground">Consultation Fee</p>
                  <div className="flex items-center gap-1 text-primary font-bold text-lg"><IndianRupee className="w-4 h-4" />{doctor.consultation_fee}</div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Hospital</p>
                  <p className="text-sm font-medium text-foreground">{hospital.name}</p>
                </div>
              </div>
            )}
          </div>

          {/* Hospital card */}
          {hospital && (
            <div className="bg-card border border-border rounded-2xl p-4 mb-4 shadow-card hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/hospitals/${hospital.id}`)}>
              <div className="flex items-center gap-3 cursor-pointer">
                <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-violet-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-muted-foreground">Works at</p>
                  <p className="text-sm font-semibold text-foreground truncate">{hospital.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{hospital.address}</p>
                </div>
              </div>
            </div>
          )}

          {/* Reviews */}
          <div>
            <h2 className="text-base font-semibold text-foreground mb-3">Patient Reviews</h2>
            {reviews.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="flex items-center gap-1 justify-center mb-2">
                  {[...Array(5)].map((_, j) => <Star key={j} className="w-4 h-4 text-muted" />)}
                </div>
                <p className="text-sm text-muted-foreground">No reviews yet. Be the first to review!</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {reviews.map((r) => (
                  <div key={r.id} className="bg-card border border-border rounded-xl p-4">
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, j) => <Star key={j} className={`w-3.5 h-3.5 ${j < (r.doctor_rating || 0) ? "text-amber-400 fill-amber-400" : "text-muted"}`} />)}
                    </div>
                    {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Sticky Book Button */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur border-t border-border px-4 py-3 safe-area-pb">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">Consultation Fee</p>
            <div className="flex items-center gap-0.5 text-primary font-bold text-xl"><IndianRupee className="w-4 h-4" />{doctor.consultation_fee}</div>
          </div>
          <Button size="lg" className="flex-1 max-w-xs" onClick={() => navigate(`/book/op/${id}`)}>
            <Calendar className="w-4 h-4 mr-2" /> Book Appointment
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
