import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { useToast } from "@/shared/hooks/use-toast";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Switch } from "@/shared/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { CalendarDays, Clock, Coffee, Save, CheckCircle2 } from "lucide-react";
import { clinicService } from "@/modules/clinic/clinic.service";

interface DayConfig {
    open: boolean;
    openTime: string;
    closeTime: string;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type DayName = typeof DAYS[number];

const DEFAULT_SCHEDULE: Record<DayName, DayConfig> = {
    Monday:    { open: true,  openTime: "09:00", closeTime: "20:00" },
    Tuesday:   { open: true,  openTime: "09:00", closeTime: "20:00" },
    Wednesday: { open: true,  openTime: "09:00", closeTime: "20:00" },
    Thursday:  { open: true,  openTime: "09:00", closeTime: "20:00" },
    Friday:    { open: true,  openTime: "09:00", closeTime: "20:00" },
    Saturday:  { open: true,  openTime: "09:00", closeTime: "17:00" },
    Sunday:    { open: false, openTime: "10:00", closeTime: "14:00" },
};

export default function Schedule() {
    const { clinicId } = useOutletContext<{ clinicId: string | null }>();
    const [schedule, setSchedule] = useState<Record<DayName, DayConfig>>(DEFAULT_SCHEDULE);
    const [lunch, setLunch]       = useState({ enabled: true, start: "13:00", end: "14:00" });
    const [saved, setSaved]       = useState(true);
    const [loading, setLoading]   = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        if (!clinicId) return;
        const fetchSettings = async () => {
            try {
                const data = await clinicService.getClinicSettings(clinicId);
                if (data) {
                    if (Object.keys(data.schedule_data || {}).length > 0) {
                        setSchedule(data.schedule_data);
                    }
                    if (Object.keys(data.lunch_data || {}).length > 0) {
                        setLunch(data.lunch_data);
                    }
                }
            } catch (err) {
                console.error(err);
                toast({ title: "Failed to load schedule", variant: "destructive" });
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, [clinicId, toast]);

    const updateDay = (day: DayName, field: keyof DayConfig, value: boolean | string) => {
        setSchedule(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
        setSaved(false);
    };

    const handleSave = async () => {
        if (!clinicId) return;
        try {
            await clinicService.updateClinicSettings(clinicId, schedule, lunch);
            setSaved(true);
            toast({ title: "Schedule saved", description: "Clinic working hours have been updated." });
        } catch (err) {
            console.error(err);
            toast({ title: "Failed to save schedule", variant: "destructive" });
        }
    };

    const openDays = DAYS.filter(d => schedule[d].open).length;

    if (loading) {
        return <div className="p-8 text-center text-slate-500 animate-pulse">Loading schedule...</div>;
    }

    return (
        <div className="space-y-6 pb-6 animate-in fade-in duration-500">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">Clinic Schedule</h1>
                    <p className="text-sm text-slate-500 font-medium mt-0.5">
                        Set working hours for each day · {openDays} day{openDays !== 1 ? "s" : ""} open per week
                    </p>
                </div>
                <Button
                    onClick={handleSave}
                    className="h-11 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 shrink-0"
                >
                    {saved ? (
                        <><CheckCircle2 className="w-4 h-4 mr-2" /> Saved</>
                    ) : (
                        <><Save className="w-4 h-4 mr-2" /> Save</>
                    )}
                </Button>
            </div>

            {/* Working Hours */}
            <Card className="rounded-[1.5rem] border-slate-200/60 shadow-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-2 bg-teal-50 rounded-xl">
                            <CalendarDays className="w-4 h-4 text-teal-600" />
                        </div>
                        Working Days & Hours
                    </CardTitle>
                    <CardDescription>Toggle each day and set your clinic's open and close times</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {DAYS.map(day => {
                        const cfg = schedule[day];
                        return (
                            <div
                                key={day}
                                className={`rounded-2xl border p-4 transition-colors ${
                                    cfg.open
                                        ? "bg-white border-slate-200"
                                        : "bg-slate-50/60 border-slate-100"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={cfg.open}
                                        onCheckedChange={v => updateDay(day, "open", v)}
                                    />
                                    <span className={`text-sm font-bold w-24 ${cfg.open ? "text-slate-800" : "text-slate-400"}`}>
                                        {day}
                                    </span>

                                    {cfg.open ? (
                                        <div className="flex items-center gap-2 flex-1 flex-wrap">
                                            <div className="flex items-center gap-2">
                                                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                <Input
                                                    type="time"
                                                    value={cfg.openTime}
                                                    onChange={e => updateDay(day, "openTime", e.target.value)}
                                                    className="h-8 w-28 text-sm rounded-lg border-slate-200 px-2"
                                                />
                                            </div>
                                            <span className="text-xs text-slate-400 font-medium">to</span>
                                            <Input
                                                type="time"
                                                value={cfg.closeTime}
                                                onChange={e => updateDay(day, "closeTime", e.target.value)}
                                                className="h-8 w-28 text-sm rounded-lg border-slate-200 px-2"
                                            />
                                        </div>
                                    ) : (
                                        <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Closed</span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </CardContent>
            </Card>

            {/* Lunch Break */}
            <Card className="rounded-[1.5rem] border-slate-200/60 shadow-sm">
                <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-2 bg-amber-50 rounded-xl">
                            <Coffee className="w-4 h-4 text-amber-600" />
                        </div>
                        Lunch Break
                    </CardTitle>
                    <CardDescription>Mark a daily break period (applies to all open days)</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4 flex-wrap">
                        <Switch
                            checked={lunch.enabled}
                            onCheckedChange={v => { setLunch(p => ({ ...p, enabled: v })); setSaved(false); }}
                        />
                        <span className="text-sm font-bold text-slate-700">Lunch Break</span>
                        {lunch.enabled && (
                            <div className="flex items-center gap-2 flex-wrap">
                                <Input
                                    type="time"
                                    value={lunch.start}
                                    onChange={e => { setLunch(p => ({ ...p, start: e.target.value })); setSaved(false); }}
                                    className="h-8 w-28 text-sm rounded-lg border-slate-200 px-2"
                                />
                                <span className="text-xs text-slate-400 font-medium">to</span>
                                <Input
                                    type="time"
                                    value={lunch.end}
                                    onChange={e => { setLunch(p => ({ ...p, end: e.target.value })); setSaved(false); }}
                                    className="h-8 w-28 text-sm rounded-lg border-slate-200 px-2"
                                />
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Quick presets */}
            <Card className="rounded-[1.5rem] border-slate-200/60 shadow-sm">
                <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-bold text-slate-600 uppercase tracking-wider">Quick Presets</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {[
                        { label: "Mon – Sat · 9am – 9pm", config: { openDays: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], open: "09:00", close: "21:00" } },
                        { label: "Mon – Fri · 10am – 6pm", config: { openDays: ["Monday","Tuesday","Wednesday","Thursday","Friday"], open: "10:00", close: "18:00" } },
                        { label: "All 7 days · 8am – 8pm",  config: { openDays: DAYS as unknown as string[], open: "08:00", close: "20:00" } },
                    ].map(preset => (
                        <Button
                            key={preset.label}
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-xs font-bold text-slate-600 border-slate-200 h-9"
                            onClick={() => {
                                const next = { ...schedule };
                                DAYS.forEach(d => {
                                    next[d] = {
                                        open: preset.config.openDays.includes(d),
                                        openTime: preset.config.open,
                                        closeTime: preset.config.close,
                                    };
                                });
                                setSchedule(next);
                                setSaved(false);
                            }}
                        >
                            {preset.label}
                        </Button>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
