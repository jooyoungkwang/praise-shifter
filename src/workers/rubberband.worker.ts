import { RubberBandInterface } from 'rubberband-wasm';
import wasmUrl from 'rubberband-wasm/dist/rubberband.wasm?url';
import { processWithRubberBand } from '../audio/rubberbandOffline';
import type { RenderProgress } from '../audio/types';

export interface RubberBandWorkerRequest {
  channels: Float32Array[];
  sampleRate: number;
  semitones: number;
  tempoPct: number;
  finerEngine?: boolean;
}

export type RubberBandWorkerResponse =
  | { type: 'progress'; progress: RenderProgress }
  | { type: 'done'; channels: Float32Array[]; elapsedMs: number }
  | { type: 'error'; message: string };

let apiPromise: Promise<RubberBandInterface> | null = null;

async function getApi(): Promise<RubberBandInterface> {
  if (!apiPromise) {
    apiPromise = (async () => {
      const response = await fetch(wasmUrl);
      if (!response.ok) {
        throw new Error(`WASM 로드 실패 (${response.status})`);
      }
      const bytes = await response.arrayBuffer();
      const module = await WebAssembly.compile(bytes);
      return RubberBandInterface.initialize(module);
    })();
  }
  return apiPromise;
}

self.onmessage = async (event: MessageEvent<RubberBandWorkerRequest>) => {
  const start = performance.now();
  try {
    const rbApi = await getApi();
    const output = processWithRubberBand(rbApi, {
      ...event.data,
      onProgress: (progress) => {
        self.postMessage({ type: 'progress', progress } satisfies RubberBandWorkerResponse);
      },
    });
    const transfer = output.map((buf) => buf.buffer);
    self.postMessage(
      { type: 'done', channels: output, elapsedMs: performance.now() - start } satisfies RubberBandWorkerResponse,
      { transfer },
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies RubberBandWorkerResponse);
  }
};
