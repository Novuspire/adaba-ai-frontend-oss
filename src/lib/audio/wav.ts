/** Encode a browser recording as mono PCM WAV accepted by CFA's upload service. */
export async function recordingToWav(recording: Blob): Promise<Blob> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await recording.arrayBuffer());
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
    const source = offline.createBufferSource(); source.buffer = decoded;
    source.connect(offline.destination); source.start();
    const audio = await offline.startRendering();
    const length = audio.length;
    const bytes = new ArrayBuffer(44 + length * 2);
    const view = new DataView(bytes);
    const write = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };
    write(0, "RIFF"); view.setUint32(4, bytes.byteLength - 8, true);
    write(8, "WAVEfmt "); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, audio.sampleRate, true); view.setUint32(28, audio.sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    write(36, "data"); view.setUint32(40, length * 2, true);
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    for (let i = 0; i < length; i++) {
      const sample = Math.max(-1, Math.min(1, channels.reduce((sum, channel) => sum + channel[i], 0) / channels.length));
      view.setInt16(44 + i * 2, sample * (sample < 0 ? 32768 : 32767), true);
    }
    return new Blob([bytes], { type: "audio/wav" });
  } finally { await context.close(); }
}

/** Split a complete PCM recording near quiet boundaries, preserving all samples in order. */
export async function wavSections(wav: Blob): Promise<Blob[]> {
  const bytes = await wav.arrayBuffer();
  const data = new DataView(bytes);
  const sampleCount = (bytes.byteLength - 44) / 2;
  const sections: Blob[] = [];
  let start = 0;
  while (start < sampleCount) {
    let end = Math.min(start + 120 * 16000, sampleCount);
    if (end < sampleCount) {
      let quietest = Infinity;
      const boundary = end;
      for (let candidate = boundary - 5 * 16000; candidate < boundary - 160; candidate += 160) {
        let energy = 0;
        for (let i = candidate; i < candidate + 160; i++) energy += Math.abs(data.getInt16(44 + i * 2, true));
        if (energy < quietest) { quietest = energy; end = candidate + 80; }
      }
    }
    const header = bytes.slice(0, 44);
    const view = new DataView(header);
    const length = (end - start) * 2;
    view.setUint32(4, 36 + length, true); view.setUint32(40, length, true);
    sections.push(new Blob([header, bytes.slice(44 + start * 2, 44 + end * 2)], { type: "audio/wav" }));
    start = end;
  }
  return sections;
}
