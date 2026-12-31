import './styles.css';
import { APP_COPY } from './config/copy';
import type {
  AudioEngineId,
  DecodedAudioData,
  ExportFormat,
  PreviewSourceMode,
  RenderProgress,
  RenderSignature,
} from './audio/types';
import {
  MAX_SEMITONES,
  MAX_TEMPO_PCT,
  MIN_SEMITONES,
  MIN_TEMPO_PCT,
  buildExportFilename,
  clampSemitones,
  clampTempoPct,
  extractWaveformPeaks,
  formatSemitones,
  formatTime,
  inferAudioFormatLabel,
  isEmbedMode,
  isInAppBrowser,
  isSupportedAudioFile,
  normalizeAbPoints,
  signaturesMatch,
} from './audio/utils';
import { CancelledError, RenderService } from './audio/renderService';
import { WebAudioPlayer } from './audio/player';
import { WaveformCanvas } from './ui/waveform';

interface AppState {
  decoded: DecodedAudioData | null;
  engine: AudioEngineId;
  semitones: number;
  tempoPct: number;
  sourceMode: PreviewSourceMode;
  exportFormat: ExportFormat;
  pointA: number | null;
  pointB: number | null;
  abEnabled: boolean;
  playing: boolean;
  currentTime: number;
  renderedSignature: RenderSignature | null;
  renderProgress: RenderProgress | null;
  errorMessage: string | null;
  statusMessage: string | null;
  showInAppBanner: boolean;
  lastEngineUsed: AudioEngineId | null;
  lastElapsedMs: number | null;
}

const renderService = new RenderService();
let renderAbortController: AbortController | null = null;
let exportAbortController: AbortController | null = null;
let renderDebounceTimer: number | null = null;
let renderSeq = 0;

const state: AppState = {
  decoded: null,
  engine: 'rubberband-r2',
  semitones: 0,
  tempoPct: 100,
  sourceMode: 'processed',
  exportFormat: 'wav',
  pointA: null,
  pointB: null,
  abEnabled: false,
  playing: false,
  currentTime: 0,
  renderedSignature: null,
  renderProgress: null,
  errorMessage: null,
  statusMessage: null,
  showInAppBanner: isInAppBrowser(navigator.userAgent),
  lastEngineUsed: null,
  lastElapsedMs: null,
};

let waveformView: WaveformCanvas | null = null;

const player = new WebAudioPlayer({
  onTimeUpdate: (origTime) => {
    state.currentTime = origTime;
    const curEl = document.getElementById('timeCurrent');
    if (curEl) curEl.textContent = formatTime(origTime);
    waveformView?.update({ currentTime: origTime });
  },
  onPlayStateChange: (playing) => {
    state.playing = playing;
    updatePlayButtonUI();
  },
});

const appRoot = document.getElementById('app')!;

function currentSignature(): RenderSignature | null {
  if (!state.decoded) return null;
  return {
    fileId: state.decoded.fileId,
    engine: state.engine,
    semitones: state.semitones,
    tempoPct: state.tempoPct,
  };
}

function hasUserModifications(): boolean {
  return (
    state.semitones !== 0 ||
    state.tempoPct !== 100 ||
    state.pointA !== null ||
    state.pointB !== null ||
    state.abEnabled
  );
}

function formatEngineName(engine: AudioEngineId): string {
  if (engine === 'rubberband-r2') return 'Rubber Band R2 (고음질 WASM)';
  if (engine === 'rubberband-r3') return 'Rubber Band R3 (정밀 WASM)';
  return 'SoundTouchJS (경량 폴백)';
}

function cancelOngoingRender(): void {
  if (renderDebounceTimer !== null) {
    window.clearTimeout(renderDebounceTimer);
    renderDebounceTimer = null;
  }
  if (renderAbortController) {
    renderAbortController.abort();
    renderAbortController = null;
  }
  if (exportAbortController) {
    exportAbortController.abort();
    exportAbortController = null;
  }
  state.renderProgress = null;
}

