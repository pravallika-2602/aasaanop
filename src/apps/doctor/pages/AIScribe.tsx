import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
    Mic,
    MicOff,
    Pause,
    Square,
    ArrowLeft,
    Loader2,
    CheckCircle2,
    AlertCircle,
    Volume2,
    Play,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { authService } from "@/modules/auth/auth.service";
import { scribeService, type SOAPNotes } from "@/modules/doctor/scribe.service";
import { useAudioRecorder, formatElapsed } from "@/apps/doctor/hooks/useAudioRecorder";
import { ConsentModal } from "@/apps/doctor/components/ConsentModal";
import { AudioWaveform } from "@/apps/doctor/components/AudioWaveform";
import { SOAPNotesReview } from "@/apps/doctor/components/SOAPNotesReview";

// ---------------------------------------------------------------
// Types
// ---------------------------------------------------------------
type PageStep =
    | "checking"       // verifying session / subscription
    | "consent"        // patient consent screen
    | "no-consent"     // patient declined
    | "recording"      // live recording
    | "processing"     // uploading + transcribing + generating
    | "review"         // doctor reviews SOAP notes
    | "saved"          // notes saved
    | "error";         // unrecoverable error

// ---------------------------------------------------------------
// AIScribe Page
// ---------------------------------------------------------------
export default function AIScribe() {
    const { id: appointmentId } = useParams<{ id: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { toast } = useToast();

    const patientName = decodeURIComponent(searchParams.get("patient") || "Patient");
    const source = (searchParams.get("source") || "marketplace") as "marketplace" | "walkin";
    const patientAge = searchParams.get("age") ? Number(searchParams.get("age")) : undefined;
    const specialty = searchParams.get("specialty") || "general";
    const language = (searchParams.get("lang") || "hi") as "hi" | "en";

    const [step, setStep] = useState<PageStep>("checking");
    const [doctorId, setDoctorId] = useState<string>("");
    const [consultationId, setConsultationId] = useState<string>("");
    const [transcript, setTranscript] = useState<string>("");
    const [soapNotes, setSOAPNotes] = useState<SOAPNotes | null>(null);
    const [errorMsg, setErrorMsg] = useState<string>("");
    const [isSaving, setIsSaving] = useState(false);
    const [processingStep, setProcessingStep] = useState<"uploading" | "transcribing" | "generating">("uploading");

    const audioBlobRef = useRef<Blob | null>(null);

    const {
        state: recorderState,
        elapsedSeconds,
        analyserNode,
        error: recorderError,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        resetRecorder,
    } = useAudioRecorder();

    // ── Step 1: Verify session on mount ──
    useEffect(() => {
        const verify = async () => {
            try {
                const { data: { session } } = await authService.getSession();
                const did = session?.user.app_metadata?.doctor_id || session?.user.user_metadata?.doctor_id;
                if (!did) {
                    navigate("/doctor/login");
                    return;
                }
                setDoctorId(did);

                // Create a new consultation record
                const { data: consult, error } = await scribeService.createConsultation({
                    doctorId: did,
                    appointmentId: appointmentId || undefined,
                    appointmentSource: source,
                });

                if (error || !consult) {
                    setErrorMsg("Could not initialize consultation session.");
                    setStep("error");
                    return;
                }

                setConsultationId(consult.id);
                setStep("consent");
            } catch (err) {
                setErrorMsg("Session verification failed.");
                setStep("error");
            }
        };
        verify();
    }, [appointmentId, source, navigate]);

    // ── Handle recorder errors ──
    useEffect(() => {
        if (recorderError) {
            toast({ title: "Recording error", description: recorderError, variant: "destructive" });
        }
    }, [recorderError, toast]);

    // ── Step 2: Handle consent ──
    const handleConsent = useCallback(
        async (given: boolean, lang: "hi" | "en") => {
            await scribeService.recordConsent({
                consultationId,
                doctorId,
                consentGiven: given,
                language: lang,
                userAgent: navigator.userAgent,
            });

            if (!given) {
                setStep("no-consent");
                return;
            }

            // Start recording immediately after consent
            await startRecording();
            setStep("recording");
        },
        [consultationId, doctorId, startRecording]
    );

    // ── Step 3: Stop recording and process ──
    const handleEndConsultation = useCallback(async () => {
        const blob = await stopRecording();
        if (!blob || blob.size === 0) {
            toast({ title: "No audio captured", variant: "destructive" });
            return;
        }

        audioBlobRef.current = blob;
        await scribeService.endRecording(consultationId, elapsedSeconds);
        setStep("processing");
        setProcessingStep("uploading");

        try {
            // Upload audio to Supabase Storage
            const { error: uploadErr } = await scribeService.uploadAudio({
                consultationId,
                doctorId,
                audioBlob: blob,
            });

            if (uploadErr) {
                toast({ title: "Audio upload failed", description: uploadErr.message, variant: "destructive" });
                // Continue — transcript can still be attempted
            }

            setProcessingStep("transcribing");

            // Transcribe with Whisper
            const { transcript: tx, error: txErr } = await scribeService.transcribeAudio({
                consultationId,
                audioBlob: blob,
                language,
            });

            if (txErr || !tx) {
                toast({
                    title: "Transcription failed",
                    description: txErr?.message || "Could not transcribe audio",
                    variant: "destructive",
                });
                // Let doctor proceed to manual notes
                setTranscript("");
                setStep("review");
                setSOAPNotes(getEmptySOAP());
                return;
            }

            setTranscript(tx);
            setProcessingStep("generating");

            // Generate SOAP notes with Claude
            const { notes, error: soapErr } = await scribeService.generateSOAPNotes({
                consultationId,
                transcript: tx,
                language,
                specialty,
            });

            if (soapErr || !notes) {
                toast({
                    title: "SOAP note generation failed",
                    description: "Transcript saved. Please type notes manually.",
                    variant: "destructive",
                });
                setSOAPNotes(getEmptySOAP());
                setStep("review");
                return;
            }

            setSOAPNotes(notes);
            setStep("review");
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Processing failed";
            setErrorMsg(msg);
            setStep("error");
        }
    }, [
        stopRecording,
        elapsedSeconds,
        consultationId,
        doctorId,
        language,
        specialty,
        toast,
    ]);

    // ── Step 4: Save notes ──
    const handleSaveNotes = useCallback(
        async (notes: SOAPNotes, wasEdited: boolean) => {
            setIsSaving(true);
            try {
                const { error } = await scribeService.saveSOAPNotes({
                    consultationId,
                    notes,
                    wasEdited,
                });

                if (error) throw error;

                // Auto-schedule follow-up if detected
                if (notes.follow_up_days > 0 && notes.follow_up_date) {
                    toast({ title: "Follow-up date set", description: `Scheduled for ${notes.follow_up_date}` });
                }

                setStep("saved");
                toast({ title: "Notes saved to patient record" });
            } catch (err) {
                toast({
                    title: "Save failed",
                    description: err instanceof Error ? err.message : "Could not save notes",
                    variant: "destructive",
                });
            } finally {
                setIsSaving(false);
            }
        },
        [consultationId, toast]
    );

    const handleDiscard = useCallback(() => {
        if (window.confirm("Discard AI notes? You will need to type notes manually.")) {
            navigate(-1);
        }
    }, [navigate]);

    // ── Render ──

    if (step === "checking") {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center space-y-3">
                    <Loader2 className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
                    <p className="text-sm text-slate-500">Initializing AI Scribe...</p>
                </div>
            </div>
        );
    }

    if (step === "consent") {
        return (
            <ConsentModal
                patientName={patientName}
                patientAge={patientAge}
                onConsent={handleConsent}
            />
        );
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Top bar */}
            <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-3 max-w-5xl mx-auto">
                    {step !== "recording" && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            onClick={() => navigate(-1)}
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    )}
                    <div className="flex-1 min-w-0">
                        <h1 className="text-base font-bold text-slate-900 truncate">
                            AI Scribe — {patientName}
                        </h1>
                        <p className="text-xs text-slate-500 capitalize">{specialty} · {source}</p>
                    </div>

                    {/* Recording indicator */}
                    {step === "recording" && (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 border border-red-200 rounded-full">
                            <span className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600" />
                            </span>
                            <span className="text-xs font-bold text-red-700 tabular-nums">
                                {formatElapsed(elapsedSeconds)}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
                {/* ── NO CONSENT ── */}
                {step === "no-consent" && (
                    <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
                        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
                            <MicOff className="w-8 h-8 text-slate-400" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-800">Recording Not Started</h2>
                        <p className="text-sm text-slate-500 text-center max-w-xs">
                            Patient declined recording. You can type consultation notes manually in the appointment detail page.
                        </p>
                        <Button onClick={() => navigate(-1)} variant="outline" className="rounded-xl">
                            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Appointment
                        </Button>
                    </div>
                )}

                {/* ── RECORDING ── */}
                {step === "recording" && (
                    <div className="space-y-5">
                        {/* Waveform card */}
                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                                    <Mic className="w-5 h-5 text-red-600" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-slate-900">
                                        Recording chal rahi hai / Recording in progress
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Elapsed: {formatElapsed(elapsedSeconds)}
                                    </p>
                                </div>
                            </div>

                            <AudioWaveform
                                analyserNode={analyserNode}
                                isActive={recorderState === "recording"}
                                barColor="#DC2626"
                                height={56}
                            />

                            <p className="text-xs text-center text-slate-400 mt-3">
                                Speak naturally — AI will transcribe the conversation
                            </p>
                        </div>

                        {/* Recording controls */}
                        <div className="flex gap-3">
                            {recorderState === "recording" ? (
                                <Button
                                    variant="outline"
                                    className="flex-1 h-12 rounded-2xl border-amber-200 text-amber-700 hover:bg-amber-50"
                                    onClick={pauseRecording}
                                >
                                    <Pause className="w-4 h-4 mr-2" /> Pause
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    className="flex-1 h-12 rounded-2xl border-teal-200 text-teal-700 hover:bg-teal-50"
                                    onClick={resumeRecording}
                                >
                                    <Play className="w-4 h-4 mr-2" /> Resume
                                </Button>
                            )}

                            <Button
                                className="flex-1 h-12 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold"
                                onClick={handleEndConsultation}
                            >
                                <Square className="w-4 h-4 mr-2 fill-white" />
                                End Consultation
                            </Button>
                        </div>

                        <div className="bg-slate-50 rounded-xl border p-4">
                            <p className="text-xs text-slate-500 text-center leading-relaxed">
                                Audio is being captured. Click <strong>End Consultation</strong> when done.
                                <br />
                                Transcription and SOAP notes will be generated automatically.
                            </p>
                        </div>
                    </div>
                )}

                {/* ── PROCESSING ── */}
                {step === "processing" && (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
                        <div className="relative">
                            <div className="w-20 h-20 rounded-full bg-teal-50 flex items-center justify-center">
                                <Loader2 className="w-10 h-10 animate-spin text-teal-600" />
                            </div>
                        </div>

                        <div className="text-center space-y-2">
                            <h2 className="text-lg font-bold text-slate-900">
                                Notes ban rahi hain... / Processing Notes
                            </h2>

                            <div className="space-y-1">
                                <ProcessingStep
                                    label="Uploading audio"
                                    done={processingStep !== "uploading"}
                                    active={processingStep === "uploading"}
                                />
                                <ProcessingStep
                                    label="Transcribing with Whisper AI (Hindi)"
                                    done={processingStep === "generating"}
                                    active={processingStep === "transcribing"}
                                />
                                <ProcessingStep
                                    label="Generating SOAP notes with Claude AI"
                                    done={false}
                                    active={processingStep === "generating"}
                                />
                            </div>
                        </div>

                        <p className="text-xs text-slate-400 text-center max-w-xs">
                            This usually takes 30–45 seconds. Please wait.
                        </p>
                    </div>
                )}

                {/* ── REVIEW ── */}
                {step === "review" && soapNotes && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 p-3 bg-teal-50 border border-teal-200 rounded-xl">
                            <Volume2 className="w-4 h-4 text-teal-600 shrink-0" />
                            <p className="text-sm text-teal-800 font-medium">
                                AI notes generated. Review and edit before saving.
                            </p>
                        </div>

                        <SOAPNotesReview
                            notes={soapNotes}
                            transcript={transcript}
                            isLoading={isSaving}
                            onSave={handleSaveNotes}
                            onDiscard={handleDiscard}
                        />
                    </div>
                )}

                {/* ── SAVED ── */}
                {step === "saved" && (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-5">
                        <div className="w-20 h-20 rounded-full bg-teal-50 flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-teal-600" />
                        </div>
                        <div className="text-center space-y-2">
                            <h2 className="text-xl font-bold text-slate-900">Notes Saved!</h2>
                            <p className="text-sm text-slate-500">
                                SOAP notes have been added to {patientName}'s permanent record.
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 w-full max-w-xs">
                            <Button
                                className="w-full h-12 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white"
                                onClick={() => navigate(-1)}
                            >
                                Back to Schedule
                            </Button>
                            {appointmentId && (
                                <Button
                                    variant="outline"
                                    className="w-full h-12 rounded-2xl"
                                    onClick={() => navigate(`/doctor/appointments/${appointmentId}`)}
                                >
                                    View Appointment Details
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* ── ERROR ── */}
                {step === "error" && (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
                            <AlertCircle className="w-8 h-8 text-red-600" />
                        </div>
                        <h2 className="text-lg font-bold text-slate-800">Something went wrong</h2>
                        <p className="text-sm text-slate-500 text-center max-w-xs">{errorMsg}</p>
                        <div className="flex gap-3">
                            <Button
                                variant="outline"
                                className="rounded-xl"
                                onClick={() => {
                                    resetRecorder();
                                    setStep("consent");
                                }}
                            >
                                Try Again
                            </Button>
                            <Button className="rounded-xl" onClick={() => navigate(-1)}>
                                <ArrowLeft className="w-4 h-4 mr-2" /> Back
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Small helper component ──
function ProcessingStep({
    label,
    done,
    active,
}: {
    label: string;
    done: boolean;
    active: boolean;
}) {
    return (
        <div className="flex items-center gap-2">
            {done ? (
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            ) : active ? (
                <Loader2 className="w-4 h-4 animate-spin text-teal-600 shrink-0" />
            ) : (
                <div className="w-4 h-4 rounded-full border-2 border-slate-200 shrink-0" />
            )}
            <span
                className={`text-sm ${
                    done
                        ? "text-teal-700 font-medium"
                        : active
                        ? "text-slate-900 font-semibold"
                        : "text-slate-400"
                }`}
            >
                {label}
            </span>
        </div>
    );
}

function getEmptySOAP(): SOAPNotes {
    return {
        subjective: "",
        objective: "",
        assessment: "",
        plan: "",
        chief_complaint: "",
        medicines: [],
        conditions: [],
        tests_ordered: [],
        follow_up_days: 0,
        follow_up_date: null,
        patient_summary_hindi: "",
    };
}
