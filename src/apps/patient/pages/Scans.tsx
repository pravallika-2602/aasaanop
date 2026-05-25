import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Scan, Star, ArrowLeft } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useCity } from "@/contexts/CityContext";

import { patientService } from "@/modules/patient/patient.service";

interface ScanCenter {
  id: string;
  name: string;
  address: string;
  rating: number | null;
}

export default function Scans() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState<ScanCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { selectedCity } = useCity();

  useEffect(() => {
    setLoading(true);
    patientService.getHospitals({
      cityId: selectedCity?.id,
      search,
      specialty: "Radiology"
    }).then(({ data }) => {
      setHospitals((data as ScanCenter[]) || []);
      setLoading(false);
    });
  }, [search, selectedCity]);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-foreground mb-2">Scan Centres</h1>
        <p className="text-sm text-muted-foreground mb-4">MRI, CT Scan, X-Ray, Ultrasound & more</p>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search scan centres..."
            className="w-full h-11 pl-9 pr-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
        </div>
        {/* Scan types */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {["MRI Scan", "CT Scan", "X-Ray", "Ultrasound", "PET Scan", "DEXA Scan"].map((type) => (
            <div key={type} className="flex flex-col items-center gap-2 p-3 bg-amber-50 border border-amber-100 rounded-xl">
              <Scan className="w-5 h-5 text-amber-600" />
              <span className="text-xs font-medium text-amber-800 text-center">{type}</span>
            </div>
          ))}
        </div>
        {loading ? (
          <div className="flex flex-col gap-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : hospitals.length === 0 ? (
          <div className="text-center py-12 bg-card border border-dashed border-border rounded-2xl">
            <Scan className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">No scan centres yet</p>
            <p className="text-xs text-muted-foreground mt-1">Scan centres will be listed here once added.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {hospitals.map((h, i) => (
              <motion.div key={h.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04 }}>
                <Link to={`/hospitals/${h.id}`} className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                    <Scan className="w-6 h-6 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground text-sm truncate">{h.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">{h.address}</p>
                  </div>
                  <div className="flex items-center gap-1">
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
