import { encodeMp3 } from '../audio/mp3Encoder';

export interface Mp3WorkerRequest {
  channels: Float32Array[];
  sampleRate: number;
  kbps?: number;
}

export type Mp3WorkerResponse =
  | { type: 'progress'; progress: number }
  | { type: 'done'; mp3Bytes: Uint8Array }
  | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<Mp3WorkerRequest>) => {
  try {
    const { channels, sampleRate, kbps } = event.data;
    const mp3Bytes = encodeMp3(channels, sampleRate, {
      kbps,
      onProgress: (progress) => {
        self.postMessage({ type: 'progress', progress } satisfies Mp3WorkerResponse);
      },
    });
    self.postMessage({ type: 'done', mp3Bytes } satisfies Mp3WorkerResponse, {
      transfer: [mp3Bytes.buffer],
    });
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    } satisfies Mp3WorkerResponse);
  }
};
