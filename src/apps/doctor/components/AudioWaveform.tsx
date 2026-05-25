import { useEffect, useRef } from "react";

interface AudioWaveformProps {
    analyserNode: AnalyserNode | null;
    isActive: boolean;
    barColor?: string;
    height?: number;
}

export function AudioWaveform({
    analyserNode,
    isActive,
    barColor = "#0D9488",
    height = 48,
}: AudioWaveformProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rafRef = useRef<number | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const draw = () => {
            rafRef.current = requestAnimationFrame(draw);

            const width = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, width, h);

            if (!analyserNode || !isActive) {
                // Draw flat idle line
                ctx.strokeStyle = "#e2e8f0";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, h / 2);
                ctx.lineTo(width, h / 2);
                ctx.stroke();
                return;
            }

            const bufferLength = analyserNode.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            analyserNode.getByteFrequencyData(dataArray);

            const barWidth = Math.max(2, Math.floor((width / bufferLength) * 2));
            const gap = 2;
            const totalBars = Math.floor(width / (barWidth + gap));

            let x = 0;
            for (let i = 0; i < totalBars; i++) {
                const dataIndex = Math.floor((i / totalBars) * bufferLength);
                const value = dataArray[dataIndex] / 255;
                const barHeight = Math.max(3, value * h * 0.9);

                ctx.fillStyle = barColor;
                ctx.globalAlpha = 0.7 + value * 0.3;
                ctx.beginPath();
                ctx.roundRect(x, (h - barHeight) / 2, barWidth, barHeight, 2);
                ctx.fill();
                x += barWidth + gap;
            }
            ctx.globalAlpha = 1;
        };

        draw();

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [analyserNode, isActive, barColor]);

    return (
        <canvas
            ref={canvasRef}
            width={280}
            height={height}
            className="w-full rounded-lg"
            style={{ height }}
        />
    );
}
