"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import { cn } from "cn";

type LiveWaveformProps = Omit<HTMLAttributes<HTMLDivElement>, "onError"> & {
  active?: boolean;
  height?: number;
  onError?: (error: Error) => void;
};

/**
 * Adapted from ElevenLabs UI's Live Waveform component.
 * https://ui.elevenlabs.io/docs/components/live-waveform
 */
export function LiveWaveform({
  active = false,
  height = 56,
  onError,
  className,
  ...props
}: LiveWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let audioContext: AudioContext | null = null;
    let animationFrame = 0;
    let mediaStream: MediaStream | null = null;
    let cancelled = false;

    async function begin() {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            autoGainControl: true,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        if (cancelled) {
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }

        audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        audioContext.createMediaStreamSource(mediaStream).connect(analyser);

        await audioContext.resume();
        const samples = new Uint8Array(analyser.frequencyBinCount);
        const timeSamples = new Uint8Array(analyser.fftSize);
        let envelope = 0;
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) return;

        const draw = () => {
          const bounds = canvas.getBoundingClientRect();
          const ratio = window.devicePixelRatio || 1;
          const width = Math.max(1, Math.floor(bounds.width));
          const canvasHeight = Math.max(1, Math.floor(bounds.height));

          if (canvas.width !== width * ratio || canvas.height !== canvasHeight * ratio) {
            canvas.width = width * ratio;
            canvas.height = canvasHeight * ratio;
          }

          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          context.clearRect(0, 0, width, canvasHeight);
          analyser.getByteFrequencyData(samples);
          analyser.getByteTimeDomainData(timeSamples);
          let energy = 0;
          for (const sample of timeSamples) energy += ((sample - 128) / 128) ** 2;
          const rms = Math.sqrt(energy / timeSamples.length);
          const target = Math.min(1, Math.max(0, (rms - 0.012) * 7));
          envelope += (target - envelope) * (target > envelope ? 0.5 : 0.16);

          const barWidth = 3;
          const gap = 3;
          const count = Math.floor(width / (barWidth + gap));
          const center = canvasHeight / 2;
          context.fillStyle = getComputedStyle(canvas).color;

          // A quiet microphone is a continuous thin line; only measured audio creates bars.
          context.globalAlpha = 0.35;
          context.fillRect(0, center - 0.5, width, 1);
          for (let index = 0; index < count && envelope > 0.015; index += 1) {
            const sampleIndex = Math.floor((index / count) * samples.length);
            const strength = envelope * (0.3 + 0.7 * samples[sampleIndex] / 255);
            const barHeight = Math.max(1, strength * canvasHeight * 0.92);
            context.globalAlpha = 0.48 + strength * 0.52;
            context.beginPath();
            context.roundRect(index * (barWidth + gap), center - barHeight / 2, barWidth, barHeight, 2);
            context.fill();
          }

          context.globalAlpha = 1;
          animationFrame = requestAnimationFrame(draw);
        };

        draw();
      } catch (error) {
        onError?.(error instanceof Error ? error : new Error("Microphone unavailable"));
      }
    }

    void begin();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
      mediaStream?.getTracks().forEach((track) => track.stop());
      void audioContext?.close();
    };
  }, [active, onError]);

  return (
    <div
      role="img"
      aria-label={active ? "Live microphone waveform" : "Microphone waveform idle"}
      className={cn("relative w-full overflow-hidden", className)}
      style={{ height }}
      {...props}
    >
      <span className="absolute inset-x-0 top-1/2 border-t border-current opacity-20" />
      <canvas ref={canvasRef} aria-hidden="true" className="block size-full text-brand-primary" />
    </div>
  );
}
