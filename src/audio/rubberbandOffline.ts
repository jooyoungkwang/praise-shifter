import { RubberBandInterface, RubberBandOption } from 'rubberband-wasm';
import type { RenderProgress } from './types';
import { semitonesToPitchScale, tempoPctToSpeedRatio } from './utils';

export interface RubberBandProcessParams {
  channels: Float32Array[];
  sampleRate: number;
  semitones: number;
  tempoPct: number;
  finerEngine?: boolean;
  onProgress?: (progress: RenderProgress) => void;
}

function concatChunks(chunks: Float32Array[], totalLength: number): Float32Array {
  const out = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function processWithRubberBand(
  rbApi: RubberBandInterface,
  params: RubberBandProcessParams,
): Float32Array[] {
  const { channels, sampleRate, semitones, tempoPct, finerEngine = false, onProgress } = params;
  const numChannels = channels.length;
  const inputFrames = channels[0]?.length ?? 0;

  if (numChannels === 0 || inputFrames === 0) {
    return channels.map((c) => new Float32Array(c));
  }

  const pitchScale = semitonesToPitchScale(semitones);
  const speedRatio = tempoPctToSpeedRatio(tempoPct);
  const timeRatio = 1 / speedRatio;

  let options =
    RubberBandOption.RubberBandOptionProcessOffline |
    RubberBandOption.RubberBandOptionPitchHighQuality |
    RubberBandOption.RubberBandOptionChannelsTogether;

  if (finerEngine) {
    options |= RubberBandOption.RubberBandOptionEngineFiner;
  }

  const state = rbApi.rubberband_new(sampleRate, numChannels, options, timeRatio, pitchScale);
  const samplesRequired = Math.max(256, rbApi.rubberband_get_samples_required(state));

  const channelArrayPtr = rbApi.malloc(numChannels * 4);
  const channelDataPtrs: number[] = [];

  try {
    for (let ch = 0; ch < numChannels; ch++) {
      const ptr = rbApi.malloc(samplesRequired * 4);
      channelDataPtrs.push(ptr);
      rbApi.memWritePtr(channelArrayPtr + ch * 4, ptr);
    }

    rbApi.rubberband_set_expected_input_duration(state, inputFrames);

    let lastReport = 0;
    const report = (phase: RenderProgress['phase'], progress: number, message: string, force = false) => {
      if (!onProgress) return;
      const now = Date.now();
      if (force || now - lastReport >= 120) {
        lastReport = now;
        onProgress({ phase, progress, message });
      }
    };

    report('studying', 0, '음원 분석 중...', true);
    let read = 0;
    while (read < inputFrames) {
      const n = Math.min(samplesRequired, inputFrames - read);
      for (let ch = 0; ch < numChannels; ch++) {
        rbApi.memWrite(channelDataPtrs[ch], channels[ch].subarray(read, read + n));
      }
      read += n;
      rbApi.rubberband_study(state, channelArrayPtr, n, read >= inputFrames ? 1 : 0);
      report('studying', (read / inputFrames) * 0.15, '음원 분석 중...');
    }

    const outputChunks: Float32Array[][] = Array.from({ length: numChannels }, () => []);
    let totalRetrieved = 0;

    const drainAvailable = (finalDrain: boolean) => {
      while (true) {
        const avail = rbApi.rubberband_available(state);
        if (avail < 1) break;
        if (!finalDrain && avail < samplesRequired) break;
        const toTake = Math.min(samplesRequired, avail);
        const received = rbApi.rubberband_retrieve(state, channelArrayPtr, toTake);
        if (received <= 0) break;
        for (let ch = 0; ch < numChannels; ch++) {
          outputChunks[ch].push(new Float32Array(rbApi.memReadF32(channelDataPtrs[ch], received)));
        }
        totalRetrieved += received;
      }
    };

    report('processing', 0.15, '음정·속도 변환 중...', true);
    read = 0;
    while (read < inputFrames) {
      const n = Math.min(samplesRequired, inputFrames - read);
      for (let ch = 0; ch < numChannels; ch++) {
        rbApi.memWrite(channelDataPtrs[ch], channels[ch].subarray(read, read + n));
      }
      read += n;
      const isFinal = read >= inputFrames ? 1 : 0;
      rbApi.rubberband_process(state, channelArrayPtr, n, isFinal);
      drainAvailable(false);
      report('processing', 0.15 + (read / inputFrames) * 0.85, '음정·속도 변환 중...');
    }

    drainAvailable(true);
    report('processing', 1, '변환 완료', true);

    return outputChunks.map((chunks) => concatChunks(chunks, totalRetrieved));
  } finally {
    for (const ptr of channelDataPtrs) {
      rbApi.free(ptr);
    }
    rbApi.free(channelArrayPtr);
    rbApi.rubberband_delete(state);
  }
}
