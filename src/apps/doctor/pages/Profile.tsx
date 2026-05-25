import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";
import { UserCircle, Save, RefreshCw, Camera } from "lucide-react";

export default function Profile() {
    const { toast } = useToast();
    const [doctorId, setDoctorId] = useState<string>("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [doctorImage, setDoctorImage] = useState<string>("");

    const [form, setForm] = useState({
        name: "",
        specialty: "",
        experience_years: 0,
        consultation_fee: 0,
        bio: ""
    });

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    type DoctorProfileRow = {
        name?: string | null;
        specialty?: string | null;
        experience_years?: number | null;
        consultation_fee?: number | null;
        bio?: string | null;
    };

    const loadProfile = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const id = session?.user?.app_metadata?.doctor_id || session?.user?.user_metadata?.doctor_id;
            if (!id) throw new Error("Doctor context missing. Please login again.");
            setDoctorId(id);
            const savedImage = localStorage.getItem(`doctor-image-${id}`);

            if (savedImage) {
                setDoctorImage(savedImage);
            }

            const { data, error } = await doctorService.getDoctorProfile(id);
            if (error) throw error;

            const profile = (data || {}) as DoctorProfileRow;
            setForm({
                name: profile?.name || "",
                specialty: profile?.specialty || "",
                experience_years: Number(profile?.experience_years || 0),
                consultation_fee: Number(profile?.consultation_fee || 0),
                bio: profile?.bio || ""
            });
        } catch (err: unknown) {
            toast({ title: "Failed to load profile", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void loadProfile();
    }, [loadProfile]);

    const saveProfile = async () => {
        if (!doctorId) return;
        setSaving(true);
        try {
            const { error } = await doctorService.updateDoctorProfile(doctorId, {
                name: form.name.trim(),
                specialty: form.specialty.trim(),
                experience_years: Number(form.experience_years || 0),
                consultation_fee: Number(form.consultation_fee || 0),
                bio: form.bio.trim()
            });

            if (error) throw error;
            toast({ title: "Profile updated", description: "Doctor profile saved successfully." });
        } catch (err: unknown) {
            toast({ title: "Update failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
                    <p className="text-sm text-slate-500">Manage your public doctor information.</p>
                </div>
                <Button variant="outline" size="sm" onClick={loadProfile} disabled={loading}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} /> Refresh
                </Button>
            </div>

            <Card className="border-slate-200">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><UserCircle className="w-5 h-5 text-primary" /> Professional Details</CardTitle>
                    <CardDescription>This information is shown to patients on your profile page.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center gap-6 pb-6 border-b border-slate-100">

                        {/* Doctor Image */}
                        <div className="relative group">

                            <div className="w-28 h-28 rounded-3xl overflow-hidden border-4 border-slate-100 shadow-sm bg-slate-50">

                                <img
                                    src={
                                        doctorImage ||
                                        `https://ui-avatars.com/api/?name=${encodeURIComponent(form.name || "Doctor")}&background=0ea5e9&color=fff&size=256`
                                    }
                                    alt="Doctor"
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            {/* Upload Button */}
                            <label className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-all">

                                <Camera className="w-4 h-4" />

                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];

                                        if (!file) return;

                                        const reader = new FileReader();

                                        reader.onloadend = () => {
                                            const base64 = reader.result as string;

                                            setDoctorImage(base64);

                                            localStorage.setItem(
                                                `doctor-image-${doctorId}`,
                                                base64
                                            );

                                            toast({
                                                title: "Profile photo updated"
                                            });
                                        };

                                        reader.readAsDataURL(file);
                                    }}
                                />
                            </label>
                        </div>

                        {/* Info */}
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">
                                Doctor Profile Photo
                            </h3>

                            <p className="text-sm text-slate-500 mt-1">
                                Upload professional doctor image visible to patients
                            </p>
                        </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Full Name</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                placeholder="Dr. Name"
                                disabled={loading || saving}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Specialty</Label>
                            <Input
                                value={form.specialty}
                                onChange={(e) => setForm((p) => ({ ...p, specialty: e.target.value }))}
                                placeholder="Cardiology"
                                disabled={loading || saving}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Experience (years)</Label>
                            <Input
                                type="number"
                                min={0}
                                value={form.experience_years}
                                onChange={(e) => setForm((p) => ({ ...p, experience_years: Number(e.target.value || 0) }))}
                                disabled={loading || saving}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium text-slate-700">Consultation Fee (₹)</Label>
                            <Input
                                type="number"
                                min={0}
                                value={form.consultation_fee}
                                onChange={(e) => setForm((p) => ({ ...p, consultation_fee: Number(e.target.value || 0) }))}
                                disabled={loading || saving}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-sm font-medium text-slate-700">Bio</Label>
                        <Textarea
                            rows={5}
                            value={form.bio}
                            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                            placeholder="Share your expertise, care approach, and services."
                            disabled={loading || saving}
                        />
                    </div>

                    <div className="flex justify-end">
                        <Button onClick={saveProfile} disabled={loading || saving}>
                            <Save className="w-4 h-4 mr-2" /> {saving ? "Saving..." : "Save Profile"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
