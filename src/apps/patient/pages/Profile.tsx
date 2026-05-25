import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { User, Phone, Calendar, ChevronRight, Edit2, FileText, Headphones, LogOut, Shield, Droplets, Stethoscope, Camera, Check, Bell, BellOff, MessageCircle, Clock, CheckCircle2 } from "lucide-react";
import AppLayout from "@/shared/components/layout/AppLayout";
import { useCity } from "@/contexts/CityContext";
import { useAuth, NotificationPreferences, Patient } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { patientService } from "@/modules/patient/patient.service";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const MEDICAL_CONDITIONS = [
  "Diabetes", "Hypertension", "Asthma", "Heart Disease", "Thyroid Disorder",
  "Arthritis", "Migraine", "Allergies", "Anemia", "PCOS/PCOD",
  "Kidney Disease", "Liver Disease", "Epilepsy", "Depression/Anxiety", "Cancer", "Tuberculosis",
];

interface StateOption {
  id: string;
  name: string;
}

interface DistrictOption {
  id: string;
  name: string;
}

interface CityOption {
  id: string;
  name: string;
}

interface CityDistrict {
  id: string;
  state_id: string;
}

interface CityDetails {
  districts?: CityDistrict | null;
}

export default function Profile() {
  const { patient, setPatient, logout } = useAuth();
  const { setSelectedCity, cities } = useCity();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(patient?.name || "");
  const [dob, setDob] = useState(patient?.dob || "");
  const [gender, setGender] = useState(patient?.gender || "");
  const [bloodType, setBloodType] = useState(patient?.blood_type || "");
  const [conditions, setConditions] = useState<string[]>(patient?.medical_conditions || []);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Location state
  const [states, setStates] = useState<StateOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [districtCities, setDistrictCities] = useState<CityOption[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState(patient?.city_id || "");

  // Load location options on edit
  const loadLocations = async (cityId?: string) => {
    const { data: s } = await patientService.getStates();
    if (s) setStates((s as StateOption[]) || []);

    if (cityId) {
      const { data: cityDetails } = await patientService.getCityDetails(cityId);
      if (cityDetails) {
        const district = (cityDetails as CityDetails).districts;
        const stateId = district?.state_id;
        const districtId = district?.id;

        if (stateId) {
          setSelectedStateId(stateId);
          const { data: d } = await patientService.getDistricts(stateId);
          if (d) setDistricts((d as DistrictOption[]) || []);
        }
        if (districtId) {
          setSelectedDistrictId(districtId);
          const { data: c } = await patientService.getCities(districtId);
          if (c) setDistrictCities((c as CityOption[]) || []);
        }
      }
    }
  };

  const startEditing = () => {
    setName(patient?.name || "");
    setDob(patient?.dob || "");
    setGender(patient?.gender || "");
    setBloodType(patient?.blood_type || "");
    setConditions(patient?.medical_conditions || []);
    setSelectedCityId(patient?.city_id || "");
    setImageFile(null);
    setImagePreview(null);
    setEditing(true);
    loadLocations(patient?.city_id);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max 5MB.", variant: "destructive" });
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const toggleCondition = (c: string) =>
    setConditions((prev) => prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]);

  const save = async () => {
    if (!patient) return;
    setSaving(true);

    let profileImageUrl = patient.profile_image;
    if (imageFile) {
      const { data: uploadData, error: uploadError } = await patientService.uploadProfileImage(patient.id, imageFile);
      if (uploadError) {
        toast({ title: "Image upload failed", description: uploadError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      profileImageUrl = patientService.getProfileImageUrl(uploadData.path);
    }

    const { data, error } = await patientService.updateProfile(patient.id, {
      name: name.trim(),
      dob: dob || null,
      gender: gender || null,
      blood_type: bloodType || null,
      medical_conditions: conditions,
      city_id: selectedCityId || null,
      ...(profileImageUrl !== patient.profile_image ? { profile_image: profileImageUrl } : {}),
    });

    setSaving(false);
    if (error) { toast({ title: "Save failed", description: error.message, variant: "destructive" }); return; }

    // The service now returns the updated object. We need to cast it correctly.
    const updated = data as unknown as Patient;
    setPatient({
      ...patient,
      ...updated,
      medical_conditions: updated.medical_conditions ?? [],
    });

    if (updated.city_id && cities.length > 0) {
      const matchedCity = cities.find(c => c.id === updated.city_id);
      if (matchedCity) setSelectedCity(matchedCity);
    }

    setEditing(false);
    toast({ title: "Profile updated!" });
  };

  const handleLogout = async () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    await logout();
    navigate("/login");
  };

  const menuItems = [
    { icon: Calendar, label: "My Bookings", to: "/bookings" },
    { icon: FileText, label: "Medical Reports", to: "/reports" },
    { icon: Shield, label: "Prescriptions", to: "/prescriptions" },
    { icon: Headphones, label: "Help & Support", to: "/support" },
  ];

  const avatarSrc = imagePreview || patient?.profile_image || (patient?.name ? `https://ui-avatars.com/api/?name=${encodeURIComponent(patient.name)}&background=0ea5e9&color=fff&size=128` : null);

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-foreground mb-4">Profile</h1>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="bg-card border border-border rounded-2xl p-5 mb-4 shadow-card">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                {avatarSrc ? (
                  <img src={avatarSrc} alt={patient?.name || "Profile"} className="w-16 h-16 object-cover" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <User className="w-8 h-8 text-primary" />
                  </div>
                )}
                {editing && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-2xl transition-opacity"
                  >
                    <Camera className="w-5 h-5 text-white" />
                  </button>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              </div>
              <div className="flex-1">
                <h2 className="font-bold text-foreground text-lg">{patient?.name || "Set your name"}</h2>
                <div className="flex items-center gap-1 text-muted-foreground text-sm">
                  <Phone className="w-3.5 h-3.5" />+91 {patient?.phone}
                </div>
              </div>
              <button onClick={editing ? () => setEditing(false) : startEditing} className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors">
                <Edit2 className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {editing ? (
              <div className="space-y-3 pt-3 border-t border-border">
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name"
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Date of Birth</label>
                  <input type="date" value={dob} onChange={(e) => setDob(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Gender</label>
                  <select value={gender} onChange={(e) => setGender(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all">
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Location Selectors */}
                <div className="space-y-3">
                  <label className="text-xs font-medium text-muted-foreground block -mb-1">Location</label>
                  <select
                    value={selectedStateId}
                    onChange={(e) => {
                      setSelectedStateId(e.target.value);
                      patientService.getDistricts(e.target.value).then(({ data }) => setDistricts((data as DistrictOption[]) || []));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  >
                    <option value="">Select state</option>
                    {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>

                  <select
                    value={selectedDistrictId}
                    onChange={(e) => {
                      setSelectedDistrictId(e.target.value);
                      patientService.getCities(e.target.value).then(({ data }) => setDistrictCities((data as CityOption[]) || []));
                    }}
                    disabled={!selectedStateId}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all disabled:opacity-50"
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>

                  <select
                    value={selectedCityId}
                    onChange={(e) => setSelectedCityId(e.target.value)}
                    disabled={!selectedDistrictId}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all disabled:opacity-50"
                  >
                    <option value="">Select city</option>
                    {districtCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                {/* Blood Type */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <Droplets className="w-3 h-3" /> Blood Type
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BLOOD_TYPES.map((bt) => (
                      <button key={bt} type="button" onClick={() => setBloodType(bloodType === bt ? "" : bt)}
                        className={`h-9 rounded-lg text-xs font-medium border transition-all ${bloodType === bt
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-input text-foreground hover:border-primary/50"
                          }`}>{bt}</button>
                    ))}
                  </div>
                </div>

                {/* Medical Conditions */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5 flex items-center gap-1">
                    <Stethoscope className="w-3 h-3" /> Medical Conditions
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MEDICAL_CONDITIONS.map((c) => {
                      const sel = conditions.includes(c);
                      return (
                        <button key={c} type="button" onClick={() => toggleCondition(c)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-all ${sel ? "bg-primary text-primary-foreground border-primary" : "bg-background border-input text-foreground hover:border-primary/50"
                            }`}>
                          {sel && <Check className="w-3 h-3" />}{c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setEditing(false)}>Cancel</Button>
                  <Button className="flex-1" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm pt-3 border-t border-border">
                  <div><p className="text-xs text-muted-foreground">DOB</p><p className="font-medium text-foreground">{patient?.dob || "Not set"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Gender</p><p className="font-medium text-foreground capitalize">{patient?.gender || "Not set"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Blood Type</p><p className="font-medium text-foreground">{patient?.blood_type || "Not set"}</p></div>
                </div>
                {patient?.medical_conditions && patient.medical_conditions.length > 0 && (
                  <div className="pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Stethoscope className="w-3 h-3" /> Medical Conditions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {patient.medical_conditions.map((c) => (
                        <span key={c} className="text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary font-medium">{c}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Menu */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card mb-4">
            {menuItems.map(({ icon: Icon, label, to }, i) => (
              <Link key={to} to={to} className={`flex items-center gap-3 px-4 py-4 hover:bg-muted/40 transition-colors ${i < menuItems.length - 1 ? "border-b border-border" : ""}`}>
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <span className="flex-1 text-sm font-medium text-foreground">{label}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            ))}
          </div>

          {/* Notification Preferences */}
          <NotificationPreferencesCard />

          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-destructive/20 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </motion.div>
      </div>

      <AlertDialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <AlertDialogContent className="rounded-2xl max-w-[90vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Sign Out</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to sign out from your account?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 mt-4">
            <AlertDialogCancel className="flex-1 mt-0 rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmLogout} className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl">
              Sign Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}

const DEFAULT_PREFS: NotificationPreferences = {
  booking_confirmation: true,
  reminder_24h: true,
  reminder_2h: true,
};

function NotificationPreferencesCard() {
  const { patient, setPatient } = useAuth();
  const { toast } = useToast();
  const prefs: NotificationPreferences = {
    ...DEFAULT_PREFS,
    ...(patient?.notification_preferences ?? {}),
  };
  const [saving, setSaving] = useState<string | null>(null);

  const toggle = async (key: keyof NotificationPreferences) => {
    if (!patient) return;
    const updated = { ...prefs, [key]: !prefs[key] };
    setSaving(key);
    const { data, error } = await patientService.updateProfile(patient.id, {
      notification_preferences: updated
    });
    setSaving(null);
    if (error) {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
      return;
    }
    const updatedProfile = data as Patient;
    setPatient({
      ...patient,
      notification_preferences: updatedProfile.notification_preferences ?? DEFAULT_PREFS,
    });
  };

  const items: { key: keyof NotificationPreferences; icon: React.ElementType; label: string; desc: string }[] = [
    {
      key: "booking_confirmation",
      icon: CheckCircle2,
      label: "Booking Confirmation",
      desc: "WhatsApp message when a booking is confirmed",
    },
    {
      key: "reminder_24h",
      icon: Clock,
      label: "24-hour Reminder",
      desc: "Reminder sent the day before your appointment",
    },
    {
      key: "reminder_2h",
      icon: Bell,
      label: "2-hour Reminder",
      desc: "Reminder sent 2 hours before your appointment",
    },
  ];

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card mb-4">
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <MessageCircle className="w-4 h-4 text-primary" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">WhatsApp Notifications</p>
          <p className="text-xs text-muted-foreground">Manage your booking reminders</p>
        </div>
      </div>
      {items.map(({ key, icon: Icon, label, desc }, i) => {
        const enabled = prefs[key];
        const isSaving = saving === key;
        return (
          <div
            key={key}
            className={`flex items-center gap-3 px-4 py-4 ${i < items.length - 1 ? "border-b border-border" : ""}`}
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${enabled ? "bg-primary/10" : "bg-muted"}`}>
              {enabled ? (
                <Icon className="w-4 h-4 text-primary" />
              ) : (
                <BellOff className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{label}</p>
              <p className="text-xs text-muted-foreground truncate">{desc}</p>
            </div>
            <button
              onClick={() => toggle(key)}
              disabled={!!saving}
              className="relative shrink-0"
              aria-label={`Toggle ${label}`}
            >
              {isSaving ? (
                <span className="flex items-center justify-center w-11 h-6">
                  <span className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                </span>
              ) : (
                <span
                  className={`flex w-11 h-6 rounded-full transition-colors duration-200 ${enabled ? "bg-primary" : "bg-muted-foreground/30"}`}
                >
                  <span
                    className={`my-auto w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${enabled ? "translate-x-5.5" : "translate-x-0.5"}`}
                  />
                </span>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
