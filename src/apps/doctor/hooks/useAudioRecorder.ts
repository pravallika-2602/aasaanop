import { useRef, useState, useCallback, useEffect } from "react";

export type RecorderState = "idle" | "requesting" | "recording" | "paused" | "stopped" | "error";

export interface UseAudioRecorderReturn {
    state: RecorderState;
    elapsedSeconds: number;
    audioBlob: Blob | null;
    analyserNode: AnalyserNode | null;
    error: string | null;
    startRecording: () => Promise<void>;
    pauseRecording: () => void;
    resumeRecording: () => void;
    stopRecording: () => Promise<Blob | null>;
    resetRecorder: () => void;
}

export function useAudioRecorder(): UseAudioRecorderReturn {
    const [state, setState] = useState<RecorderState>("idle");
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const streamRef = useRef<MediaStream | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const startTimeRef = useRef<number>(0);
    const pausedSecondsRef = useRef<number>(0);

    const clearTimer = () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };

    const startTimer = useCallback(() => {
        clearTimer();
        startTimeRef.current = Date.now() - pausedSecondsRef.current * 1000;
        timerRef.current = setInterval(() => {
            setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 500);
    }, []);

    const startRecording = useCallback(async () => {
        setError(null);
        setState("requesting");

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 16000,
                },
            });
            streamRef.current = stream;

            // Set up Web Audio API analyser for waveform
            const audioCtx = new AudioContext();
            audioCtxRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            setAnalyserNode(analyser);

            // Choose best supported MIME type
            const mimeType = getSupportedMimeType();
            const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            mediaRecorderRef.current = recorder;
            chunksRef.current = [];

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            recorder.onerror = () => {
                setError("Recording error occurred");
                setState("error");
                clearTimer();
            };

            // Request data every 5 seconds for real-time chunk availability
            recorder.start(5000);

            pausedSecondsRef.current = 0;
            setElapsedSeconds(0);
            startTimer();
            setState("recording");
        } catch (err) {
            const msg =
                err instanceof DOMException && err.name === "NotAllowedError"
                    ? "Microphone access denied. Please allow microphone in browser settings."
                    : err instanceof Error
                    ? err.message
                    : "Could not access microphone";
            setError(msg);
            setState("error");
        }
    }, [startTimer]);

    const pauseRecording = useCallback(() => {
        if (mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.pause();
            pausedSecondsRef.current = elapsedSeconds;
            clearTimer();
            setState("paused");
        }
    }, [elapsedSeconds]);

    const resumeRecording = useCallback(() => {
        if (mediaRecorderRef.current?.state === "paused") {
            mediaRecorderRef.current.resume();
            startTimer();
            setState("recording");
        }
    }, [startTimer]);

    const stopRecording = useCallback((): Promise<Blob | null> => {
        return new Promise((resolve) => {
            const recorder = mediaRecorderRef.current;
            if (!recorder || recorder.state === "inactive") {
                resolve(audioBlob);
                return;
            }

            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, {
                    type: recorder.mimeType || "audio/webm",
                });
                setAudioBlob(blob);
                setState("stopped");
                clearTimer();

                // Clean up stream tracks
                streamRef.current?.getTracks().forEach((t) => t.stop());
                audioCtxRef.current?.close();
                setAnalyserNode(null);

                resolve(blob);
            };

            recorder.stop();
        });
    }, [audioBlob]);

    const resetRecorder = useCallback(() => {
        clearTimer();
        streamRef.current?.getTracks().forEach((t) => t.stop());
        audioCtxRef.current?.close().catch(() => {});
        mediaRecorderRef.current = null;
        chunksRef.current = [];
        streamRef.current = null;
        audioCtxRef.current = null;
        pausedSecondsRef.current = 0;
        setElapsedSeconds(0);
        setAudioBlob(null);
        setAnalyserNode(null);
        setError(null);
        setState("idle");
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            clearTimer();
            streamRef.current?.getTracks().forEach((t) => t.stop());
            audioCtxRef.current?.close().catch(() => {});
        };
    }, []);

    return {
        state,
        elapsedSeconds,
        audioBlob,
        analyserNode,
        error,
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
        resetRecorder,
    };
}

function getSupportedMimeType(): string | null {
    const types = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
    ];
    for (const type of types) {
        if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return null;
}

export function formatElapsed(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
