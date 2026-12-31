import type {
  AudioEngineId,
  DecodedAudioData,
  ExportFormat,
  ProcessedAudioResult,
  RenderProgress,
  RenderSignature,
} from './types';
import { signaturesMatch, tempoPctToSpeedRatio } from './utils';
import { encodeWav } from './wavEncoder';
import { processWithSoundTouch } from './soundtouchOffline';
import type {
  RubberBandWorkerRequest,
  RubberBandWorkerResponse,
} from '../workers/rubberband.worker';
import type {
  SoundTouchWorkerRequest,
  SoundTouchWorkerResponse,
} from '../workers/soundtouch.worker';
import type { Mp3WorkerRequest, Mp3WorkerResponse } from '../workers/mp3.worker';

export class CancelledError extends Error {
  constructor() {
    super('작업이 취소되었습니다.');
    this.name = 'CancelledError';
  }
}

export class RenderService {
  private readonly cache = new Map<string, ProcessedAudioResult>();
  private readonly maxCacheEntries = 3;

  private makeCacheKey(sig: RenderSignature): string {
    return `${sig.fileId}::${sig.engine}::${sig.semitones}::${sig.tempoPct}`;
  }

  clearCacheForFile(fileId?: string): void {
    if (!fileId) {
      this.cache.clear();
      return;
    }
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${fileId}::`)) {
        this.cache.delete(key);
      }
    }
  }

  getCached(signature: RenderSignature): ProcessedAudioResult | null {
    const key = this.makeCacheKey(signature);
    const hit = this.cache.get(key) ?? null;
    if (hit && signaturesMatch(hit.signature, signature)) {
      // Touch LRU order
      this.cache.delete(key);
      this.cache.set(key, hit);
      return hit;
    }
    return null;
  }

  private putCache(result: ProcessedAudioResult): void {
    const key = this.makeCacheKey(result.signature);
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    this.cache.set(key, result);
    while (this.cache.size > this.maxCacheEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      } else {
        break;
      }
    }
  }

  async renderAudio(
    decoded: DecodedAudioData,
    signature: RenderSignature,
    options?: {
      signal?: AbortSignal;
      onProgress?: (p: RenderProgress) => void;
    },
  ): Promise<ProcessedAudioResult> {
    if (options?.signal?.aborted) {
      throw new CancelledError();
    }

    // Identity transform shortcut: bit-exact original channels
    if (signature.semitones === 0 && signature.tempoPct === 100) {
      return {
        signature,
        sampleRate: decoded.sampleRate,
        numberOfChannels: decoded.numberOfChannels,
        duration: decoded.duration,
        channels: decoded.channels,
        usedEngine: signature.engine,
        elapsedMs: 0,
      };
    }

    const cached = this.getCached(signature);
    if (cached) {
      return cached;
    }

    let usedEngine: AudioEngineId = signature.engine;
    let outputChannels: Float32Array[];
    let elapsedMs = 0;

    if (signature.engine === 'rubberband-r2' || signature.engine === 'rubberband-r3') {
      try {
        const res = await this.runRubberBandWorker(
          {
            channels: decoded.channels,
            sampleRate: decoded.sampleRate,
            semitones: signature.semitones,
            tempoPct: signature.tempoPct,
            finerEngine: signature.engine === 'rubberband-r3',
          },
          options?.signal,
          options?.onProgress,
        );
        outputChannels = res.channels;
        elapsedMs = res.elapsedMs;
      } catch (err) {
        if (err instanceof CancelledError) throw err;
        // Fallback cleanly to SoundTouchJS if WASM/Worker is blocked in restricted WebView
        usedEngine = 'soundtouch';
        const fallbackRes = await this.runSoundTouchWithFallback(
          {
            channels: decoded.channels,
            semitones: signature.semitones,
            tempoPct: signature.tempoPct,
          },
          options?.signal,
          options?.onProgress,
        );
        outputChannels = fallbackRes.channels;
        elapsedMs = fallbackRes.elapsedMs;
      }
    } else {
      const stRes = await this.runSoundTouchWithFallback(
        {
          channels: decoded.channels,
          semitones: signature.semitones,
          tempoPct: signature.tempoPct,
        },
        options?.signal,
        options?.onProgress,
      );
      outputChannels = stRes.channels;
      elapsedMs = stRes.elapsedMs;
    }

    const frameCount = outputChannels[0]?.length ?? 0;
    const expectedDuration =
      frameCount > 0
        ? frameCount / decoded.sampleRate
        : decoded.duration / tempoPctToSpeedRatio(signature.tempoPct);

    const result: ProcessedAudioResult = {
      signature,
      sampleRate: decoded.sampleRate,
      numberOfChannels: outputChannels.length,
      duration: expectedDuration,
      channels: outputChannels,
      usedEngine,
      elapsedMs,
    };

    this.putCache(result);
    return result;
  }

  async encodeExportBlob(
    channels: Float32Array[],
    sampleRate: number,
    format: ExportFormat,
    options?: {
      signal?: AbortSignal;
      onProgress?: (p: RenderProgress) => void;
    },
  ): Promise<Blob> {
    if (options?.signal?.aborted) {
      throw new CancelledError();
    }

    if (format === 'wav') {
      options?.onProgress?.({ phase: 'encoding', progress: 0.5, message: 'WAV 파일 생성 중...' });
      const wavBuffer = encodeWav(channels, sampleRate);
      options?.onProgress?.({ phase: 'encoding', progress: 1, message: 'WAV 파일 준비 완료' });
      return new Blob([wavBuffer], { type: 'audio/wav' });
    }

    const mp3Bytes = await this.runMp3Worker(
      { channels, sampleRate, kbps: 192 },
      options?.signal,
      (ratio) => {
        options?.onProgress?.({
          phase: 'encoding',
          progress: ratio,
          message: 'MP3 인코딩 중...',
        });
      },
    );
    return new Blob([mp3Bytes as Uint8Array<ArrayBuffer>], { type: 'audio/mpeg' });
  }

  private runRubberBandWorker(
    request: RubberBandWorkerRequest,
    signal?: AbortSignal,
    onProgress?: (p: RenderProgress) => void,
  ): Promise<{ channels: Float32Array[]; elapsedMs: number }> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL('../workers/rubberband.worker.ts', import.meta.url),
        { type: 'module' },
      );

      const cleanup = () => {
        signal?.removeEventListener('abort', onAbort);
        worker.terminate();
      };

      const onAbort = () => {
        cleanup();
        reject(new CancelledError());
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }
      signal?.addEventListener('abort', onAbort, { once: true });

      worker.onmessage = (e: MessageEvent<RubberBandWorkerResponse>) => {
        const msg = e.data;
        if (msg.type === 'progress') {
          onProgress?.(msg.progress);
        } else if (msg.type === 'done') {
          cleanup();
          resolve({ channels: msg.channels, elapsedMs: msg.elapsedMs });
        } else if (msg.type === 'error') {
          cleanup();
          reject(new Error(msg.message));
        }
      };

      worker.onerror = (err) => {
        cleanup();
        reject(new Error(err.message || 'Rubber Band 워커 실행 오류'));
      };

      worker.postMessage(request);
    });
  }

  private async runSoundTouchWithFallback(
    request: SoundTouchWorkerRequest,
    signal?: AbortSignal,
    onProgress?: (p: RenderProgress) => void,
  ): Promise<{ channels: Float32Array[]; elapsedMs: number }> {
    try {
      return await new Promise((resolve, reject) => {
        const worker = new Worker(
          new URL('../workers/soundtouch.worker.ts', import.meta.url),
          { type: 'module' },
        );

        const cleanup = () => {
          signal?.removeEventListener('abort', onAbort);
          worker.terminate();
        };

        const onAbort = () => {
          cleanup();
          reject(new CancelledError());
        };

        if (signal?.aborted) {
          onAbort();
          return;
        }
        signal?.addEventListener('abort', onAbort, { once: true });

        worker.onmessage = (e: MessageEvent<SoundTouchWorkerResponse>) => {
          const msg = e.data;
          if (msg.type === 'progress') {
            onProgress?.(msg.progress);
          } else if (msg.type === 'done') {
            cleanup();
            resolve({ channels: msg.channels, elapsedMs: msg.elapsedMs });
          } else if (msg.type === 'error') {
            cleanup();
            reject(new Error(msg.message));
          }
        };

        worker.onerror = (err) => {
          cleanup();
          reject(new Error(err.message || 'SoundTouch 워커 실행 오류'));
        };

        worker.postMessage(request);
      });
    } catch (err) {
      if (err instanceof CancelledError) throw err;
      // Direct main-thread fallback if Web Workers are blocked
      const start = performance.now();
      const channels = processWithSoundTouch({ ...request, onProgress });
      return { channels, elapsedMs: performance.now() - start };
    }
  }

  private runMp3Worker(
    request: Mp3WorkerRequest,
    signal?: AbortSignal,
    onProgress?: (progress: number) => void,
  ): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL('../workers/mp3.worker.ts', import.meta.url),
        { type: 'module' },
      );

      const cleanup = () => {
        signal?.removeEventListener('abort', onAbort);
        worker.terminate();
      };

      const onAbort = () => {
        cleanup();
        reject(new CancelledError());
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }
      signal?.addEventListener('abort', onAbort, { once: true });

      worker.onmessage = (e: MessageEvent<Mp3WorkerResponse>) => {
        const msg = e.data;
        if (msg.type === 'progress') {
          onProgress?.(msg.progress);
        } else if (msg.type === 'done') {
          cleanup();
          resolve(msg.mp3Bytes);
        } else if (msg.type === 'error') {
          cleanup();
          reject(new Error(msg.message));
        }
      };

      worker.onerror = (err) => {
        cleanup();
        reject(new Error(err.message || 'MP3 인코딩 워커 오류'));
      };

      worker.postMessage(request);
    });
  }
}
