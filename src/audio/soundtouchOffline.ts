import { SimpleFilter, SoundTouch, type SoundTouchSource } from 'soundtouchjs';
import type { RenderProgress } from './types';
import { semitonesToPitchScale, tempoPctToSpeedRatio } from './utils';

export interface SoundTouchProcessParams {
  channels: Float32Array[];
  semitones: number;
  tempoPct: number;
  onProgress?: (progress: RenderProgress) => void;
}

class ChannelArraySource implements SoundTouchSource {
  private readonly left: Float32Array;
  private readonly right: Float32Array;
  private readonly paddedLength: number;

  constructor(channels: Float32Array[], padFrames: number) {
    this.left = channels[0] ?? new Float32Array(0);
    this.right = channels.length > 1 ? channels[1] : this.left;
    this.paddedLength = this.left.length + padFrames;
  }

  extract(target: Float32Array, numFrames: number, position: number): number {
    const available = Math.max(0, Math.min(numFrames, this.paddedLength - position));
    for (let i = 0; i < available; i++) {
      const idx = position + i;
      if (idx < this.left.length) {
        target[i * 2] = this.left[idx];
        target[i * 2 + 1] = this.right[idx];
      } else {
        target[i * 2] = 0;
        target[i * 2 + 1] = 0;
      }
    }
    return available;
  }
}

export function processWithSoundTouch(params: SoundTouchProcessParams): Float32Array[] {
  const { channels, semitones, tempoPct, onProgress } = params;
  const numChannels = channels.length;
  const inputFrames = channels[0]?.length ?? 0;

  if (numChannels === 0 || inputFrames === 0) {
    return channels.map((c) => new Float32Array(c));
  }

  const speedRatio = tempoPctToSpeedRatio(tempoPct);
  const expectedOutputFrames = Math.max(1, Math.round(inputFrames / speedRatio));
  const tailPadFrames = 24576;

  const st = new SoundTouch();
  st.pitch = semitonesToPitchScale(semitones);
  st.tempo = speedRatio;

  const source = new ChannelArraySource(channels, tailPadFrames);
  const filter = new SimpleFilter(source, st);

  const blockFrames = 4096;
  const interleaved = new Float32Array(blockFrames * 2);
  const leftChunks: Float32Array[] = [];
  const rightChunks: Float32Array[] = [];
  let totalOutFrames = 0;
  let lastReport = 0;

  onProgress?.({ phase: 'processing', progress: 0, message: 'SoundTouch 변환 중...' });

  while (totalOutFrames < expectedOutputFrames) {
    const toRead = Math.min(blockFrames, expectedOutputFrames - totalOutFrames);
    const extracted = filter.extract(interleaved, toRead);
    if (extracted === 0) break;

    const lChunk = new Float32Array(extracted);
    const rChunk = numChannels > 1 ? new Float32Array(extracted) : null;
    for (let i = 0; i < extracted; i++) {
      lChunk[i] = interleaved[i * 2];
      if (rChunk) rChunk[i] = interleaved[i * 2 + 1];
    }
    leftChunks.push(lChunk);
    if (rChunk) rightChunks.push(rChunk);
    totalOutFrames += extracted;

    const now = Date.now();
    if (onProgress && now - lastReport >= 120) {
      lastReport = now;
      const ratio = Math.min(0.98, totalOutFrames / expectedOutputFrames);
      onProgress({ phase: 'processing', progress: ratio, message: 'SoundTouch 변환 중...' });
    }
  }

  onProgress?.({ phase: 'processing', progress: 1, message: '변환 완료' });

  const joinChunks = (chunks: Float32Array[]) => {
    const out = new Float32Array(totalOutFrames);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  };

  if (numChannels === 1) {
    return [joinChunks(leftChunks)];
  }
  return [joinChunks(leftChunks), joinChunks(rightChunks)];
}
