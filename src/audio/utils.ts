import type { ExportFormat, RenderSignature } from './types';

export const MIN_SEMITONES = -6;
export const MAX_SEMITONES = 6;
export const MIN_TEMPO_PCT = 70;
export const MAX_TEMPO_PCT = 130;
export const MIN_AB_GAP_SECONDS = 0.2;

export function clampSemitones(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(MIN_SEMITONES, Math.min(MAX_SEMITONES, Math.round(value)));
}

export function clampTempoPct(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(MIN_TEMPO_PCT, Math.min(MAX_TEMPO_PCT, Math.round(value)));
}

export function semitonesToPitchScale(semitones: number): number {
  return Math.pow(2, clampSemitones(semitones) / 12);
}

export function tempoPctToSpeedRatio(tempoPct: number): number {
  return clampTempoPct(tempoPct) / 100;
}

export function formatSemitones(semitones: number): string {
  const clamped = clampSemitones(semitones);
  if (clamped > 0) return `+${clamped}`;
  return `${clamped}`;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function inferAudioFormatLabel(fileName: string, mimeType = ''): string {
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(fileName.trim());
  if (extMatch) {
    return extMatch[1].toUpperCase();
  }
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'MP3';
  if (mimeType.includes('wav')) return 'WAV';
  if (mimeType.includes('mp4') || mimeType.includes('m4a') || mimeType.includes('aac')) {
    return 'M4A';
  }
  return 'AUDIO';
}

export function isSupportedAudioFile(file: { name: string; type?: string }): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (/\.(mp3|wav|wave|m4a|mp4|aac|ogg|flac)$/i.test(name)) {
    return true;
  }
  return (
    type.startsWith('audio/') ||
    type === 'video/mp4' // some mobile pickers report m4a as video/mp4
  );
}

export function buildExportFilename(
  originalName: string,
  semitones: number,
  tempoPct: number,
  format: ExportFormat,
): string {
  const stripped = originalName.trim().replace(/\.[^/.]+$/, '') || 'audio';
  const safeBase = stripped.replace(/[\\/:*?"<>|]/g, '_').trim() || 'audio';
  const keyTag = formatSemitones(semitones);
  const pct = clampTempoPct(tempoPct);
  return `${safeBase}_key${keyTag}_${pct}pct.${format}`;
}

export function signaturesMatch(
  a: RenderSignature | null | undefined,
  b: RenderSignature | null | undefined,
): boolean {
  if (!a || !b) return false;
  return (
    a.fileId === b.fileId &&
    a.engine === b.engine &&
    a.semitones === b.semitones &&
    a.tempoPct === b.tempoPct
  );
}

export function toRenderedTime(originalTime: number, tempoPct: number): number {
  const speed = tempoPctToSpeedRatio(tempoPct);
  return Math.max(0, originalTime / speed);
}

export function toOriginalTime(renderedTime: number, tempoPct: number): number {
  const speed = tempoPctToSpeedRatio(tempoPct);
  return Math.max(0, renderedTime * speed);
}

export function normalizeAbPoints(
  pointA: number | null,
  pointB: number | null,
  duration: number,
): { pointA: number | null; pointB: number | null } {
  const maxDur = Math.max(0, duration);
  const clampPoint = (v: number | null) =>
    v === null || !Number.isFinite(v) ? null : Math.max(0, Math.min(maxDur, v));

  let a = clampPoint(pointA);
  let b = clampPoint(pointB);

  if (a !== null && b !== null) {
    if (a > b) {
      const tmp = a;
      a = b;
      b = tmp;
    }
    if (b - a < MIN_AB_GAP_SECONDS) {
      if (a + MIN_AB_GAP_SECONDS <= maxDur) {
        b = a + MIN_AB_GAP_SECONDS;
      } else {
        a = Math.max(0, maxDur - MIN_AB_GAP_SECONDS);
        b = maxDur;
      }
    }
  }

  return { pointA: a, pointB: b };
}

export function extractWaveformPeaks(
  channels: Float32Array[],
  barCount = 96,
): number[] {
  if (channels.length === 0 || channels[0].length === 0 || barCount <= 0) {
    return new Array(Math.max(0, barCount)).fill(0.15);
  }
  const primary = channels[0];
  const secondary = channels.length > 1 ? channels[1] : primary;
  const totalSamples = primary.length;
  const blockSize = Math.max(1, Math.floor(totalSamples / barCount));
  const peaks: number[] = new Array(barCount);
  let globalMax = 0;

  for (let bar = 0; bar < barCount; bar++) {
    const start = bar * blockSize;
    const end = bar === barCount - 1 ? totalSamples : Math.min(totalSamples, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 64));
    let peak = 0;
    for (let i = start; i < end; i += step) {
      const val = (Math.abs(primary[i]) + Math.abs(secondary[i])) * 0.5;
      if (val > peak) peak = val;
    }
    peaks[bar] = peak;
    if (peak > globalMax) globalMax = peak;
  }

  const normalizer = globalMax > 0.0001 ? globalMax : 1;
  return peaks.map((p) => Math.max(0.08, Math.min(1, p / normalizer)));
}

export function isInAppBrowser(userAgent: string): boolean {
  return /KAKAOTALK|NAVER|Line\/|Instagram|FBAN|FBAV/i.test(userAgent);
}

export function isEmbedMode(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('embed') === '1' || params.get('embed') === 'true';
}
