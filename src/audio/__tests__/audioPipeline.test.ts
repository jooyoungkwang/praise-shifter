import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { RubberBandInterface } from 'rubberband-wasm';
import { encodeWav } from '../wavEncoder';
import { encodeMp3 } from '../mp3Encoder';
import { processWithRubberBand } from '../rubberbandOffline';
import { processWithSoundTouch } from '../soundtouchOffline';
import {
  buildExportFilename,
  clampSemitones,
  clampTempoPct,
  extractWaveformPeaks,
  formatSemitones,
  formatTime,
  normalizeAbPoints,
  signaturesMatch,
  toOriginalTime,
  toRenderedTime,
} from '../utils';

function makeSineStereo(sampleRate: number, seconds: number, freqHz = 440): Float32Array[] {
  const len = Math.round(sampleRate * seconds);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const val = 0.4 * Math.sin(2 * Math.PI * freqHz * (i / sampleRate));
    left[i] = val;
    right[i] = val * 0.8;
  }
  return [left, right];
}

describe('audio utils', () => {
  it('clamps key and tempo ranges accurately', () => {
    expect(clampSemitones(-10)).toBe(-6);
    expect(clampSemitones(12)).toBe(6);
    expect(clampSemitones(2.4)).toBe(2);
    expect(clampTempoPct(40)).toBe(70);
    expect(clampTempoPct(180)).toBe(130);
    expect(clampTempoPct(94.6)).toBe(95);
  });

  it('formats filenames cleanly with key and tempo suffix', () => {
    expect(formatSemitones(2)).toBe('+2');
    expect(formatSemitones(0)).toBe('0');
    expect(formatSemitones(-3)).toBe('-3');
    expect(buildExportFilename('주의 은혜라.mp3', 2, 95, 'wav')).toBe('주의 은혜라_key+2_95pct.wav');
    expect(buildExportFilename('song:test.m4a', -1, 100, 'mp3')).toBe('song_test_key-1_100pct.mp3');
  });

  it('formats times and maintains original timeline coordinate mapping', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(74.9)).toBe('1:14');
    // At 80% speed, original 8s takes 10s rendered playback
    const rendered = toRenderedTime(8, 80);
    expect(rendered).toBeCloseTo(10, 5);
    expect(toOriginalTime(rendered, 80)).toBeCloseTo(8, 5);
  });

  it('normalizes A-B loop points and matches signatures strictly', () => {
    expect(normalizeAbPoints(30, 12, 100)).toEqual({ pointA: 12, pointB: 30 });
    expect(normalizeAbPoints(10, 10.05, 100)).toEqual({ pointA: 10, pointB: 10.2 });
    const sig = { fileId: 'f1', engine: 'rubberband-r2' as const, semitones: 2, tempoPct: 90 };
    expect(signaturesMatch(sig, { ...sig })).toBe(true);
    expect(signaturesMatch(sig, { ...sig, tempoPct: 91 })).toBe(false);
  });

  it('extracts normalized waveform peaks', () => {
    const channels = makeSineStereo(8000, 1);
    const peaks = extractWaveformPeaks(channels, 32);
    expect(peaks).toHaveLength(32);
    expect(Math.max(...peaks)).toBeCloseTo(1, 2);
    expect(Math.min(...peaks)).toBeGreaterThanOrEqual(0.08);
  });
});

describe('encoders (WAV & MP3)', () => {
  it('encodes valid mono and stereo WAV headers with accurate byteRate', () => {
    const stereo = makeSineStereo(44100, 0.2);
    const wavStereo = new DataView(encodeWav(stereo, 44100));
    expect(String.fromCharCode(wavStereo.getUint8(0), wavStereo.getUint8(1), wavStereo.getUint8(2), wavStereo.getUint8(3))).toBe('RIFF');
    expect(wavStereo.getUint16(22, true)).toBe(2); // channels
    expect(wavStereo.getUint32(24, true)).toBe(44100);
    expect(wavStereo.getUint32(28, true)).toBe(44100 * 4); // stereo 16-bit byteRate

    const wavMono = new DataView(encodeWav([stereo[0]], 44100));
    expect(wavMono.getUint16(22, true)).toBe(1);
    expect(wavMono.getUint32(28, true)).toBe(44100 * 2); // mono 16-bit byteRate
  });

  it('encodes non-empty MP3 output via @breezystack/lamejs', () => {
    const stereo = makeSineStereo(44100, 0.5);
    const mp3 = encodeMp3(stereo, 44100, { kbps: 128 });
    expect(mp3.byteLength).toBeGreaterThan(1000);
    // Standard MP3 MPEG frame sync word 0xFFE... or ID3
    expect(mp3[0] === 0xff || String.fromCharCode(mp3[0], mp3[1], mp3[2]) === 'ID3').toBe(true);
  });
});

describe('DSP engines (Rubber Band WASM & SoundTouchJS)', () => {
  it('processes stereo audio with Rubber Band WASM at +2 semitones and 80% speed', async () => {
    const wasmPath = path.resolve(process.cwd(), 'node_modules/rubberband-wasm/dist/rubberband.wasm');
    const wasmMod = await WebAssembly.compile(fs.readFileSync(wasmPath));
    const rbApi = await RubberBandInterface.initialize(wasmMod);

    const sr = 44100;
    const channels = makeSineStereo(sr, 1.0);
    const out = processWithRubberBand(rbApi, {
      channels,
      sampleRate: sr,
      semitones: 2,
      tempoPct: 80,
      finerEngine: false,
    });

    expect(out).toHaveLength(2);
    // 80% tempo => 1.25x duration => ~55125 frames
    expect(out[0].length).toBeGreaterThan(52000);
    expect(out[0].length).toBeLessThan(58000);
  });

  it('processes stereo audio with SoundTouchJS fallback cleanly', () => {
    const sr = 44100;
    const channels = makeSineStereo(sr, 1.0);
    const out = processWithSoundTouch({
      channels,
      semitones: -2,
      tempoPct: 90,
    });

    expect(out).toHaveLength(2);
    expect(out[0].length).toBeGreaterThan(42000);
  });
});
