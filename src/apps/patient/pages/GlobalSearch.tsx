import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search,
    ArrowLeft,
    Stethoscope,
    Building2,
    FlaskConical,
    Scan,
    Star,
    MapPin,
    ArrowRight
} from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useCity } from "@/contexts/CityContext";
import { patientService } from "@/modules/patient/patient.service";

interface SearchResult {
    id: string;
    type: 'doctor' | 'hospital' | 'lab' | 'scan';
    title: string;
    subtitle: string;
    rating?: number;
    price?: number;
    image?: string;
    location?: string;
    link: string;
}

interface ServiceSearchRow {
    id: string;
    name: string;
    service_type: 'scan' | 'lab';
    price?: number;
    hospitals?: {
        name?: string;
        address?: string;
    } | null;
}

export default function GlobalSearch() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const { selectedCity } = useCity();
    const [query, setQuery] = useState(params.get("q") || "");
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);

    const performSearch = useCallback(async (searchTerm: string) => {
        if (searchTerm.length < 2) {
            setResults([]);
            return;
        }
        setLoading(true);

        try {
            const [docRes, hospRes, servRes] = await patientService.globalSearch(searchTerm, selectedCity?.id);

            const doctors = docRes.data;
            const hospitals = hospRes.data;
            const services = servRes.data;

            const combined: SearchResult[] = [
                ...(doctors?.map(d => ({
                    id: d.id,
                    type: 'doctor' as const,
                    title: d.name,
                    subtitle: d.specialty,
                    rating: d.rating || 0,
                    image: d.image,
                    link: `/doctors/${d.id}`
                })) || []),
                ...(hospitals?.map(h => ({
                    id: h.id,
                    type: 'hospital' as const,
                    title: h.name,
                    subtitle: 'Multi-specialty Hospital',
                    location: h.address,
                    rating: h.rating || 0,
                    link: `/hospitals/${h.id}`
                })) || []),
                ...(services?.map((s: ServiceSearchRow) => ({
                    id: s.id,
                    type: s.service_type === 'scan' ? 'scan' : 'lab',
                    title: s.name,
                    subtitle: s.hospitals?.name || 'Facility',
                    price: s.price,
                    location: s.hospitals?.address,
                    link: (s.service_type === 'scan' ? `/scans?q=${s.name}` : `/labs?q=${s.name}`)
                })) || [])
            ];

            setResults(combined);
        } catch (error) {
            console.error("Search failed:", error);
        } finally {
            setLoading(false);
        }
    }, [selectedCity?.id]);

    useEffect(() => {
        const timer = setTimeout(() => {
            performSearch(query);
        }, 300);
        return () => clearTimeout(timer);
    }, [query, performSearch]);

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'doctor': return <Stethoscope className="w-4 h-4 text-primary" />;
            case 'hospital': return <Building2 className="w-4 h-4 text-blue-500" />;
            case 'lab': return <FlaskConical className="w-4 h-4 text-green-500" />;
            case 'scan': return <Scan className="w-4 h-4 text-primary" />;
            default: return <Search className="w-4 h-4" />;
        }
    };

    return (
        <AppLayout>
            <div className="max-w-3xl mx-auto px-4 py-8">
                <div className="flex items-center gap-4 mb-8">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </button>
                    <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <input
                            autoFocus
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search doctors, labs, scans or hospitals..."
                            className="w-full h-14 pl-12 pr-4 rounded-2xl border-2 border-slate-100 bg-white text-lg focus:outline-none focus:border-primary/30 transition-all shadow-sm"
                        />
                    </div>
                </div>

                <div className="space-y-6">
                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-20 rounded-2xl bg-slate-50 animate-pulse" />
                            ))}
                        </div>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            {results.length > 0 ? (
                                <div className="space-y-2">
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2 mb-4">Top Matches</p>
                                    {results.map((res, i) => (
                                        <motion.div
                                            key={res.id + res.type}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                        >
                                            <Link
                                                to={res.link}
                                                className="group flex items-center gap-4 p-4 rounded-2xl border border-slate-50 bg-white hover:border-primary/20 hover:shadow-md transition-all"
                                            >
                                                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 group-hover:bg-primary/5 transition-colors">
                                                    {getTypeIcon(res.type)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="font-bold text-slate-900 truncate">{res.title}</h3>
                                                        {res.rating && (
                                                            <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[10px] font-bold">
                                                                <Star className="w-2.5 h-2.5 fill-amber-500" />
                                                                {res.rating}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500 truncate">{res.subtitle}</p>
                                                    {res.location && (
                                                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                                                            <MapPin className="w-2.5 h-2.5" />
                                                            {res.location}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right shrink-0">
                                                    {res.price ? (
                                                        <div className="text-sm font-bold text-primary">₹{res.price}</div>
                                                    ) : (
                                                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary transition-colors" />
                                                    )}
                                                </div>
                                            </Link>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : query.length >= 2 && (
                                <div className="text-center py-20">
                                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Search className="w-8 h-8 text-slate-200" />
                                    </div>
                                    <h3 className="font-bold text-slate-900">No results found for "{query}"</h3>
                                    <p className="text-sm text-slate-500 mt-1">Try searching for a different keyword or specialty</p>
                                </div>
                            )}
                        </AnimatePresence>
                    )}
                </div>

                {!query && (
                    <div className="py-10">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Popular Categories</p>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { name: 'Cardiology', icon: <Stethoscope className="w-4 h-4" /> },
                                { name: 'Full Body Checkup', icon: <FlaskConical className="w-4 h-4" /> },
                                { name: 'COVID-19 Tests', icon: <Building2 className="w-4 h-4" /> },
                                { name: 'MRI Scans', icon: <Scan className="w-4 h-4" /> },
                            ].map(cat => (
                                <button
                                    key={cat.name}
                                    onClick={() => setQuery(cat.name)}
                                    className="flex items-center gap-3 p-4 rounded-xl border border-slate-100 hover:border-primary/20 hover:bg-primary/5 transition-all text-left"
                                >
                                    <div className="text-primary">{cat.icon}</div>
                                    <span className="text-sm font-semibold text-slate-700">{cat.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
