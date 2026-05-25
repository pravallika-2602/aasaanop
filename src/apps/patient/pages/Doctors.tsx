import { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, Search, Stethoscope, Clock, IndianRupee, ArrowLeft } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useCity } from "@/contexts/CityContext";
import { patientService } from "@/modules/patient/patient.service";

interface Doctor {
  id: string; name: string; specialty: string; rating: number | null;
  consultation_fee: number; experience_years: number; image: string | null;
  hospital_id: string; bio: string | null;
}

const SPECIALTIES = ["All", "General Physician", "Cardiologist", "Orthopedic", "Dermatologist", "Gynecologist", "Pediatrician", "Neurologist", "ENT", "Ophthalmologist", "Psychiatrist", "Dentist", "Urologist", "Gastroenterologist", "Endocrinologist", "Pulmonologist", "Oncologist"];

export default function Doctors() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(params.get("q") || "");
  const specialtyParam = params.get("specialty") || "";
  const [specialty, setSpecialty] = useState(specialtyParam && SPECIALTIES.includes(specialtyParam) ? specialtyParam : "All");
  const { selectedCity } = useCity();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    patientService.getDoctors({
      cityId: selectedCity?.id,
      specialty,
      search: debouncedSearch
    }).then(({ data }) => {
      setDoctors((data as Doctor[]) || []);
      setLoading(false);
    });
  }, [debouncedSearch, specialty, selectedCity]);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-foreground mb-4">Find Doctors</h1>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors by name..."
            className="w-full h-11 pl-9 pr-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
          />
        </div>

        {/* Specialty filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide md:flex-wrap md:overflow-x-visible">
          {SPECIALTIES.map((s) => (
            <button key={s} onClick={() => setSpecialty(s)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${specialty === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : doctors.length === 0 ? (
          <div className="text-center py-16">
            <Stethoscope className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No doctors found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map((doc, i) => (
              <motion.div key={doc.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04 }}>
                <Link to={`/doctors/${doc.id}`} className="block p-5 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-primary/10 flex items-center justify-center shrink-0">
                      <img
                        src={doc.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.name)}&background=random&color=fff&size=128`}
                        alt={doc.name}
                        className="w-14 h-14 object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.name)}&background=random&color=fff&size=128`; }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground text-sm truncate">{doc.name}</h3>
                      <p className="text-xs text-primary font-medium">{doc.specialty}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span className="text-xs">{doc.rating ?? "New"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{doc.experience_years}y exp</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                    <div className="flex items-center gap-1 text-primary font-semibold text-sm">
                      <IndianRupee className="w-3.5 h-3.5" />{doc.consultation_fee}
                    </div>
                    <span className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-medium">Book Now</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
