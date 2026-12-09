"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import { cn } from "cn";

type PlaybackWaveformProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  active?: boolean;
  data: readonly number[];
  height?: number;
  reducedMotion?: boolean;
};

/**
 * Playback-focused adaptation of ElevenLabs UI's Scrolling Waveform.
 * https://ui.elevenlabs.io/docs/components/waveform
 */
export function PlaybackWaveform({
  active = false,
  data,
  height = 48,
  reducedMotion = false,
  className,
  ...props
}: PlaybackWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const travelRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let animationFrame: number | null = null;
    let previousTime: number | null = null;
    const barWidth = 3;
    const gap = 3;
    const step = barWidth + gap;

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

      const center = canvasHeight / 2;
      const barCount = Math.ceil(width / step) + 2;
      const color = getComputedStyle(canvas).color;
      const completedBars = Math.floor(travelRef.current / step);
      const remainder = travelRef.current % step;

      for (let index = -1; index < barCount; index += 1) {
        const dataIndex = ((index + completedBars) % data.length + data.length) % data.length;
        const value = data[dataIndex] ?? 0.2;
        const barHeight = Math.max(5, value * canvasHeight * 0.82);
        const x = index * step - remainder;

        context.fillStyle = color;
        context.globalAlpha = active ? 0.58 + value * 0.42 : 0.3 + value * 0.42;
        context.beginPath();
        context.roundRect(x, center - barHeight / 2, barWidth, barHeight, 2);
        context.fill();
      }

      context.globalAlpha = 1;
    };

    const tick = (time: number) => {
      if (previousTime !== null) {
        const elapsed = Math.min((time - previousTime) / 1000, 0.05);
        travelRef.current += elapsed * 18;
      }
      previousTime = time;
      draw();
      animationFrame = requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(draw);
    resizeObserver.observe(canvas);
    draw();

    if (active && !reducedMotion) {
      animationFrame = requestAnimationFrame(tick);
    }

    return () => {
      resizeObserver.disconnect();
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    };
  }, [active, data, reducedMotion]);

  return (
    <div
      role="img"
      aria-label={active ? "Audio waveform playing" : "Audio waveform paused"}
      className={cn("relative min-w-0 overflow-hidden", className)}
      style={{ height }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block size-full text-brand-primary"
      />
    </div>
  );
}
