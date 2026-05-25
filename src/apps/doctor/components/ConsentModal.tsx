import { useState } from "react";
import { ShieldCheck, Mic, Clock, Lock } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/lib/utils";

interface ConsentModalProps {
    patientName: string;
    patientAge?: number;
    onConsent: (given: boolean, language: "hi" | "en") => void;
}

const CONTENT = {
    hi: {
        title: "Recording ke baare mein jaankaari",
        subtitle: "Kripya dhyan se padhein",
        points: [
            { icon: Mic, text: "Yeh consultation record ki jayegi." },
            { icon: Lock, text: "Sirf aapke doctor is recording ko dekh sakte hain. Koi aur nahi." },
            { icon: Clock, text: "Recording 90 din mein apne aap delete ho jayegi." },
            { icon: ShieldCheck, text: "Aapki privacy humare liye sabse zaroori hai." },
        ],
        minor: "Yeh patient 18 saal se kam umra ke hain. Parent ya guardian ki anumati zaroori hai.",
        question: "Kya aap recording ke liye agree karte hain?",
        yes: "Haan, Manzoor Hai",
        no: "Nahi, Record Nahi Karein",
    },
    en: {
        title: "Consultation Recording Notice",
        subtitle: "Please read before proceeding",
        points: [
            { icon: Mic, text: "This consultation will be recorded." },
            { icon: Lock, text: "Only your doctor can access this recording. It is completely private." },
            { icon: Clock, text: "The recording will be automatically deleted after 90 days." },
            { icon: ShieldCheck, text: "Your privacy and data security are our highest priority." },
        ],
        minor: "This patient is under 18. Parent or guardian consent is required.",
        question: "Do you consent to being recorded?",
        yes: "Yes, I Consent",
        no: "No, Do Not Record",
    },
} as const;

type Lang = "hi" | "en";

export function ConsentModal({ patientName, patientAge, onConsent }: ConsentModalProps) {
    const [lang, setLang] = useState<Lang>("hi");
    const c = CONTENT[lang];
    const isMinor = patientAge !== undefined && patientAge < 18;

    return (
        // Full-screen overlay — cannot be dismissed by clicking outside
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 px-4">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="bg-teal-600 px-6 py-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                                <Mic className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-white leading-tight">{c.title}</h2>
                                <p className="text-teal-100 text-xs mt-0.5">{c.subtitle}</p>
                            </div>
                        </div>

                        {/* Language toggle */}
                        <div className="flex items-center bg-white/20 rounded-full p-0.5">
                            <button
                                onClick={() => setLang("hi")}
                                className={cn(
                                    "px-3 py-1 rounded-full text-xs font-bold transition-all",
                                    lang === "hi"
                                        ? "bg-white text-teal-700"
                                        : "text-white hover:bg-white/10"
                                )}
                            >
                                हिंदी
                            </button>
                            <button
                                onClick={() => setLang("en")}
                                className={cn(
                                    "px-3 py-1 rounded-full text-xs font-bold transition-all",
                                    lang === "en"
                                        ? "bg-white text-teal-700"
                                        : "text-white hover:bg-white/10"
                                )}
                            >
                                English
                            </button>
                        </div>
                    </div>
                </div>

                {/* Patient name */}
                <div className="px-6 pt-5 pb-3">
                    <p className="text-sm text-slate-500 font-medium">
                        Patient: <span className="text-slate-900 font-bold">{patientName}</span>
                    </p>

                    {/* Minor warning */}
                    {isMinor && (
                        <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                            <p className="text-amber-800 text-sm font-semibold">{c.minor}</p>
                        </div>
                    )}
                </div>

                {/* Consent points */}
                <div className="px-6 pb-4 space-y-3">
                    {c.points.map((point, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center shrink-0 mt-0.5">
                                <point.icon className="w-4 h-4 text-teal-600" />
                            </div>
                            <p className="text-slate-700 text-[15px] leading-snug pt-1">{point.text}</p>
                        </div>
                    ))}
                </div>

                {/* Question */}
                <div className="px-6 pb-2">
                    <p className="text-slate-900 font-bold text-base text-center">{c.question}</p>
                </div>

                {/* Action buttons */}
                <div className="px-6 pb-6 pt-3 space-y-3">
                    <Button
                        className="w-full h-14 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-base font-bold shadow-lg"
                        onClick={() => onConsent(true, lang)}
                    >
                        <ShieldCheck className="w-5 h-5 mr-2" />
                        {c.yes}
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full h-11 rounded-2xl text-slate-600 border-slate-200 text-sm font-medium"
                        onClick={() => onConsent(false, lang)}
                    >
                        {c.no}
                    </Button>
                </div>

                {/* DPDPA compliance note */}
                <div className="px-6 pb-5">
                    <p className="text-center text-[10px] text-slate-400 leading-relaxed">
                        Consent is recorded under DPDPA 2023. You may request deletion anytime.
                    </p>
                </div>
            </div>
        </div>
    );
}
