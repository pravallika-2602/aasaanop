import { useCallback, useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { Stethoscope, UserMinus, UserPlus, Search, UserCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { supabase } from "@/lib/supabase/client";

import { authService } from "@/modules/auth/auth.service";
import { doctorService } from "@/modules/doctor/doctor.service";

interface Doctor {
    id: string;
    name: string;
    specialty: string;
}

interface MappedDoctor {
    id: string;
    doctor_id: string;
    is_active: boolean;
    doctors: Doctor;
}

export default function Doctors() {
    const [mappedDoctors, setMappedDoctors] = useState<MappedDoctor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [searchResults, setSearchResults] = useState<Doctor[]>([]);
    const [searching, setSearching] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createLoading, setCreateLoading] = useState(false);
    const [newDoctor, setNewDoctor] = useState({
        name: "",
        email: "",
        password: "",
        specialty: "",
        fee: 0,
        bio: ""
    });
    const { toast } = useToast();

    const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : "Unexpected error";

    const fetchMappedDoctors = useCallback(async () => {
        setLoading(true);
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;

            if (!hospitalId) throw new Error("Hospital context not found.");

            const { data, error } = await doctorService.getMappedDoctors(hospitalId);

            if (error) throw error;
            setMappedDoctors((data as MappedDoctor[] | null) || []);
        } catch (err: unknown) {
            toast({ title: "Failed to load doctors", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchMappedDoctors();
    }, [fetchMappedDoctors]);

    const handleSearch = async () => {
        if (searchTerm.trim().length < 3) {
            toast({ title: "Query too short", description: "Enter at least 3 characters to search the global doctor registry." });
            return;
        }
        setSearching(true);
        try {
            const { data, error } = await doctorService.searchGlobalDoctors(searchTerm);

            if (error) throw error;
            setSearchResults((data as Doctor[] | null) || []);
        } catch (err: unknown) {
            toast({ title: "Search failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setSearching(false);
        }
    };

    const mapDoctor = async (doctorId: string) => {
        try {
            const { data: { session } } = await authService.getSession();
            const hospitalId = session?.user.app_metadata?.hospital_id || session?.user.user_metadata?.hospital_id;
            if (!hospitalId) throw new Error("Hospital context not found.");

            if (mappedDoctors.some(d => d.doctor_id === doctorId && d.is_active)) {
                throw new Error("Doctor is already actively mapped to this facility.");
            }

            const { error } = await doctorService.mapDoctorToHospital(hospitalId, doctorId);

            if (error) throw error;
            toast({ title: "Doctor Mapped", description: "Multi-hospital practitioner successfully mapped to your facility." });
            await fetchMappedDoctors();
            setSearchResults([]);
            setSearchTerm("");
        } catch (err: unknown) {
            toast({ title: "Mapping failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const removeMapping = async (junctionId: string) => {
        try {
            const { error } = await doctorService.unmapDoctorFromHospital(junctionId);

            if (error) throw error;

            setMappedDoctors(mappedDoctors.map(d => d.id === junctionId ? { ...d, is_active: false } : d));
            toast({ title: "Doctor Removed", description: "Mapping soft-deleted. Historic bookings remain intact." });
        } catch (err: unknown) {
            toast({ title: "Disconnection failed", description: getErrorMessage(err), variant: "destructive" });
        }
    };

    const handleCreateDoctor = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateLoading(true);
        try {
            const { data, error } = await supabase.functions.invoke("manage-staff", {
                body: {
                    action: "create_doctor",
                    staffType: "doctor",
                    ...newDoctor
                }
            });

            if (error) throw error;
            if (data.error) throw new Error(data.error);

            toast({ title: "Doctor Registered", description: `Profile created for Dr. ${newDoctor.name}. Credentials sent to ${newDoctor.email}.` });
            setIsCreateModalOpen(false);
            setNewDoctor({ name: "", email: "", password: "", specialty: "", fee: 0, bio: "" });
            await fetchMappedDoctors();
        } catch (err: unknown) {
            toast({ title: "Registration failed", description: getErrorMessage(err), variant: "destructive" });
        } finally {
            setCreateLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medical Staff Mapping</h1>
                    <p className="text-sm text-slate-500">Attach existing doctors or create new professional profiles for your facility.</p>
                </div>
                <Button onClick={() => setIsCreateModalOpen(true)} className="gap-2">
                    <UserPlus className="w-4 h-4" /> Register New Doctor
                </Button>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card className="border-slate-200">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Stethoscope className="w-5 h-5 text-primary" /> Active Roster
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Practitioner</TableHead>
                                        <TableHead>Specialization</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {mappedDoctors.filter(d => d.is_active).length === 0 && !loading && (
                                        <TableRow><TableCell colSpan={3} className="text-center text-slate-500 py-8">No active doctors currently mapped.</TableCell></TableRow>
                                    )}
                                    {mappedDoctors.filter(d => d.is_active).map((mapItem) => (
                                        <TableRow key={mapItem.id}>
                                            <TableCell className="font-medium">{mapItem.doctors.name}</TableCell>
                                            <TableCell className="text-slate-500">{mapItem.doctors.specialty}</TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" onClick={() => removeMapping(mapItem.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                                    <UserMinus className="w-4 h-4 mr-2" /> Unmap
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card className="border-slate-200">
                        <CardHeader>
                            <CardTitle className="text-base text-slate-800">Global Registry Map</CardTitle>
                            <CardDescription>Search global platform doctors</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="e.g. Dr. Sharma"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                />
                                <Button size="icon" onClick={handleSearch} disabled={searching}>
                                    <Search className="w-4 h-4" />
                                </Button>
                            </div>

                            {searchResults.length > 0 && (
                                <div className="border border-slate-100 rounded-lg divide-y divide-slate-100">
                                    {searchResults.map(sd => (
                                        <div key={sd.id} className="p-3 flex items-center justify-between bg-slate-50">
                                            <div>
                                                <p className="text-sm font-medium">{sd.name}</p>
                                                <p className="text-xs text-slate-500">{sd.specialty}</p>
                                            </div>
                                            <Button size="sm" variant="secondary" onClick={() => mapDoctor(sd.id)} className="shrink-0 h-8">
                                                <UserPlus className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Registration Dialog */}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <UserPlus className="w-5 h-5 text-primary" /> Register New Doctor
                        </DialogTitle>
                        <DialogDescription>
                            Create a new professional profile. This doctor will be automatically mapped to your hospital.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateDoctor} className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Full Name</Label>
                                <Input id="name" placeholder="Dr. John Doe" value={newDoctor.name} onChange={e => setNewDoctor({...newDoctor, name: e.target.value})} required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="specialty">Specialty</Label>
                                <Input id="specialty" placeholder="e.g. Cardiologist" value={newDoctor.specialty} onChange={e => setNewDoctor({...newDoctor, specialty: e.target.value})} required />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Professional Email</Label>
                            <Input id="email" type="email" placeholder="doctor@hospital.com" value={newDoctor.email} onChange={e => setNewDoctor({...newDoctor, email: e.target.value})} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Initial Password</Label>
                            <Input id="password" type="password" placeholder="••••••••" value={newDoctor.password} onChange={e => setNewDoctor({...newDoctor, password: e.target.value})} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="fee">Consultation Fee (₹)</Label>
                            <Input id="fee" type="number" value={newDoctor.fee} onChange={e => setNewDoctor({...newDoctor, fee: parseInt(e.target.value) || 0})} required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="bio">Professional Bio</Label>
                            <Textarea id="bio" placeholder="Brief background..." value={newDoctor.bio} onChange={e => setNewDoctor({...newDoctor, bio: e.target.value})} />
                        </div>

                        <DialogFooter className="pt-4">
                            <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={createLoading} className="gap-2">
                                {createLoading ? "Creating..." : "Create Profile"}
                                <UserCheck className="w-4 h-4" />
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
