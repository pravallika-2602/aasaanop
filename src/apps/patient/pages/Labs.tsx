import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, FlaskConical, Star, ArrowLeft } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useCity } from "@/contexts/CityContext";

import { patientService } from "@/modules/patient/patient.service";

interface LabListing {
  id: string;
  name: string;
  address: string;
  rating: number | null;
}

export default function Labs() {
  const navigate = useNavigate();
  const [labs, setLabs] = useState<LabListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { selectedCity } = useCity();

  useEffect(() => {
      if (!selectedCity?.id) return;
    setLoading(true);
    patientService.getHospitals({
      cityId: selectedCity?.id,
      search,
      specialty: "Pathology"
    }).then(({ data }) => {
      setLabs((data as LabListing[]) || []);
      setLoading(false);
    });
  // }, [search, selectedCity]);
  }, [search, selectedCity?.id]);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-foreground mb-2">Lab Tests</h1>
        <p className="text-sm text-muted-foreground mb-4">Blood tests, urine tests, culture tests & more</p>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search labs..."
            className="w-full h-11 pl-9 pr-4 rounded-xl border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
        </div>
        {/* Popular tests */}
        <div className="grid grid-cols-2 gap-2 mb-6">
          {["Complete Blood Count", "Lipid Profile", "Blood Sugar (HbA1c)", "Thyroid Profile", "Liver Function Test", "Kidney Function Test"].map((test) => (
            <div key={test} className="flex items-center gap-2 p-3 bg-green-50 border border-green-100 rounded-xl">
              <FlaskConical className="w-4 h-4 text-green-600 shrink-0" />
              <span className="text-xs font-medium text-green-800">{test}</span>
            </div>
          ))}
        </div>
        {loading ? (
          <div className="flex flex-col gap-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}</div>
        ) : labs.length === 0 ? (
          <div className="text-center py-12 bg-card border border-dashed border-border rounded-2xl">
            <FlaskConical className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">No labs yet</p>
            <p className="text-xs text-muted-foreground mt-1">Lab centres will be listed here once added.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {labs.map((lab, i) => (
              <motion.div key={lab.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04 }}>
                <Link to={`/hospitals/${lab.id}`} className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all duration-200">
                  <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center shrink-0">
                    <FlaskConical className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground text-sm truncate">{lab.name}</h3>
                    <p className="text-xs text-muted-foreground truncate">{lab.address}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-xs font-medium">{lab.rating ?? "New"}</span>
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
