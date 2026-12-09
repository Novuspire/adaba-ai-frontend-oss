import { expect, it } from "vitest";
import { wavSections } from "./wav";
it("preserves every sample of a long recording while dividing transfers", async () => {
  const samples = 245 * 16000;
  const bytes = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(bytes);
  view.setUint32(24, 16000, true);
  for (let i = 0; i < samples; i++) view.setInt16(44 + i * 2, i % 100, true);
  const sections = await wavSections(new Blob([bytes]));
  expect(sections.length).toBeGreaterThan(1);
  const data = await Promise.all(sections.map(section => section.arrayBuffer()));
  expect(data.reduce((sum, section) => sum + section.byteLength - 44, 0)).toBe(samples * 2);
  let offset = 0;
  for (const section of data) {
    expect(section.byteLength).toBeLessThanOrEqual(44 + 120 * 16000 * 2);
    const part = new Uint8Array(section, 44);
    expect(Buffer.compare(Buffer.from(part), Buffer.from(bytes, 44 + offset, part.length))).toBe(0);
    offset += part.length;
  }
});
