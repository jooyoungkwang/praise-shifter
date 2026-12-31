export type AudioEngineId = 'rubberband-r2' | 'rubberband-r3' | 'soundtouch';

export type ExportFormat = 'mp3' | 'wav';

export type PreviewSourceMode = 'original' | 'processed';

export interface RenderSignature {
  fileId: string;
  engine: AudioEngineId;
  semitones: number;
  tempoPct: number;
}

export interface DecodedAudioData {
  fileId: string;
  fileName: string;
  formatLabel: string;
  sampleRate: number;
  numberOfChannels: number;
  duration: number;
  channels: Float32Array[];
  peaks: number[];
}

export interface ProcessedAudioResult {
  signature: RenderSignature;
  sampleRate: number;
  numberOfChannels: number;
  duration: number;
  channels: Float32Array[];
  usedEngine: AudioEngineId;
  elapsedMs: number;
}

export interface RenderProgress {
  phase: 'studying' | 'processing' | 'encoding';
  progress: number; // 0..1
  message: string;
}

export interface AbLoopRange {
  pointA: number | null;
  pointB: number | null;
  enabled: boolean;
}