async function ensureProcessedReady(autoSwitchMode = false): Promise<boolean> {
  const decoded = state.decoded;
  const sig = currentSignature();
  if (!decoded || !sig) return false;

  if (signaturesMatch(state.renderedSignature, sig)) {
    return true;
  }

  if (renderAbortController) {
    renderAbortController.abort();
  }
  const controller = new AbortController();
  renderAbortController = controller;
  const seq = ++renderSeq;

  state.errorMessage = null;
  state.renderProgress = { phase: 'studying', progress: 0.02, message: '변환 준비 중...' };
  renderApp();

  try {
    const result = await renderService.renderAudio(decoded, sig, {
      signal: controller.signal,
      onProgress: (p) => {
        if (seq !== renderSeq) return;
        state.renderProgress = p;
        updateProgressUI();
      },
    });

    if (seq !== renderSeq) return false;

    const ctx = await player.getAudioContext();
    const frameCount = result.channels[0]?.length ?? 1;
    const outBuffer = ctx.createBuffer(result.numberOfChannels, frameCount, result.sampleRate);
    result.channels.forEach((chData, chIdx) => {
      outBuffer.copyToChannel(chData as Float32Array<ArrayBuffer>, chIdx);
    });

    state.renderedSignature = result.signature;
    state.lastEngineUsed = result.usedEngine;
    state.lastElapsedMs = result.elapsedMs;
    state.renderProgress = null;
    player.setProcessedAudio(outBuffer, sig.tempoPct, result.usedEngine);

    if (autoSwitchMode) {
      state.sourceMode = 'processed';
      player.setMode('processed');
    }

    renderApp();
    return true;
  } catch (err) {
    if (err instanceof CancelledError) {
      state.renderProgress = null;
      renderApp();
      return false;
    }
    state.renderProgress = null;
    state.errorMessage =
      err instanceof Error
        ? `음원 변환 중 문제가 발생했습니다: ${err.message}`
        : '음원 변환 중 알 수 없는 오류가 발생했습니다.';
    renderApp();
    return false;
  } finally {
    if (renderAbortController === controller) {
      renderAbortController = null;
    }
  }
}

function scheduleBackgroundRender(): void {
  if (!state.decoded) return;
  if (renderDebounceTimer !== null) {
    window.clearTimeout(renderDebounceTimer);
  }
  const sig = currentSignature();
  if (sig && sig.semitones === 0 && sig.tempoPct === 100) {
    void ensureProcessedReady();
    return;
  }
  if (state.playing || state.sourceMode === 'processed') {
    renderDebounceTimer = window.setTimeout(() => {
      renderDebounceTimer = null;
      void ensureProcessedReady();
    }, 220);
  }
}

async function handleFileSelected(file: File): Promise<void> {
  if (!isSupportedAudioFile(file)) {
    state.errorMessage = '지원하지 않는 형식입니다. MP3, WAV 또는 M4A 파일을 선택해 주세요.';
    renderApp();
    return;
  }

  if (state.decoded && hasUserModifications()) {
    const ok = window.confirm('새 음원으로 바꾸면 현재 조절한 키·속도·반복 구간이 초기화됩니다. 계속할까요?');
    if (!ok) return;
  }

  cancelOngoingRender();
  player.stop();
  state.errorMessage = null;
  state.statusMessage = '음원을 불러오는 중...';
  renderApp();

  try {
    const ctx = await player.ensureContextUnlocked();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

    const channels: Float32Array[] = [];
    for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
      channels.push(new Float32Array(audioBuffer.getChannelData(ch)));
    }

    const fileId = `${file.name}-${file.size}-${file.lastModified}-${Date.now()}`;
    const decoded: DecodedAudioData = {
      fileId,
      fileName: file.name,
      formatLabel: inferAudioFormatLabel(file.name, file.type),
      sampleRate: audioBuffer.sampleRate,
      numberOfChannels: audioBuffer.numberOfChannels,
      duration: audioBuffer.duration,
      channels,
      peaks: extractWaveformPeaks(channels, 84),
    };

    renderService.clearCacheForFile();
    state.decoded = decoded;
    state.semitones = 0;
    state.tempoPct = 100;
    state.pointA = null;
    state.pointB = null;
    state.abEnabled = false;
    state.currentTime = 0;
    state.sourceMode = 'processed';
    state.renderedSignature = {
      fileId,
      engine: state.engine,
      semitones: 0,
      tempoPct: 100,
    };
    state.lastEngineUsed = null;
    state.lastElapsedMs = null;
    state.statusMessage = null;

    player.setOriginalAudio(audioBuffer);
    player.setMode('processed');
    renderApp();
  } catch (err) {
    state.statusMessage = null;
    const msg = err instanceof Error ? err.message : '';
    if (/memory|allocation/i.test(msg)) {
      state.errorMessage = '브라우저 메모리가 부족하여 이 음원을 열지 못했습니다. 다른 앱을 닫고 다시 시도해 주세요.';
    } else {
      state.errorMessage = '지원되지 않거나 손상된 오디오 코덱입니다. MP3, WAV, M4A 파일을 확인해 주세요.';
    }
    renderApp();
  }
}

