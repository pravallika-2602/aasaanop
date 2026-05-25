import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, Search, Building2, ShieldCheck, ArrowLeft, MapPin } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { Switch } from "@/shared/components/ui/switch";
import { Label } from "@/shared/components/ui/label";
import { useCity } from "@/contexts/CityContext";

interface Hospital {
  id: string; name: string; address: string; rating: number | null;
  specialties: string[]; images: string[]; city_id: string;
  accepts_aarogyasri: boolean;
  cities?: { name: string } | null;
}

import { patientService } from "@/modules/patient/patient.service";

export default function Hospitals() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [aarogyasriOnly, setAarogyasriOnly] = useState(false);
  const { selectedCity } = useCity();

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    patientService.getHospitals({
      cityId: selectedCity?.id,
      search: debouncedSearch,
      aarogyasriOnly
    }).then(({ data }) => {
      setHospitals((data as Hospital[]) || []);
      setLoading(false);
    });
  }, [debouncedSearch, aarogyasriOnly, selectedCity]);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-foreground mb-4">Hospitals</h1>
        <div className="flex gap-3 mb-6 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search hospitals..."
              className="w-full h-11 pl-9 pr-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
          </div>
          <div className="flex items-center gap-2 shrink-0 bg-card border border-border rounded-xl px-3 h-11">
            <Switch id="aarogyasri-toggle" checked={aarogyasriOnly} onCheckedChange={setAarogyasriOnly} />
            <Label htmlFor="aarogyasri-toggle" className="text-xs font-medium text-foreground cursor-pointer whitespace-nowrap">Aarogyasri</Label>
          </div>
        </div>
        {loading ? (
          <div className="flex flex-col gap-4">{[...Array(4)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : hospitals.length === 0 ? (
          <div className="text-center py-16"><Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground">No hospitals found.</p></div>
        ) : (
          <div className="flex flex-col gap-3">
            {hospitals.map((h, i) => (
              <motion.div key={h.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04 }}>
                <Link to={`/hospitals/${h.id}`} className="flex items-center gap-5 p-5 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all duration-200">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {h.images?.[0]
                      ? <img src={h.images[0]} alt={h.name} className="w-14 h-14 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      : <Building2 className="w-7 h-7 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-foreground text-sm truncate">{h.name}</h3>
                      {h.accepts_aarogyasri && (
                        <span className="inline-flex items-center gap-1 text-[10px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                          <ShieldCheck className="w-3 h-3" /> Aarogyasri
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" />{h.address}</span>
                      {h.cities?.name && <span className="ml-1.5 text-primary font-medium">• {h.cities.name}</span>}
                    </p>
                    {h.specialties?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {h.specialties.slice(0, 3).map((s) => <span key={s} className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{s}</span>)}
                        {h.specialties.length > 3 && <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">+{h.specialties.length - 3}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-medium">{h.rating ?? "New"}</span>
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
