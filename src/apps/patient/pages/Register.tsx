import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { User, Calendar, ChevronDown, ArrowRight, Heart, Camera, Droplets, ArrowLeft, Stethoscope, Check, MapPin } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/shared/hooks/use-toast";

import { patientService } from "@/modules/patient/patient.service";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const MEDICAL_CONDITIONS = [
  "Diabetes", "Hypertension", "Asthma", "Heart Disease", "Thyroid Disorder",
  "Arthritis", "Migraine", "Allergies", "Anemia", "PCOS/PCOD",
  "Kidney Disease", "Liver Disease", "Epilepsy", "Depression/Anxiety", "Cancer", "Tuberculosis",
];

interface StateOption { id: string; name: string; }
interface DistrictOption { id: string; name: string; }
interface CityOption { id: string; name: string; }

export default function Register() {
  const { patient, setPatient } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { from?: string } | null;
  const from = locationState?.from || "/";
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Location state
  const [states, setStates] = useState<StateOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [citiesOptions, setCitiesOptions] = useState<CityOption[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [selectedDistrictId, setSelectedDistrictId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");

  // Fetch states on mount
  useEffect(() => {
    patientService.getStates().then(({ data }) => {
      if (data) setStates(data);
    });
  }, []);

  // Fetch districts when state changes
  useEffect(() => {
    setSelectedDistrictId("");
    setSelectedCityId("");
    setDistricts([]);
    setCitiesOptions([]);
    if (!selectedStateId) return;
    patientService.getDistricts(selectedStateId).then(({ data }) => {
      if (data) setDistricts(data);
    });
  }, [selectedStateId]);

  // Fetch cities when district changes
  useEffect(() => {
    setSelectedCityId("");
    setCitiesOptions([]);
    if (!selectedDistrictId) return;
    patientService.getCities(selectedDistrictId).then(({ data }) => {
      if (data) setCitiesOptions(data);
    });
  }, [selectedDistrictId]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Please select an image under 5MB.", variant: "destructive" });
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const toggleCondition = (condition: string) => {
    setSelectedConditions((prev) =>
      prev.includes(condition) ? prev.filter((c) => c !== condition) : [...prev, condition]
    );
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
      return;
    }
    setStep(2);
  };

  const handleFinish = async () => {
    if (!patient) return;
    setSaving(true);

    let profileImageUrl: string | null = null;

    if (imageFile) {
      const ext = imageFile.name.split(".").pop();
      const filePath = `${patient.id}/avatar.${ext}`;
      const { error: uploadError } = await patientService.uploadProfileImage(patient.id, imageFile);

      if (uploadError) {
        toast({ title: "Image upload failed", description: uploadError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      profileImageUrl = patientService.getProfileImageUrl(filePath);
    }

    const updatePayload: Record<string, unknown> = {
      name: name.trim(),
      dob: dob || null,
      gender: gender || null,
      blood_type: bloodType || null,
      medical_conditions: selectedConditions,
      city_id: selectedCityId || null,
    };
    if (profileImageUrl) updatePayload.profile_image = profileImageUrl;

    const { data, error } = await patientService.updateProfile(patient.id, updatePayload);

    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    // Since updateProfile in service doesn't select(*) by default, we'll use the payload or refetch
    // For simplicity, we assume the data is returned or we use the payload
    setPatient({
      ...patient,
      ...updatePayload,
      medical_conditions: selectedConditions ?? [],
    });
    toast({ title: "Welcome to Aasaanop! 🎉", description: "Your profile has been set up." });
    navigate(from, { replace: true });
  };

  const selectClassName = "w-full h-10 px-3 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="absolute top-4 left-4 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6 text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-3 shadow-lg">
          <Heart className="w-7 h-7 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Complete Your Profile</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {step === 1 ? "Step 1 of 2 — Basic details" : "Step 2 of 2 — Medical info (optional)"}
        </p>
        <div className="flex gap-2 justify-center mt-3">
          <div className={`h-1 w-16 rounded-full transition-colors ${step >= 1 ? "bg-primary" : "bg-muted"}`} />
          <div className={`h-1 w-16 rounded-full transition-colors ${step >= 2 ? "bg-primary" : "bg-muted"}`} />
        </div>
      </motion.div>

      <div className="w-full max-w-sm">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-card border border-border rounded-2xl shadow-card p-6"
            >
              <form onSubmit={handleStep1Next} className="space-y-5">
                {/* Profile Image */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="relative w-20 h-20 rounded-full bg-muted border-2 border-dashed border-border hover:border-primary transition-colors flex items-center justify-center overflow-hidden group"
                  >
                    {imagePreview ? (
                      <img src={imagePreview} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                    )}
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center -mt-3">Tap to add photo</p>

                {/* Name */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-primary" /> Full Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="rounded-xl"
                    autoFocus
                  />
                </div>

                {/* DOB */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" /> Date of Birth
                    <span className="text-muted-foreground text-xs">(optional)</span>
                  </label>
                  <Input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="rounded-xl"
                    max={new Date().toISOString().split("T")[0]}
                  />
                </div>

                {/* Gender */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <ChevronDown className="w-3.5 h-3.5 text-primary" /> Gender
                    <span className="text-muted-foreground text-xs">(optional)</span>
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className={selectClassName}
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Location: State → District → City */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Location
                    <span className="text-muted-foreground text-xs">(optional)</span>
                  </label>
                  <select
                    value={selectedStateId}
                    onChange={(e) => setSelectedStateId(e.target.value)}
                    className={selectClassName}
                  >
                    <option value="">Select state</option>
                    {states.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>

                  <select
                    value={selectedDistrictId}
                    onChange={(e) => setSelectedDistrictId(e.target.value)}
                    className={selectClassName}
                    disabled={!selectedStateId}
                  >
                    <option value="">Select district</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>

                  <select
                    value={selectedCityId}
                    onChange={(e) => setSelectedCityId(e.target.value)}
                    className={selectClassName}
                    disabled={!selectedDistrictId}
                  >
                    <option value="">Select city</option>
                    {citiesOptions.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Blood Type */}
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-primary" /> Blood Type
                    <span className="text-muted-foreground text-xs">(optional)</span>
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {BLOOD_TYPES.map((bt) => (
                      <button
                        key={bt}
                        type="button"
                        onClick={() => setBloodType(bloodType === bt ? "" : bt)}
                        className={`h-10 rounded-xl text-sm font-medium border transition-all ${bloodType === bt
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background border-input text-foreground hover:border-primary/50"
                          }`}
                      >
                        {bt}
                      </button>
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={!name.trim()}>
                  <span className="flex items-center gap-2">
                    Next <ArrowRight className="w-4 h-4" />
                  </span>
                </Button>

                <button
                  type="button"
                  onClick={() => navigate("/", { replace: true })}
                  className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
                >
                  Skip for now
                </button>
              </form>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-card border border-border rounded-2xl shadow-card p-6"
            >
              <div className="space-y-5">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>

                <div className="text-center">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                    <Stethoscope className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-lg font-semibold text-foreground">Medical Conditions</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Select any existing conditions for personalized suggestions
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {MEDICAL_CONDITIONS.map((condition) => {
                    const isSelected = selectedConditions.includes(condition);
                    return (
                      <button
                        key={condition}
                        type="button"
                        onClick={() => toggleCondition(condition)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm border transition-all ${isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background border-input text-foreground hover:border-primary/50"
                          }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        {condition}
                      </button>
                    );
                  })}
                </div>

                {selectedConditions.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {selectedConditions.length} condition{selectedConditions.length > 1 ? "s" : ""} selected
                  </p>
                )}

                <Button onClick={handleFinish} className="w-full" size="lg" disabled={saving}>
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Get Started <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={handleFinish}
                  disabled={saving}
                  className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
                >
                  Skip this step
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