async function handleTogglePlay(): Promise<void> {
  if (!state.decoded) return;

  if (player.isPlaying()) {
    player.pause();
    return;
  }

  await player.ensureContextUnlocked();

  if (state.sourceMode === 'processed') {
    const ok = await ensureProcessedReady(false);
    if (!ok) return;
  }

  await player.play();
}

async function handleExport(): Promise<void> {
  const decoded = state.decoded;
  const sig = currentSignature();
  if (!decoded || !sig) return;

  state.errorMessage = null;
  state.statusMessage = null;

  // Verify preview signature & rendered audio match active settings
  if (!signaturesMatch(state.renderedSignature, sig)) {
    const renderedOk = await ensureProcessedReady(false);
    if (!renderedOk) return;
  }

  const cached =
    sig.semitones === 0 && sig.tempoPct === 100
      ? {
          signature: sig,
          sampleRate: decoded.sampleRate,
          numberOfChannels: decoded.numberOfChannels,
          duration: decoded.duration,
          channels: decoded.channels,
          usedEngine: state.engine,
          elapsedMs: 0,
        }
      : renderService.getCached(sig);

  if (!cached || !signaturesMatch(cached.signature, sig)) {
    state.errorMessage = '미리듣기 설정과 저장 설정이 일치하지 않아 다시 변환합니다. 한 번 더 눌러 주세요.';
    renderApp();
    return;
  }

  const controller = new AbortController();
  exportAbortController = controller;
  state.renderProgress = {
    phase: 'encoding',
    progress: 0.1,
    message: state.exportFormat === 'mp3' ? 'MP3 인코딩 중...' : 'WAV 파일 생성 중...',
  };
  renderApp();

  try {
    const blob = await renderService.encodeExportBlob(
      cached.channels,
      cached.sampleRate,
      state.exportFormat,
      {
        signal: controller.signal,
        onProgress: (p) => {
          state.renderProgress = p;
          updateProgressUI();
        },
      },
    );

    const filename = buildExportFilename(
      decoded.fileName,
      sig.semitones,
      sig.tempoPct,
      state.exportFormat,
    );

    triggerDownloadOrShare(blob, filename);
    state.renderProgress = null;
    state.statusMessage = `저장 완료: ${filename}`;
    renderApp();
  } catch (err) {
    state.renderProgress = null;
    if (!(err instanceof CancelledError)) {
      state.errorMessage =
        err instanceof Error ? `파일 저장 실패: ${err.message}` : '파일 저장 중 오류가 발생했습니다.';
    }
    renderApp();
  } finally {
    if (exportAbortController === controller) {
      exportAbortController = null;
    }
  }
}

