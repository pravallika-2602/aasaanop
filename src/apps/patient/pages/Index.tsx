import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, Star, ArrowRight, Building2, MapPin, Navigation, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "@/shared/components/layout/AppLayout";
import ServiceCard from "@/shared/components/home/ServiceCard";
import { Button } from "@/shared/components/ui/button";
import { useQuery, keepPreviousData } from "@tanstack/react-query";

interface Doctor {
  id: string; name: string; specialty: string; rating: number | null;
  consultation_fee: number; experience_years: number; image: string | null;
  hospital_name?: string | null;
  hospital_id?: string;
  city_id?: string;
}
interface Hospital {
  id: string;
  name: string;
  address: string;
  city_id: string;
  rating: number | null;
  specialties: string[];
  images: string[];
  cities?: { name: string } | null;
}

interface FeaturedDoctorRow extends Doctor {
  hospitals?: {
    name: string;
    city_id: string;
  } | null;
}

function doctorAvatar(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=128`;
}

const SPECIALITIES = [
  { name: "General Physician", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=200&q=80" },
  { name: "Cardiologist", image: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=200&q=80" },
  { name: "Orthopedic", image: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=200&q=80" },
  { name: "Dermatologist", image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?w=200&q=80" },
  { name: "Gynecologist", image: "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=200&q=80" },
  { name: "Pediatrician", image: "https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?w=200&q=80" },
  { name: "Neurologist", image: "https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=200&q=80" },
  { name: "ENT", image: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=200&q=80" },
];

import { patientService } from "@/modules/patient/patient.service";
import { useCity } from "@/contexts/CityContext";

export default function Index() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const { selectedCity, detectLiveLocation, detecting } = useCity();
  const cityId = selectedCity?.id;

  const { data: featuredDoctors = [], isLoading: isLoadingDoctors } = useQuery({
    queryKey: ['featured-doctors', cityId],
    queryFn: async () => {
      const { data } = await patientService.getFeaturedDoctors(4);
      if (!data) return [];
      const typedDoctors = (data as FeaturedDoctorRow[]) || [];
      let filtered = typedDoctors.map((d) => ({ ...d, hospital_name: d.hospitals?.name ?? null }));
      if (cityId) filtered = filtered.filter((d) => d.hospitals?.city_id === cityId || d.city_id === cityId);
      return filtered;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    placeholderData: keepPreviousData,
  });

  const { data: featuredHospitals = [], isLoading: isLoadingHospitals } = useQuery({
    queryKey: ['featured-hospitals', cityId],
    queryFn: async () => {
      const { data } = await patientService.getFeaturedHospitals(3);
      if (!data) return [];
      let filtered = (data as unknown) as Hospital[];
      if (cityId) filtered = filtered.filter(h => h.city_id === cityId);
      return filtered;
    },
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <AppLayout>
      {/* Search bar */}
      <section className="px-4 pt-5 pb-2 max-w-6xl mx-auto">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctors, specialties..."
              className="w-full h-11 pl-9 pr-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-primary transition-all"
            />
          </div>
          <Button type="submit" size="icon" className="h-11 w-11 rounded-xl shrink-0">
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        {/* Location context banner */}
        <div className="mt-2 flex items-center justify-between">
          {selectedCity ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Showing results near <span className="font-semibold text-foreground">{selectedCity.name}</span>
                {selectedCity.state_name && <span className="text-muted-foreground">, {selectedCity.state_name}</span>}
              </span>
            </div>
          ) : detecting ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              <span>Detecting your location…</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>No location selected</span>
            </div>
          )}
          <button
            onClick={() => detectLiveLocation()}
            disabled={detecting}
            className="flex items-center gap-1 text-xs text-primary font-medium hover:underline disabled:opacity-50"
          >
            {detecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Navigation className="w-3 h-3" />}
            {detecting ? "Detecting…" : "Detect"}
          </button>
        </div>
      </section>

      {/* Services */}
      <section className="px-4 pb-6 max-w-6xl mx-auto">
        <h2 className="text-base font-semibold text-foreground mb-4">Our Services</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <ServiceCard title="Doctors" description="Find the care you need" to="/doctors" image="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&q=80" delay={0} />
          <ServiceCard title="Hospitals" description="Find hospitals near you" to="/hospitals" image="https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=400&q=80" delay={0.05} />
          <ServiceCard title="Lab Tests" description="Blood, Urine & more" to="/labs" image="https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=400&q=80" delay={0.1} />
          <ServiceCard title="Scans" description="X-Ray, MRI, CT & more" to="/scans" image="https://images.unsplash.com/photo-1516069677018-378515003435?w=400&q=80" delay={0.15} />
        </div>
      </section>

      {/* Explore Specialities */}
      <section className="px-4 pb-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">Explore Specialities</h2>
          <Link to="/specialities" className="text-sm text-primary font-medium hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
        </div>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
          {SPECIALITIES.map((sp, i) => (
            <motion.button
              key={sp.name}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              onClick={() => navigate(`/doctors?specialty=${encodeURIComponent(sp.name)}`)}
              className="relative aspect-square rounded-2xl overflow-hidden w-full text-left shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200"
            >
              <img src={sp.image} alt={sp.name} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-2">
                <p className="text-[10px] font-bold text-white leading-tight">{sp.name}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>      {/* Top Doctors */}
      {isLoadingDoctors ? (
        <section className="px-4 pb-6 max-w-6xl mx-auto space-y-3">
          <div className="h-6 w-32 bg-muted animate-pulse rounded" />
          <div className="h-24 w-full bg-muted animate-pulse rounded-2xl" />
          <div className="h-24 w-full bg-muted animate-pulse rounded-2xl" />
        </section>
      ) : featuredDoctors.length > 0 && (
        <section className="px-4 pb-6 max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground">
              Top Doctors
              {selectedCity && <span className="ml-1.5 text-xs font-normal text-primary">near {selectedCity.name}</span>}
            </h2>
            <Link to="/doctors" className="text-sm text-primary font-medium hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="flex flex-col gap-3">
            {featuredDoctors.map((doc, i) => (
              <motion.div key={doc.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.06 }}>
                <Link to={`/doctors/${doc.id}`} className="block bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all duration-200 overflow-hidden">
                  {/* Top row */}
                  <div className="flex items-start gap-3 p-4 pb-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-primary/10 shrink-0">
                      <img
                        src={doc.image || doctorAvatar(doc.name)}
                        alt={doc.name}
                        className="w-14 h-14 object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = doctorAvatar(doc.name); }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-foreground text-sm leading-tight">{doc.name}</h3>
                        <div className="flex items-center gap-1 shrink-0">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-xs font-semibold text-foreground">{doc.rating ?? "New"}</span>
                        </div>
                      </div>
                      <p className="text-xs text-primary font-medium mt-0.5">{doc.specialty}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          {doc.experience_years} yrs
                        </span>
                        {doc.hospital_name && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{doc.hospital_name}</span>
                          </span>
                        )}
                      </div>
                      {doc.hospital_name && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Available at: <span className="text-primary font-medium">{doc.hospital_name}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Bottom row */}
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-muted/30">
                    <span className="text-sm font-semibold text-foreground">From ₹{doc.consultation_fee}</span>
                    <span className="text-xs font-semibold bg-primary text-primary-foreground px-3 py-1.5 rounded-xl">Book Now</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}
 
      {/* Top Hospitals */}
      {isLoadingHospitals ? (
        <section className="px-4 pb-6 max-w-6xl mx-auto space-y-3">
          <div className="h-6 w-32 bg-muted animate-pulse rounded" />
          <div className="h-20 w-full bg-muted animate-pulse rounded-2xl" />
        </section>
      ) : featuredHospitals.length > 0 && (
        <section className="px-4 pb-6 max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground">
              Top Hospitals
              {selectedCity && <span className="ml-1.5 text-xs font-normal text-primary">near {selectedCity.name}</span>}
            </h2>
            <Link to="/hospitals" className="text-sm text-primary font-medium hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="flex flex-col gap-3">
            {featuredHospitals.map((h, i) => (
              <motion.div key={h.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: i * 0.06 }}>
                <Link to={`/hospitals/${h.id}`} className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {h.images?.[0]
                      ? <img src={h.images[0]} alt={h.name} className="w-12 h-12 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      : <Building2 className="w-6 h-6 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground text-sm truncate">{h.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{h.address}</span>
                      {h.cities?.name && <span className="ml-1 text-primary font-medium">• {h.cities.name}</span>}
                    </p>
                    {h.specialties?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {h.specialties.slice(0, 3).map((s) => <span key={s} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{s}</span>)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0"><Star className="w-3 h-3 text-amber-400 fill-amber-400" /><span className="text-xs font-medium">{h.rating ?? "New"}</span></div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}
 
      {!isLoadingDoctors && !isLoadingHospitals && featuredDoctors.length === 0 && featuredHospitals.length === 0 && (
        <section className="px-4 pb-8 max-w-6xl mx-auto">
          <div className="bg-card border border-dashed border-border rounded-2xl p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-7 h-7 text-primary" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">No providers yet</h3>
            <p className="text-sm text-muted-foreground">Healthcare providers will appear here once added by admin.</p>
          </div>
        </section>
      )}
    </AppLayout>
  );
}
