declare module 'soundtouchjs' {
  export class SoundTouch {
    pitch: number;
    pitchSemitones: number;
    rate: number;
    tempo: number;
    clear(): void;
  }

  export interface SoundTouchSource {
    extract(target: Float32Array, numFrames: number, position: number): number;
  }

  export class SimpleFilter {
    constructor(sourceSound: SoundTouchSource, pipe: SoundTouch, callback?: () => void);
    sourcePosition: number;
    extract(target: Float32Array, numFrames: number): number;
    clear(): void;
  }
}
