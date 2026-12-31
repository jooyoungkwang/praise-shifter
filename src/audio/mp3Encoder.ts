import { Mp3Encoder } from '@breezystack/lamejs';

export function float32ToInt16(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return output;
}

export function encodeMp3(
  channels: Float32Array[],
  sampleRate: number,
  options?: { kbps?: number; onProgress?: (progress: number) => void },
): Uint8Array {
  const numChannels = channels.length >= 2 ? 2 : 1;
  const kbps = options?.kbps ?? 192;
  const encoder = new Mp3Encoder(numChannels, sampleRate, kbps);

  const left16 = float32ToInt16(channels[0] ?? new Float32Array(0));
  const right16 = numChannels === 2 ? float32ToInt16(channels[1]) : undefined;

  const sampleBlockSize = 1152;
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for (let i = 0; i < left16.length; i += sampleBlockSize) {
    const leftChunk = left16.subarray(i, i + sampleBlockSize);
    const mp3buf =
      numChannels === 2 && right16
        ? encoder.encodeBuffer(leftChunk, right16.subarray(i, i + sampleBlockSize))
        : encoder.encodeBuffer(leftChunk);

    if (mp3buf.length > 0) {
      chunks.push(mp3buf);
      totalBytes += mp3buf.length;
    }

    if (options?.onProgress && left16.length > 0) {
      options.onProgress(Math.min(0.98, (i + sampleBlockSize) / left16.length));
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    chunks.push(endBuf);
    totalBytes += endBuf.length;
  }

  options?.onProgress?.(1);

  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