function triggerDownloadOrShare(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function updatePlayButtonUI(): void {
  const playBtn = document.getElementById('playPauseBtn');
  if (!playBtn) return;
  playBtn.setAttribute('aria-label', state.playing ? '일시정지' : '재생');
  playBtn.innerHTML = state.playing ? PAUSE_ICON : PLAY_ICON;
}

function updateProgressUI(): void {
  const fill = document.getElementById('progressFill');
  const label = document.getElementById('progressLabel');
  if (!state.renderProgress || !fill || !label) return;
  const pct = Math.max(2, Math.min(100, Math.round(state.renderProgress.progress * 100)));
  fill.style.width = `${pct}%`;
  label.textContent = `${state.renderProgress.message} (${pct}%)`;
}

function syncAbLoopToPlayer(): void {
  player.setAbLoop(state.pointA, state.pointB, state.abEnabled);
  waveformView?.update({
    pointA: state.pointA,
    pointB: state.pointB,
    abEnabled: state.abEnabled,
  });
}

function updateSemitones(next: number): void {
  const clamped = clampSemitones(next);
  if (clamped === state.semitones) return;
  state.semitones = clamped;
  renderApp();
  scheduleBackgroundRender();
}

function updateTempoPct(next: number): void {
  const clamped = clampTempoPct(next);
  if (clamped === state.tempoPct) return;
  state.tempoPct = clamped;
  renderApp();
  scheduleBackgroundRender();
}

function resetAllAdjustments(): void {
  if (!hasUserModifications()) return;
  if (!window.confirm('키, 속도 및 A-B 반복 구간을 원래대로(키 0, 속도 100%) 되돌릴까요?')) {
    return;
  }
  cancelOngoingRender();
  state.semitones = 0;
  state.tempoPct = 100;
  state.pointA = null;
  state.pointB = null;
  state.abEnabled = false;
  player.setAbLoop(null, null, false);
  renderApp();
  void ensureProcessedReady();
}

const MUSIC_NOTE_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
const BRAND_WAVE_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="9" x2="4" y2="15"/><line x1="8" y1="5" x2="8" y2="19"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="16" y1="7" x2="16" y2="17"/><line x1="20" y1="10" x2="20" y2="14"/></svg>`;
const PLAY_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
const PAUSE_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;

function renderApp(): void {
  const embed = isEmbedMode(window.location.search);
  const decoded = state.decoded;
  const sig = currentSignature();
  const isSigMatched = Boolean(sig && signaturesMatch(state.renderedSignature, sig));

  appRoot.innerHTML = `
    <main class="studio-shell ${embed ? 'is-embed' : ''}">
      <input
        id="audioFileInput"
        class="visually-hidden"
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/*"
      />

      ${
        embed
          ? `
      <div class="embed-bar">
        <span class="file-sub">${APP_COPY.privacyFooter}</span>
        <a class="embed-open-link" href="${escapeHtml(window.location.pathname)}" target="_blank" rel="noopener noreferrer">새 창에서 열기 ↗</a>
      </div>`
          : `
      <header class="studio-header">
        <div class="header-top-row">
          <div class="brand">
            <span class="brand-icon">${BRAND_WAVE_ICON}</span>
            <div>
              <h1 class="brand-title">${APP_COPY.appName}</h1>
              <p class="brand-tagline">${APP_COPY.tagline}</p>
            </div>
          </div>
          <span class="trust-badge">${APP_COPY.trustBadge}</span>
        </div>
        <p class="desktop-steps">${APP_COPY.desktopStepsHint}</p>
      </header>
      `
      }

      ${
        state.showInAppBanner
          ? `
      <div class="banner banner-info" role="status">
        <span>${APP_COPY.inAppWarning}</span>
        <button id="dismissInAppBtn" class="banner-close" type="button">닫기</button>
      </div>`
          : ''
      }

      ${
        state.errorMessage
          ? `
      <div class="banner banner-error" role="alert">
        <span>${escapeHtml(state.errorMessage)}</span>
        <button id="dismissErrorBtn" class="banner-close" type="button">닫기</button>
      </div>`
          : ''
      }

      ${
        state.statusMessage && !state.errorMessage
          ? `
      <div class="banner banner-info" role="status">
        <span>${escapeHtml(state.statusMessage)}</span>
        <button id="dismissStatusBtn" class="banner-close" type="button">확인</button>
      </div>`
          : ''
      }

      ${
        !decoded
          ? `
      <section id="dropZone" class="card dropzone" aria-label="음원 파일 선택">
        <div class="dropzone-icon">${MUSIC_NOTE_ICON}</div>
        <h2>${APP_COPY.dropTitle}</h2>
        <p>${APP_COPY.dropSubtitle}</p>
        <button id="openFileBtn" class="btn-primary" type="button">${APP_COPY.selectFileButton}</button>
      </section>
      `
          : `
      <section id="fileDropCard" class="card file-card">
        <div class="file-meta">
          <span class="file-thumb">${MUSIC_NOTE_ICON}</span>
          <div class="file-text">
            <div class="file-name" title="${escapeHtml(decoded.fileName)}">${escapeHtml(decoded.fileName)}</div>
            <div class="file-sub">${escapeHtml(decoded.formatLabel)} · ${formatTime(decoded.duration)} · ${decoded.sampleRate}Hz</div>
          </div>
        </div>
        <button id="changeFileBtn" class="btn-secondary" type="button">${APP_COPY.changeFileButton}</button>
      </section>

      <div class="workspace-grid">
        <section class="card preview-card" aria-label="미리 듣기">
          <div class="card-head">
            <h2 class="card-title">${APP_COPY.previewTitle}</h2>
            <div class="segmented" role="group" aria-label="원본 변경본 전환">
              <button
                id="modeOriginalBtn"
                type="button"
                class="seg-btn ${state.sourceMode === 'original' ? 'is-active' : ''}"
                aria-pressed="${state.sourceMode === 'original'}"
              >${APP_COPY.sourceOriginal}</button>
              <button
                id="modeProcessedBtn"
                type="button"
                class="seg-btn ${state.sourceMode === 'processed' ? 'is-active' : ''}"
                aria-pressed="${state.sourceMode === 'processed'}"
              >${APP_COPY.sourceProcessed}</button>
            </div>
          </div>

          <div class="waveform-wrap">
            <canvas id="waveformCanvas" class="waveform-canvas" aria-label="파형 및 재생 위치 탐색"></canvas>
          </div>

          <div class="time-row">
            <span id="timeCurrent">${formatTime(state.currentTime)}</span>
            <span class="time-total">${formatTime(decoded.duration)}</span>
          </div>

          <div class="transport-row">
            <button
              id="playPauseBtn"
              class="btn-play"
              type="button"
              aria-label="${state.playing ? '일시정지' : '재생'}"
            >${state.playing ? PAUSE_ICON : PLAY_ICON}</button>

            <button
              id="setPointABtn"
              class="btn-secondary btn-ab-point ${state.pointA !== null ? 'is-active' : ''}"
              type="button"
              title="현재 위치로 A 지점 설정"
            >${state.pointA !== null ? `A ${formatTime(state.pointA)}` : 'A'}</button>

            <button
              id="setPointBBtn"
              class="btn-secondary btn-ab-point ${state.pointB !== null ? 'is-active' : ''}"
              type="button"
              title="현재 위치로 B 지점 설정"
            >${state.pointB !== null ? `B ${formatTime(state.pointB)}` : 'B'}</button>

            <button
              id="toggleAbBtn"
              class="btn-secondary btn-ab-loop ${state.abEnabled ? 'is-active' : ''}"
              type="button"
              aria-pressed="${state.abEnabled}"
              ${state.pointA === null || state.pointB === null ? 'disabled' : ''}
            >${APP_COPY.abToggleLabel}</button>
          </div>

          <p class="ab-caption">${APP_COPY.abHint}${state.pointA !== null && state.pointB !== null ? ` (${formatTime(state.pointA)} ~ ${formatTime(state.pointB)})` : ''}</p>

          ${
            state.renderProgress
              ? `
          <div class="progress-box" role="status">
            <div class="progress-row">
              <span id="progressLabel">${escapeHtml(state.renderProgress.message)} (${Math.round(state.renderProgress.progress * 100)}%)</span>
              <button id="cancelRenderBtn" class="btn-cancel-sm" type="button">${APP_COPY.cancelButton}</button>
            </div>
            <div class="progress-track">
              <div id="progressFill" class="progress-fill" style="width: ${Math.max(2, Math.round(state.renderProgress.progress * 100))}%"></div>
            </div>
          </div>`
              : ''
          }
        </section>

        <section class="card key-card" aria-label="KEY 음정 조절">
          <div class="card-head">
            <h2 class="card-title">${APP_COPY.keyLabel}</h2>
          </div>
          <div class="control-body">
            <button id="keyMinusBtn" class="btn-step" type="button" aria-label="키 1반음 내리기" ${state.semitones <= MIN_SEMITONES ? 'disabled' : ''}>−</button>
            <div class="control-readout">
              <div class="control-value">${formatSemitones(state.semitones)}</div>
              <div class="control-unit">${APP_COPY.keyUnit}</div>
            </div>
            <button id="keyPlusBtn" class="btn-step" type="button" aria-label="키 1반음 올리기" ${state.semitones >= MAX_SEMITONES ? 'disabled' : ''}>+</button>
          </div>
          <input
            id="keySlider"
            class="range-slider"
            type="range"
            min="${MIN_SEMITONES}"
            max="${MAX_SEMITONES}"
            step="1"
            value="${state.semitones}"
            aria-label="키 반음 슬라이더"
          />
          <div class="slider-bounds">
            <span>${MIN_SEMITONES}</span>
            <span>+${MAX_SEMITONES}</span>
          </div>
        </section>

        <section class="card tempo-card" aria-label="TEMPO 속도 조절">
          <div class="card-head">
            <h2 class="card-title">${APP_COPY.tempoLabel}</h2>
          </div>
          <div class="control-body">
            <button id="tempoMinusBtn" class="btn-step" type="button" aria-label="속도 1% 느리게" ${state.tempoPct <= MIN_TEMPO_PCT ? 'disabled' : ''}>−</button>
            <div class="control-readout">
              <div class="control-value">${state.tempoPct}%</div>
              <div class="control-unit">${APP_COPY.tempoUnit}</div>
            </div>
            <button id="tempoPlusBtn" class="btn-step" type="button" aria-label="속도 1% 빠르게" ${state.tempoPct >= MAX_TEMPO_PCT ? 'disabled' : ''}>+</button>
          </div>
          <input
            id="tempoSlider"
            class="range-slider"
            type="range"
            min="${MIN_TEMPO_PCT}"
            max="${MAX_TEMPO_PCT}"
            step="1"
            value="${state.tempoPct}"
            aria-label="속도 퍼센트 슬라이더"
          />
          <div class="slider-bounds">
            <span>${MIN_TEMPO_PCT}%</span>
            <span>${MAX_TEMPO_PCT}%</span>
          </div>
        </section>

        <button
          id="resetBtn"
          type="button"
          class="btn-secondary btn-reset reset-area"
          ${!hasUserModifications() ? 'disabled' : ''}
        >${APP_COPY.resetButton}</button>

        <section class="card export-card" aria-label="저장 형식">
          <div class="card-head">
            <h2 class="card-title">${APP_COPY.exportTitle}</h2>
            <span class="file-sub">${escapeHtml(buildExportFilename(decoded.fileName, state.semitones, state.tempoPct, state.exportFormat))}</span>
          </div>

          <div class="export-row">
            <div class="format-group" role="group" aria-label="파일 형식 선택">
              <button
                id="fmtMp3Btn"
                type="button"
                class="btn-secondary btn-format ${state.exportFormat === 'mp3' ? 'is-active' : ''}"
                aria-pressed="${state.exportFormat === 'mp3'}"
              >MP3</button>
              <button
                id="fmtWavBtn"
                type="button"
                class="btn-secondary btn-format ${state.exportFormat === 'wav' ? 'is-active' : ''}"
                aria-pressed="${state.exportFormat === 'wav'}"
              >WAV</button>
            </div>

            <button
              id="exportBtn"
              type="button"
              class="btn-primary btn-export"
              ${state.renderProgress ? 'disabled' : ''}
            >${APP_COPY.exportCta}</button>
          </div>

          <p class="export-verify-note">
            ${
              isSigMatched
                ? `미리듣기와 동일한 설정(키 ${formatSemitones(state.semitones)}, 속도 ${state.tempoPct}%)으로 저장됩니다.`
                : `저장 시 현재 설정(키 ${formatSemitones(state.semitones)}, 속도 ${state.tempoPct}%)으로 변환 후 다운로드합니다.`
            }
          </p>
        </section>

        <div class="engine-area">
          <div class="engine-bar">
            <label for="engineSelect">오디오 엔진</label>
            <select id="engineSelect" class="engine-select">
              <option value="rubberband-r2" ${state.engine === 'rubberband-r2' ? 'selected' : ''}>Rubber Band R2 (기본 고음질)</option>
              <option value="rubberband-r3" ${state.engine === 'rubberband-r3' ? 'selected' : ''}>Rubber Band R3 (최고 정밀)</option>
              <option value="soundtouch" ${state.engine === 'soundtouch' ? 'selected' : ''}>SoundTouchJS (경량 폴백)</option>
            </select>
          </div>
          ${
            state.lastEngineUsed
              ? `<div class="file-sub">적용 엔진: ${escapeHtml(formatEngineName(state.lastEngineUsed))}${state.lastElapsedMs !== null ? ` · ${(state.lastElapsedMs / 1000).toFixed(2)}s` : ''}</div>`
              : ''
          }
        </div>
      </div>
      `
      }

      <footer class="studio-footer">
        <span>${APP_COPY.privacyFooter}</span>
        <span>${APP_COPY.copyrightFooter}</span>
      </footer>
    </main>
  `;

  bindDomEvents();
}

function bindDomEvents(): void {
  const fileInput = document.getElementById('audioFileInput') as HTMLInputElement | null;
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) {
      void handleFileSelected(file);
    }
  });

  document.getElementById('openFileBtn')?.addEventListener('click', () => fileInput?.click());
  document.getElementById('changeFileBtn')?.addEventListener('click', () => fileInput?.click());

  document.getElementById('dismissInAppBtn')?.addEventListener('click', () => {
    state.showInAppBanner = false;
    renderApp();
  });
  document.getElementById('dismissErrorBtn')?.addEventListener('click', () => {
    state.errorMessage = null;
    renderApp();
  });
  document.getElementById('dismissStatusBtn')?.addEventListener('click', () => {
    state.statusMessage = null;
    renderApp();
  });

  const dropTarget = document.getElementById('dropZone') ?? document.getElementById('fileDropCard');
  if (dropTarget) {
    dropTarget.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropTarget.classList.add('is-dragover');
    });
    dropTarget.addEventListener('dragleave', () => {
      dropTarget.classList.remove('is-dragover');
    });
    dropTarget.addEventListener('drop', (e) => {
      e.preventDefault();
      dropTarget.classList.remove('is-dragover');
      const file = (e as DragEvent).dataTransfer?.files?.[0];
      if (file) {
        void handleFileSelected(file);
      }
    });
  }

  const canvasEl = document.getElementById('waveformCanvas') as HTMLCanvasElement | null;
  if (canvasEl && state.decoded) {
    waveformView = new WaveformCanvas(canvasEl, (seekTime) => {
      player.seek(seekTime);
    });
    waveformView.update({
      peaks: state.decoded.peaks,
      duration: state.decoded.duration,
      currentTime: state.currentTime,
      pointA: state.pointA,
      pointB: state.pointB,
      abEnabled: state.abEnabled,
    });
  } else {
    waveformView = null;
  }

  document.getElementById('modeOriginalBtn')?.addEventListener('click', () => {
    if (state.sourceMode === 'original') return;
    state.sourceMode = 'original';
    player.setMode('original');
    renderApp();
  });

  document.getElementById('modeProcessedBtn')?.addEventListener('click', async () => {
    if (state.sourceMode === 'processed') return;
    state.sourceMode = 'processed';
    player.setMode('processed');
    renderApp();
    await ensureProcessedReady(true);
  });

  document.getElementById('playPauseBtn')?.addEventListener('click', () => {
    void handleTogglePlay();
  });

  document.getElementById('setPointABtn')?.addEventListener('click', () => {
    if (!state.decoded) return;
    const now = player.getCurrentOriginalTime();
    const normalized = normalizeAbPoints(now, state.pointB, state.decoded.duration);
    state.pointA = normalized.pointA;
    state.pointB = normalized.pointB;
    if (state.pointA !== null && state.pointB !== null) {
      state.abEnabled = true;
    }
    syncAbLoopToPlayer();
    renderApp();
  });

  document.getElementById('setPointBBtn')?.addEventListener('click', () => {
    if (!state.decoded) return;
    const now = player.getCurrentOriginalTime();
    const baseA = state.pointA ?? 0;
    const normalized = normalizeAbPoints(baseA, now, state.decoded.duration);
    state.pointA = normalized.pointA;
    state.pointB = normalized.pointB;
    if (state.pointA !== null && state.pointB !== null) {
      state.abEnabled = true;
    }
    syncAbLoopToPlayer();
    renderApp();
  });

  document.getElementById('toggleAbBtn')?.addEventListener('click', () => {
    if (state.pointA === null || state.pointB === null) return;
    state.abEnabled = !state.abEnabled;
    syncAbLoopToPlayer();
    renderApp();
  });

  document.getElementById('cancelRenderBtn')?.addEventListener('click', () => {
    cancelOngoingRender();
    renderApp();
  });

  document.getElementById('keyMinusBtn')?.addEventListener('click', () => updateSemitones(state.semitones - 1));
  document.getElementById('keyPlusBtn')?.addEventListener('click', () => updateSemitones(state.semitones + 1));

  const keySlider = document.getElementById('keySlider') as HTMLInputElement | null;
  keySlider?.addEventListener('input', () => {
    state.semitones = clampSemitones(Number(keySlider.value));
    const valEl = document.querySelector('[aria-label="KEY 음정 조절"] .control-value');
    if (valEl) valEl.textContent = formatSemitones(state.semitones);
  });
  keySlider?.addEventListener('change', () => {
    state.semitones = clampSemitones(Number(keySlider.value));
    renderApp();
    scheduleBackgroundRender();
  });

  document.getElementById('tempoMinusBtn')?.addEventListener('click', () => updateTempoPct(state.tempoPct - 1));
  document.getElementById('tempoPlusBtn')?.addEventListener('click', () => updateTempoPct(state.tempoPct + 1));

  const tempoSlider = document.getElementById('tempoSlider') as HTMLInputElement | null;
  tempoSlider?.addEventListener('input', () => {
    state.tempoPct = clampTempoPct(Number(tempoSlider.value));
    const valEl = document.querySelector('[aria-label="TEMPO 속도 조절"] .control-value');
    if (valEl) valEl.textContent = `${state.tempoPct}%`;
  });
  tempoSlider?.addEventListener('change', () => {
    state.tempoPct = clampTempoPct(Number(tempoSlider.value));
    renderApp();
    scheduleBackgroundRender();
  });

  document.getElementById('resetBtn')?.addEventListener('click', resetAllAdjustments);

  document.getElementById('fmtMp3Btn')?.addEventListener('click', () => {
    state.exportFormat = 'mp3';
    renderApp();
  });
  document.getElementById('fmtWavBtn')?.addEventListener('click', () => {
    state.exportFormat = 'wav';
    renderApp();
  });

  document.getElementById('exportBtn')?.addEventListener('click', () => {
    void handleExport();
  });

  const engineSelect = document.getElementById('engineSelect') as HTMLSelectElement | null;
  engineSelect?.addEventListener('change', () => {
    state.engine = engineSelect.value as AudioEngineId;
    renderApp();
    scheduleBackgroundRender();
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.addEventListener('resize', () => {
  waveformView?.draw();
});

renderApp();
