"use client";

import type { ReactNode } from "react";
import { Microphone, Stop } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { LiveWaveform } from "@/components/ui/live-waveform";

export type VoiceButtonState = "idle" | "recording" | "error";

type VoiceButtonProps = {
  state?: VoiceButtonState;
  label?: ReactNode;
  onPress?: () => void;
  onMicrophoneError?: (error: Error) => void;
};

/**
 * Justice Intake-styled composition of ElevenLabs UI's Voice Button and Live Waveform.
 * https://ui.elevenlabs.io/docs/components/voice-button
 */
export function VoiceButton({
  state = "idle",
  label = "Start speaking",
  onPress,
  onMicrophoneError,
}: VoiceButtonProps) {
  const isRecording = state === "recording";

  return (
    <Button
      type="button"
      variant={isRecording ? "default" : "outline"}
      size="lg"
      onClick={onPress}
      aria-pressed={isRecording}
      className="w-full justify-between gap-4 px-4"
    >
      <span className="inline-flex items-center gap-2">
        {isRecording ? <Stop weight="fill" /> : <Microphone weight="bold" />}
        {isRecording ? "Stop listening" : label}
      </span>
      <span className="w-28 overflow-hidden rounded-md bg-brand-blue-surface px-2 text-brand-primary sm:w-36">
        <LiveWaveform active={isRecording} height={28} onError={onMicrophoneError} />
      </span>
    </Button>
  );
}
