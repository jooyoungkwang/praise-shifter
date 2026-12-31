import { AudioEngineId, PreviewSourceMode } from '../audio/types';
import { toOriginalTime, toRenderedTime } from '../audio/utils';

export interface AudioPlayerCallbacks {
  onTimeUpdate: (originalTime: number) => void;
  onPlayStateChange: (playing: boolean) => void;
}

export class WebAudioPlayer {
  private ctx: AudioContext | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private rafId: number | null = null;

  private originalBuffer: AudioBuffer | null = null;
  private processedBuffer: AudioBuffer | null = null;

  private mode: PreviewSourceMode = 'processed';
  private tempoPct = 100;
  private currentOriginalTime = 0;
  private playing = false;

  private playStartedCtxTime = 0;
  private playStartOriginalTime = 0;

  private pointA: number | null = null;
  private pointB: number | null = null;
  private abEnabled = false;

  private readonly callbacks: AudioPlayerCallbacks;

  constructor(callbacks: AudioPlayerCallbacks) {
    this.callbacks = callbacks;
  }

  async ensureContextUnlocked(): Promise<AudioContext> {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    // iOS / KakaoTalk WebView unlock: play a silent 1-sample buffer inside user gesture
    try {
      const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
      src.stop(this.ctx.currentTime + 0.001);
    } catch {
      // Ignore if context handles unlock natively
    }
    return this.ctx;
  }

  getAudioContext(): Promise<AudioContext> {
    return this.ensureContextUnlocked();
  }

  setOriginalAudio(buffer: AudioBuffer): void {
    this.stop();
    this.originalBuffer = buffer;
    this.processedBuffer = buffer;
    this.currentOriginalTime = 0;
    this.pointA = null;
    this.pointB = null;
    this.abEnabled = false;
    this.callbacks.onTimeUpdate(0);
  }

  setProcessedAudio(buffer: AudioBuffer, tempoPct: number, _engine: AudioEngineId): void {
    const wasPlaying = this.playing;
    const savedTime = this.getCurrentOriginalTime();
    if (wasPlaying && this.mode === 'processed') {
      this.stopSourceOnly();
    }
    this.processedBuffer = buffer;
    this.tempoPct = tempoPct;
    this.currentOriginalTime = Math.min(savedTime, this.originalBuffer?.duration ?? 0);
    if (wasPlaying && this.mode === 'processed') {
      this.startFrom(this.currentOriginalTime);
    }
  }

  setMode(mode: PreviewSourceMode): void {
    if (this.mode === mode) return;
    const savedTime = this.getCurrentOriginalTime();
    const wasPlaying = this.playing;
    if (wasPlaying) {
      this.stopSourceOnly();
    }
    this.mode = mode;
    this.currentOriginalTime = savedTime;
    if (wasPlaying) {
      this.startFrom(savedTime);
    }
  }

  setAbLoop(pointA: number | null, pointB: number | null, enabled: boolean): void {
    this.pointA = pointA;
    this.pointB = pointB;
    this.abEnabled = enabled;
  }

  getCurrentOriginalTime(): number {
    if (!this.playing || !this.ctx) {
      return this.currentOriginalTime;
    }
    const elapsedReal = Math.max(0, this.ctx.currentTime - this.playStartedCtxTime);
    const speedFactor = this.mode === 'original' ? 1 : this.tempoPct / 100;
    const duration = this.originalBuffer?.duration ?? 0;
    return Math.min(duration, this.playStartOriginalTime + elapsedReal * speedFactor);
  }

  isPlaying(): boolean {
    return this.playing;
  }

  async play(): Promise<void> {
    if (!this.originalBuffer) return;
    await this.ensureContextUnlocked();

    const duration = this.originalBuffer.duration;
    let startAt = this.currentOriginalTime;
    if (
      this.abEnabled &&
      this.pointA !== null &&
      this.pointB !== null &&
      (startAt < this.pointA || startAt >= this.pointB)
    ) {
      startAt = this.pointA;
    } else if (startAt >= duration - 0.05) {
      startAt = 0;
    }

    this.startFrom(startAt);
  }

  pause(): void {
    if (!this.playing) return;
    this.currentOriginalTime = this.getCurrentOriginalTime();
    this.stopSourceOnly();
    this.playing = false;
    this.stopRaf();
    this.callbacks.onTimeUpdate(this.currentOriginalTime);
    this.callbacks.onPlayStateChange(false);
  }

  stop(): void {
    this.stopSourceOnly();
    this.playing = false;
    this.currentOriginalTime = 0;
    this.stopRaf();
    this.callbacks.onTimeUpdate(0);
    this.callbacks.onPlayStateChange(false);
  }

  seek(originalTime: number): void {
    const duration = this.originalBuffer?.duration ?? 0;
    const clamped = Math.max(0, Math.min(duration, originalTime));
    this.currentOriginalTime = clamped;
    if (this.playing) {
      this.stopSourceOnly();
      this.startFrom(clamped);
    } else {
      this.callbacks.onTimeUpdate(clamped);
    }
  }

  private startFrom(originalTime: number): void {
    if (!this.ctx || !this.originalBuffer) return;
    const activeBuffer =
      this.mode === 'original' ? this.originalBuffer : (this.processedBuffer ?? this.originalBuffer);

    const bufferOffset =
      this.mode === 'original'
        ? originalTime
        : toRenderedTime(originalTime, this.tempoPct);

    const safeOffset = Math.max(0, Math.min(Math.max(0, activeBuffer.duration - 0.01), bufferOffset));
    const speedFactor = this.mode === 'original' ? 1 : this.tempoPct / 100;

    // Normalize start coordinate back from safeOffset when clamped
    const effectiveOriginalStart =
      this.mode === 'original' ? safeOffset : toOriginalTime(safeOffset, this.tempoPct);

    const src = this.ctx.createBufferSource();
    src.buffer = activeBuffer;
    src.connect(this.ctx.destination);
    src.onended = () => {
      if (this.sourceNode !== src) return;
      this.sourceNode = null;
      this.playing = false;
      this.stopRaf();
      this.currentOriginalTime = 0;
      this.callbacks.onTimeUpdate(0);
      this.callbacks.onPlayStateChange(false);
    };

    this.sourceNode = src;
    this.playStartOriginalTime = effectiveOriginalStart;
    this.playStartedCtxTime = this.ctx.currentTime;
    this.playing = true;
    src.start(0, safeOffset);

    this.callbacks.onPlayStateChange(true);
    this.startRaf(speedFactor);
  }

  private startRaf(_speedFactor: number): void {
    this.stopRaf();
    const tick = () => {
      if (!this.playing) return;
      const nowOrig = this.getCurrentOriginalTime();
      this.currentOriginalTime = nowOrig;

      if (
        this.abEnabled &&
        this.pointA !== null &&
        this.pointB !== null &&
        nowOrig >= this.pointB
      ) {
        this.stopSourceOnly();
        this.startFrom(this.pointA);
        return;
      }

      this.callbacks.onTimeUpdate(nowOrig);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopRaf(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private stopSourceOnly(): void {
    if (this.sourceNode) {
      const node = this.sourceNode;
      this.sourceNode = null;
      node.onended = null;
      try {
        node.stop();
      } catch {
        // Ignore already stopped source
      }
      node.disconnect();
    }
  }

  dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
