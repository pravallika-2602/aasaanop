import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Star, MapPin, Building2, Scan, FlaskConical, Calendar, ShieldCheck, Stethoscope } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { Button } from "@/shared/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/components/ui/tabs";
import { patientService } from "@/modules/patient/patient.service";

interface HospitalProfileData {
  id: string;
  name: string;
  address: string;
  rating: number | null;
  images: string[];
  description: string | null;
  map_url: string | null;
  specialties: string[];
  accepts_aarogyasri: boolean;
  cities?: { name: string } | null;
}

interface HospitalDoctor {
  id: string;
  name: string;
  image: string | null;
  specialty: string;
  experience_years: number;
  consultation_fee: number;
  rating: number | null;
}

function doctorAvatar(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0ea5e9&color=fff&size=128`;
}

export default function HospitalProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hospital, setHospital] = useState<HospitalProfileData | null>(null);
  const [cityName, setCityName] = useState<string>("");
  const [doctors, setDoctors] = useState<HospitalDoctor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    patientService.getEntityDetails('hospital', id).then(({ data }) => {
      setHospital((data as HospitalProfileData) || null);
      if (data?.cities?.name) setCityName(data.cities.name);
      setLoading(false);
    });
    patientService.getDoctors({ hospitalId: id })
      .then(({ data }) => {
        setDoctors((data as HospitalDoctor[]) || []);
      });
  }, [id]);

  if (loading) return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {[...Array(3)].map((_, i) => <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse mb-3" />)}
      </div>
    </AppLayout>
  );

  if (!hospital) return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Hospital not found.</p>
        <Button className="mt-4" onClick={() => navigate("/hospitals")}>Back to Hospitals</Button>
      </div>
    </AppLayout>
  );

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          {/* Hospital Header Card */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden mb-4 shadow-card">
            {hospital.images?.[0] ? (
              <img src={hospital.images[0]} alt={hospital.name} className="w-full h-40 object-cover" />
            ) : (
              <div className="w-full h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                <Building2 className="w-16 h-16 text-primary/40" />
              </div>
            )}
            <div className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-foreground">{hospital.name}</h1>
                  <div className="flex items-center gap-1 mt-1 text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5" />
                    <span className="text-sm">{hospital.address}</span>
                    {cityName && <span className="ml-1 text-primary font-medium">• {cityName}</span>}
                  </div>
                  {hospital.accepts_aarogyasri && (
                    <span className="inline-flex items-center gap-1 mt-2 text-xs bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" /> Aarogyasri Accepted
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0 bg-amber-50 px-2 py-1 rounded-lg">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-sm font-semibold text-amber-700">{hospital.rating ?? "New"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="about" className="w-full">
            <TabsList className="w-full grid grid-cols-3 mb-4">
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="doctors">Doctors</TabsTrigger>
              <TabsTrigger value="bookings">Bookings</TabsTrigger>
            </TabsList>

            {/* About Tab */}
            <TabsContent value="about">
              <div className="flex flex-col gap-4">
                {/* Description */}
                {hospital.description && (
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
                    <h3 className="font-semibold text-foreground text-sm mb-2">About</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{hospital.description}</p>
                  </div>
                )}

                {/* Location Map Card */}
                <a
                  href={hospital.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hospital.address + (cityName ? ', ' + cityName : ''))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block bg-card border border-border rounded-2xl overflow-hidden shadow-card hover:shadow-elevated transition-all duration-200"
                >
                  <div className="w-full h-36 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                    <MapPin className="w-10 h-10 text-primary/50" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-foreground text-sm mb-1">Location</h3>
                    <p className="text-xs text-muted-foreground">{hospital.address}{cityName ? `, ${cityName}` : ''}</p>
                    <p className="text-xs text-primary font-medium mt-2">Tap to open in Maps →</p>
                  </div>
                </a>

                {/* Specialties */}
                {hospital.specialties?.length > 0 && (
                  <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
                    <h3 className="font-semibold text-foreground text-sm mb-3">Specialties</h3>
                    <div className="flex flex-wrap gap-2">
                      {hospital.specialties.map((s: string) => (
                        <span key={s} className="text-xs bg-primary/10 text-primary px-3 py-1 rounded-full font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Doctors Tab */}
            <TabsContent value="doctors">
              {doctors.length === 0 ? (
                <div className="text-center py-12 bg-card border border-dashed border-border rounded-2xl">
                  <Stethoscope className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-foreground">No doctors listed yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Doctors will appear here once added.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {doctors.map((doc) => (
                    <Link key={doc.id} to={`/doctors/${doc.id}`} className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl shadow-card hover:shadow-elevated transition-all duration-200">
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                        <img
                          src={doc.image || doctorAvatar(doc.name)}
                          alt={doc.name}
                          className="w-12 h-12 object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).src = doctorAvatar(doc.name); }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground text-sm truncate">{doc.name}</h3>
                        <p className="text-xs text-primary font-medium">{doc.specialty}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{doc.experience_years}y exp</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-primary font-semibold">₹{doc.consultation_fee}</p>
                        <div className="flex items-center gap-1 mt-1 justify-end">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span className="text-xs">{doc.rating ?? "New"}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Bookings Tab */}
            <TabsContent value="bookings">
              <div className="flex flex-col gap-4">
                {/* Scans */}
                <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                      <Scan className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-sm">Scans & Imaging</h3>
                      <p className="text-xs text-muted-foreground">MRI, CT Scan, X-Ray, Ultrasound & more</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="w-full" onClick={() => navigate(`/book/scan/${id}`)}>
                    <Calendar className="w-3.5 h-3.5 mr-2" /> Book a Scan
                  </Button>
                </div>

                {/* Lab Tests */}
                <div className="bg-card border border-border rounded-2xl p-4 shadow-card">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center shrink-0">
                      <FlaskConical className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground text-sm">Lab Tests</h3>
                      <p className="text-xs text-muted-foreground">Blood tests, urine tests, diagnostics & more</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="w-full" onClick={() => navigate(`/book/lab/${id}`)}>
                    <Calendar className="w-3.5 h-3.5 mr-2" /> Book Lab Test
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </AppLayout>
  );
}
