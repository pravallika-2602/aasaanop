import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { doctorService, DoctorSlot, SlotBlock } from "@/modules/doctor/doctor.service";
import { authService } from "@/modules/auth/auth.service";
import { toast } from "sonner";
import {
    CalendarOff,
    AlertOctagon,
    Plus,
    X,
    Clock,
    Save,
    Loader2
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/shared/components/ui/alert-dialog";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription
} from "@/shared/components/ui/sheet";
import { LoadingSkeleton, EmptyState } from "@/shared/components/ui";

const DAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday'
];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Slots() {
    const { activeClinicId } = useOutletContext<{ activeClinicId?: string }>();
    const [doctorId, setDoctorId] = useState<string | null>(null);

    const [slots, setSlots] = useState<DoctorSlot[]>([]);
    const [blocks, setBlocks] = useState<SlotBlock[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showBlockSheet, setShowBlockSheet] = useState(false);
    const [showEmergencyDialog, setShowEmergencyDialog] = useState(false);

    // Block form state
    const [blockDate, setBlockDate] = useState('');
    const [blockReason, setBlockReason] = useState('');
    const [blockingDate, setBlockingDate] = useState(false);

    // Local slot edits (track unsaved changes)
    const [localSlots, setLocalSlots] = useState<Record<number, Partial<DoctorSlot>>>({});

    useEffect(() => {
        const fetchUser = async () => {
            const { data: { session } } = await authService.getSession();
            if (session?.user?.id) {
                setDoctorId(session.user.id);
            }
        };
        fetchUser();
    }, []);

    useEffect(() => {
        if (!doctorId) return;

        const fetchData = async () => {
            setLoading(true);
            try {
                const [s, b] = await Promise.all([
                    doctorService.getSlots(doctorId, activeClinicId),
                    doctorService.getBlocks(doctorId)
                ]);
                setSlots(s);
                setBlocks(b);
                setLocalSlots({}); // Clear local edits on clinic change
            } catch (err) {
                console.error(err);
                toast.error("Could not fetch schedule");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [doctorId, activeClinicId]);

    const getSlotForDay = (day: number) => slots.find(s => s.day_of_week === day);

    const getLocalSlot = (day: number) => localSlots[day] ?? {};

    const getDayActive = (day: number) => {
        const local = getLocalSlot(day);
        if ('is_active' in local) return local.is_active;
        return getSlotForDay(day)?.is_active ?? false;
    };

    const handleSaveSchedule = async () => {
        if (!doctorId || !activeClinicId) return;
        setSaving(true);
        try {
            const slotsToSave: DoctorSlot[] = DAYS.map((_, i) => {
                const existing = getSlotForDay(i);
                const local = getLocalSlot(i);
                return {
                    doctor_id: doctorId,
                    clinic_id: activeClinicId,
                    day_of_week: i,
                    start_time: local.start_time ?? existing?.start_time ?? '09:00',
                    end_time: local.end_time ?? existing?.end_time ?? '17:00',
                    max_patients: local.max_patients ?? existing?.max_patients ?? 10,
                    is_active: getDayActive(i)
                } as DoctorSlot;
            });

            await doctorService.saveSlots(slotsToSave);
            setLocalSlots({});
            const fresh = await doctorService.getSlots(doctorId, activeClinicId);
            setSlots(fresh);
            toast.success('Schedule saved');
        } catch (err) {
            console.error(err);
            toast.error('Could not save schedule');
        } finally {
            setSaving(false);
        }
    };

    const handleUnblock = async (blockId: string) => {
        const originalBlocks = [...blocks];
        setBlocks(prev => prev.filter(b => b.id !== blockId));
        try {
            await doctorService.unblockDate(blockId);
            toast.success('Date unblocked');
        } catch (err) {
            console.error(err);
            toast.error('Could not unblock date');
            setBlocks(originalBlocks);
        }
    };

    const handleEmergencyBlock = async () => {
        if (!doctorId) return;
        try {
            await doctorService.emergencyBlockToday(doctorId, activeClinicId);
            toast.success("Today's remaining slots blocked", {
                description: "Patients cannot book for today"
            });
            setShowEmergencyDialog(false);
            const fresh = await doctorService.getBlocks(doctorId);
            setBlocks(fresh);
        } catch (err) {
            console.error(err);
            toast.error('Could not block today');
        }
    };

    const handleBlockDate = async () => {
        if (!doctorId || !blockDate) return;
        setBlockingDate(true);
        try {
            await doctorService.blockDate(doctorId, {
                clinicId: activeClinicId,
                blockDate,
                reason: blockReason || undefined
            });
            toast.success('Date blocked');
            setShowBlockSheet(false);
            setBlockDate('');
            setBlockReason('');
            const fresh = await doctorService.getBlocks(doctorId);
            setBlocks(fresh);
        } catch (err) {
            console.error(err);
            toast.error('Could not block date');
        } finally {
            setBlockingDate(false);
        }
    };

    return (
        <div className="p-4 md:p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">My Schedule</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Set availability and block dates
                    </p>
                </div>
                <Button
                    variant="destructive"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setShowEmergencyDialog(true)}
                >
                    <AlertOctagon className="h-3.5 w-3.5" />
                    Block Today
                </Button>
            </div>

            {/* Clinic context note */}
            {activeClinicId && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted rounded-xl px-3 py-2">
                    <Clock className="h-3.5 w-3.5" />
                    Showing schedule for active clinic. Switch clinic from the top bar to edit another.
                </div>
            )}

            {/* Weekly schedule */}
            <div className="bg-card border rounded-2xl overflow-hidden">
                <div className="p-4 border-b flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-semibold">Weekly Hours</h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Toggle days on/off and set your hours
                        </p>
                    </div>
                    <Button
                        size="sm"
                        disabled={saving || Object.keys(localSlots).length === 0}
                        onClick={handleSaveSchedule}
                        className="gap-1.5"
                    >
                        {saving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                            <Save className="h-3.5 w-3.5" />
                        )}
                        Save Changes
                    </Button>
                </div>

                {loading ? (
                    <div className="p-12 border-t">
                        <LoadingSkeleton />
                    </div>
                ) : (
                    <div className="divide-y">
                        {DAYS.map((dayName, i) => {
                            const isActive = getDayActive(i);
                            const slot = getSlotForDay(i);
                            const local = getLocalSlot(i);
                            const startTime = local.start_time ?? slot?.start_time ?? '09:00';
                            const endTime = local.end_time ?? slot?.end_time ?? '17:00';
                            const maxPts = local.max_patients ?? slot?.max_patients ?? 10;

                            return (
                                <div
                                    key={i}
                                    className={`flex items-center gap-3 p-4 transition-colors ${
                                        isActive ? '' : 'opacity-50'
                                    }`}
                                >
                                    <div className="w-10 flex-shrink-0">
                                        <p className="text-sm font-medium">{DAY_SHORT[i]}</p>
                                    </div>

                                    <Switch
                                        checked={isActive}
                                        onCheckedChange={checked => {
                                            setLocalSlots(prev => ({
                                                ...prev,
                                                [i]: { ...prev[i], is_active: checked }
                                            }));
                                        }}
                                    />

                                    {isActive ? (
                                        <div className="flex items-center gap-2 flex-1 flex-wrap">
                                            <Input
                                                type="time"
                                                value={startTime}
                                                onChange={e =>
                                                    setLocalSlots(prev => ({
                                                        ...prev,
                                                        [i]: { ...prev[i], start_time: e.target.value }
                                                    }))
                                                }
                                                className="h-8 w-28 text-sm"
                                            />
                                            <span className="text-xs text-muted-foreground">to</span>
                                            <Input
                                                type="time"
                                                value={endTime}
                                                onChange={e =>
                                                    setLocalSlots(prev => ({
                                                        ...prev,
                                                        [i]: { ...prev[i], end_time: e.target.value }
                                                    }))
                                                }
                                                className="h-8 w-28 text-sm"
                                            />
                                            <div className="hidden md:flex items-center gap-1.5 ml-auto">
                                                <span className="text-xs text-muted-foreground">Max:</span>
                                                <Input
                                                    type="number"
                                                    value={maxPts}
                                                    min={1}
                                                    max={100}
                                                    onChange={e =>
                                                        setLocalSlots(prev => ({
                                                            ...prev,
                                                            [i]: {
                                                                ...prev[i],
                                                                max_patients: parseInt(e.target.value) || 10
                                                            }
                                                        }))
                                                    }
                                                    className="h-8 w-16 text-sm"
                                                />
                                                <span className="text-xs text-muted-foreground">patients</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-muted-foreground ml-2">Off</span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Blocked dates */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold">Blocked Dates</h2>
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => setShowBlockSheet(true)}
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Block a Date
                    </Button>
                </div>

                {loading ? (
                    <LoadingSkeleton />
                ) : blocks.length === 0 ? (
                    <EmptyState
                        icon={CalendarOff}
                        title="No blocked dates"
                        description="Block dates when you are unavailable"
                        actionLabel="Block a Date"
                        onAction={() => setShowBlockSheet(true)}
                    />
                ) : (
                    <div className="space-y-2">
                        {blocks.map(b => (
                            <div
                                key={b.id}
                                className="bg-card border rounded-xl p-3 flex items-center justify-between"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium">
                                            {new Date(b.block_date + 'T00:00:00').toLocaleDateString(
                                                'en-IN',
                                                {
                                                    weekday: 'short',
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric'
                                                }
                                            )}
                                        </p>
                                        {b.is_emergency && (
                                            <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded-full font-medium">
                                                Emergency
                                            </span>
                                        )}
                                    </div>
                                    {b.reason && (
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            {b.reason}
                                        </p>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={() => handleUnblock(b.id)}
                                >
                                    <X className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Emergency Block Dialog */}
            <AlertDialog open={showEmergencyDialog} onOpenChange={setShowEmergencyDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Block all of today's slots?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Patients will not be able to book for today. This does not cancel already
                            confirmed bookings — you will need to handle those manually.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={handleEmergencyBlock}
                        >
                            Yes, block today
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Block Date Sheet */}
            <Sheet open={showBlockSheet} onOpenChange={setShowBlockSheet}>
                <SheetContent side="bottom" className="rounded-t-2xl pb-safe">
                    <SheetHeader className="mb-4">
                        <SheetTitle>Block a Date</SheetTitle>
                        <SheetDescription>Patients won't see slots on this date</SheetDescription>
                    </SheetHeader>
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Date</Label>
                            <Input
                                type="date"
                                min={new Date().toISOString().split('T')[0]}
                                value={blockDate}
                                onChange={e => setBlockDate(e.target.value)}
                                className="h-11"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>
                                Reason <span className="text-muted-foreground ml-1">(optional)</span>
                            </Label>
                            <Input
                                placeholder="e.g. Conference, Leave, Personal"
                                value={blockReason}
                                onChange={e => setBlockReason(e.target.value)}
                                className="h-11"
                            />
                        </div>
                        <Button
                            className="w-full"
                            disabled={!blockDate || blockingDate}
                            onClick={handleBlockDate}
                        >
                            {blockingDate ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : null}
                            Block This Date
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
