// Pulling the song out of Lyria's reply, and the stand-in audio used in test mode.

/** Decode base64 to bytes. */
export function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s/g, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

type Block = { type?: string; data?: string; mime_type?: string; mimeType?: string };

/**
 * Find the audio in a Lyria interactions reply. The docs show it in two places:
 * `steps[].content[]` blocks of type "audio" (REST example), and `output_audio` (SDK).
 * Returns null if neither is present, so the caller can report what came back.
 */
export function findAudio(reply: unknown): { data: string; mime: string } | null {
  const r = reply as { steps?: { type?: string; content?: Block[] }[]; output_audio?: Block; outputs?: Block[] };
  const candidates: Block[] = [];
  for (const step of r?.steps ?? []) for (const b of step?.content ?? []) candidates.push(b);
  if (r?.output_audio) candidates.push({ type: "audio", ...r.output_audio });
  for (const b of r?.outputs ?? []) candidates.push(b);
  const hit = candidates.find((b) => b?.type === "audio" && typeof b.data === "string" && b.data.length > 0);
  if (!hit) return null;
  return { data: hit.data!, mime: hit.mime_type ?? hit.mimeType ?? "audio/mpeg" };
}

/** A short, quiet two-note WAV for test mode, so the page can be driven without paying. */
export function testTone(seconds = 3): Uint8Array {
  const rate = 8000;
  const n = rate * seconds;
  const buf = new Uint8Array(44 + n);
  const dv = new DataView(buf.buffer);
  const w = (o: number, s: string) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); dv.setUint32(4, 36 + n, true); w(8, "WAVE");
  w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  w(36, "data"); dv.setUint32(40, n, true);
  for (let i = 0; i < n; i++) {
    const f = i < n / 2 ? 440 : 554;
    buf[44 + i] = 128 + Math.round(20 * Math.sin((2 * Math.PI * f * i) / rate));
  }
  return buf;
}
