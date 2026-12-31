import { processWithSoundTouch } from '../audio/soundtouchOffline';
import type { RenderProgress } from '../audio/types';

export interface SoundTouchWorkerRequest {
  channels: Float32Array[];
  semitones: number;
  tempoPct: number;
}

export type SoundTouchWorkerResponse =
  | { type: 'progress'; progress: RenderProgress }
  | { type: 'done'; channels: Float32Array[]; elapsedMs: number }
  | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<SoundTouchWorkerRequest>) => {
  const start = performance.now();
  try {
    const output = processWithSoundTouch({
      ...event.data,
      onProgress: (progress) => {
        self.postMessage({ type: 'progress', progress } satisfies SoundTouchWorkerResponse);
      },
    });
    const transfer = output.map((buf) => buf.buffer);
    self.postMessage(
      { type: 'done', channels: output, elapsedMs: performance.now() - start } satisfies SoundTouchWorkerResponse,
      { transfer },
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies SoundTouchWorkerResponse);
  }
};
