import { useState, useEffect } from "react";
import { Plus, Trash2, ChevronDown, ChevronUp, Save, X, AlertCircle } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import type { SOAPNotes, Medicine } from "@/modules/doctor/scribe.service";

interface SOAPNotesReviewProps {
    notes: SOAPNotes;
    transcript: string;
    isLoading?: boolean;
    onSave: (notes: SOAPNotes, wasEdited: boolean) => void;
    onDiscard: () => void;
}

const VITAL_SHORTCUTS = ["BP", "Pulse", "Temp", "Weight", "SpO2", "RR", "Height"];
const EMPTY_MEDICINE: Medicine = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };

export function SOAPNotesReview({ notes, transcript, isLoading, onSave, onDiscard }: SOAPNotesReviewProps) {
    const [edited, setEdited] = useState<SOAPNotes>({ ...notes });
    const [showTranscript, setShowTranscript] = useState(false);
    const [wasEdited, setWasEdited] = useState(false);
    const [followUpDateInput, setFollowUpDateInput] = useState(
        notes.follow_up_date || (notes.follow_up_days > 0
            ? new Date(Date.now() + notes.follow_up_days * 86400000).toISOString().split("T")[0]
            : "")
    );

    // Track whether doctor has made any edits
    useEffect(() => {
        const isEdited =
            edited.subjective !== notes.subjective ||
            edited.objective !== notes.objective ||
            edited.assessment !== notes.assessment ||
            edited.plan !== notes.plan ||
            JSON.stringify(edited.medicines) !== JSON.stringify(notes.medicines);
        setWasEdited(isEdited);
    }, [edited, notes]);

    const updateField = <K extends keyof SOAPNotes>(field: K, value: SOAPNotes[K]) => {
        setEdited((prev) => ({ ...prev, [field]: value }));
    };

    const updateMedicine = (idx: number, field: keyof Medicine, value: string) => {
        const meds = [...edited.medicines];
        meds[idx] = { ...meds[idx], [field]: value };
        updateField("medicines", meds);
    };

    const addMedicine = () => updateField("medicines", [...edited.medicines, { ...EMPTY_MEDICINE }]);
    const removeMedicine = (idx: number) =>
        updateField("medicines", edited.medicines.filter((_, i) => i !== idx));

    const addVital = (label: string) => {
        const current = edited.soap_objective || "";
        const addition = current ? `\n${label}: ` : `${label}: `;
        updateField("soap_objective", current + addition);
    };

    const handleSave = () => {
        const finalNotes: SOAPNotes = {
            ...edited,
            follow_up_date: followUpDateInput || null,
            follow_up_days: followUpDateInput
                ? Math.round((new Date(followUpDateInput).getTime() - Date.now()) / 86400000)
                : 0,
        };
        onSave(finalNotes, wasEdited);
    };

    return (
        <div className="flex flex-col lg:flex-row gap-5 h-full">
            {/* ── LEFT: Transcript panel (40%) ── */}
            <div className="lg:w-[40%]">
                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
                    <button
                        onClick={() => setShowTranscript((v) => !v)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200"
                    >
                        <span className="text-sm font-semibold text-slate-700">Consultation Transcript</span>
                        {showTranscript ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                    </button>

                    {showTranscript && (
                        <div className="p-4 max-h-[50vh] overflow-y-auto">
                            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-mono">
                                {transcript || "No transcript available."}
                            </p>
                        </div>
                    )}

                    {!showTranscript && (
                        <div className="p-4">
                            <p className="text-xs text-slate-500 line-clamp-3">{transcript}</p>
                            <button
                                onClick={() => setShowTranscript(true)}
                                className="text-xs text-teal-600 font-semibold mt-1"
                            >
                                Show full transcript →
                            </button>
                        </div>
                    )}
                </div>

                {/* Confidence note */}
                <div className="mt-3 flex items-start gap-2 p-3 bg-amber-50 border border-amber-100 rounded-xl">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 leading-relaxed">
                        AI-generated notes may contain errors. Please review all fields before saving to patient record.
                    </p>
                </div>
            </div>

            {/* ── RIGHT: SOAP Notes form (60%) ── */}
            <div className="lg:w-[60%] space-y-4 overflow-y-auto lg:max-h-[calc(100vh-240px)] pb-4">
                {/* Chief Complaint */}
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                    <Label className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                        Chief Complaint / Mukhya Shikayat
                    </Label>
                    <Input
                        value={edited.chief_complaint}
                        onChange={(e) => updateField("chief_complaint", e.target.value)}
                        placeholder="Main reason for the visit..."
                        className="mt-2 bg-white border-amber-200 focus:border-amber-400"
                    />
                </div>

                {/* Subjective */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Subjective — Patient History
                    </Label>
                    <Textarea
                        rows={4}
                        value={edited.subjective}
                        onChange={(e) => updateField("subjective", e.target.value)}
                        placeholder="Patient's complaints, duration, onset, associated symptoms..."
                        className="resize-none text-sm"
                    />
                </div>

                {/* Objective */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Objective — Examination Findings
                        </Label>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                        {VITAL_SHORTCUTS.map((v) => (
                            <button
                                key={v}
                                onClick={() => addVital(v)}
                                className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-700 border border-slate-200 transition-colors"
                            >
                                + {v}
                            </button>
                        ))}
                    </div>
                    <Textarea
                        rows={3}
                        value={edited.soap_objective || ""}
                        onChange={(e) => updateField("soap_objective", e.target.value)}
                        placeholder="BP, Pulse, Temp, Weight, examination findings..."
                        className="resize-none text-sm"
                    />
                </div>

                {/* Assessment */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Assessment — Nidan (Diagnosis)
                    </Label>
                    <Textarea
                        rows={3}
                        value={edited.assessment}
                        onChange={(e) => updateField("assessment", e.target.value)}
                        placeholder="Clinical impression, diagnosis..."
                        className="resize-none text-sm"
                    />
                    {edited.conditions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {edited.conditions.map((c, i) => (
                                <span
                                    key={i}
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                        c.type === "chronic"
                                            ? "bg-red-50 border-red-200 text-red-700"
                                            : "bg-blue-50 border-blue-200 text-blue-700"
                                    }`}
                                >
                                    {c.name} ({c.type})
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Plan */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Plan — Ilaaj ki Yojana
                    </Label>
                    <Textarea
                        rows={3}
                        value={edited.plan}
                        onChange={(e) => updateField("plan", e.target.value)}
                        placeholder="Treatment plan, advice, tests ordered, referrals..."
                        className="resize-none text-sm"
                    />
                    {edited.tests_ordered.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {edited.tests_ordered.map((t, i) => (
                                <span key={i} className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 border border-purple-200 text-purple-700">
                                    {t}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Medicines */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Medicines Detected
                        </Label>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-[11px] text-teal-600"
                            onClick={addMedicine}
                        >
                            <Plus className="w-3 h-3 mr-1" /> Add Medicine
                        </Button>
                    </div>

                    {edited.medicines.length === 0 && (
                        <p className="text-xs text-slate-400 italic">No medicines detected — add manually.</p>
                    )}

                    {edited.medicines.map((med, idx) => (
                        <div key={idx} className="border border-slate-100 rounded-xl p-3 bg-slate-50 space-y-2">
                            <div className="flex items-start gap-2">
                                <div className="flex-1 grid grid-cols-2 gap-2">
                                    <Input
                                        value={med.name}
                                        onChange={(e) => updateMedicine(idx, "name", e.target.value)}
                                        placeholder="Medicine name"
                                        className="h-8 text-sm col-span-2"
                                    />
                                    <Input
                                        value={med.dosage}
                                        onChange={(e) => updateMedicine(idx, "dosage", e.target.value)}
                                        placeholder="Dosage (500mg)"
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={med.frequency}
                                        onChange={(e) => updateMedicine(idx, "frequency", e.target.value)}
                                        placeholder="Frequency (1-0-1)"
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={med.duration}
                                        onChange={(e) => updateMedicine(idx, "duration", e.target.value)}
                                        placeholder="Duration (5 days)"
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={med.instructions}
                                        onChange={(e) => updateMedicine(idx, "instructions", e.target.value)}
                                        placeholder="Instructions (after food)"
                                        className="h-8 text-sm"
                                    />
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                                    onClick={() => removeMedicine(idx)}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Follow-up */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                    <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Follow-up Date
                        {edited.follow_up_days > 0 && (
                            <span className="ml-2 text-teal-600 normal-case font-normal">
                                (AI suggested: {edited.follow_up_days} days)
                            </span>
                        )}
                    </Label>
                    <Input
                        type="date"
                        value={followUpDateInput}
                        onChange={(e) => setFollowUpDateInput(e.target.value)}
                        className="max-w-xs"
                    />
                </div>

                {/* Hindi Patient Summary */}
                {edited.patient_summary_hindi && (
                    <div className="bg-teal-50 rounded-2xl border border-teal-200 p-4 space-y-2">
                        <Label className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                            WhatsApp Summary (Hindi)
                        </Label>
                        <Textarea
                            rows={3}
                            value={edited.patient_summary_hindi}
                            onChange={(e) => updateField("patient_summary_hindi", e.target.value)}
                            className="resize-none text-sm bg-white border-teal-200"
                        />
                        <p className="text-[10px] text-teal-600">
                            This summary will be sent to the patient on WhatsApp.
                        </p>
                    </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 pt-2">
                    <Button
                        className="flex-1 h-13 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-lg"
                        onClick={handleSave}
                        disabled={isLoading}
                    >
                        <Save className="w-4 h-4 mr-2" />
                        {isLoading ? "Saving..." : "Save to Patient Record"}
                    </Button>
                    <Button
                        variant="outline"
                        className="h-13 px-5 rounded-2xl border-slate-300 text-slate-600"
                        onClick={onDiscard}
                        disabled={isLoading}
                    >
                        <X className="w-4 h-4 mr-1" />
                        Discard
                    </Button>
                </div>
            </div>
        </div>
    );
}
