export interface WaveformViewState {
  peaks: number[];
  duration: number;
  currentTime: number;
  pointA: number | null;
  pointB: number | null;
  abEnabled: boolean;
}

export class WaveformCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly onSeek: (originalTime: number) => void;
  private state: WaveformViewState = {
    peaks: [],
    duration: 0,
    currentTime: 0,
    pointA: null,
    pointB: null,
    abEnabled: false,
  };
  private isDragging = false;

  constructor(canvas: HTMLCanvasElement, onSeek: (originalTime: number) => void) {
    this.canvas = canvas;
    this.onSeek = onSeek;
    this.bindEvents();
  }

  update(next: Partial<WaveformViewState>): void {
    this.state = { ...this.state, ...next };
    this.draw();
  }

  private bindEvents(): void {
    const resolveTimeFromPointer = (clientX: number): number | null => {
      if (this.state.duration <= 0) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0) return null;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return ratio * this.state.duration;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state.duration <= 0) return;
      this.isDragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      const t = resolveTimeFromPointer(e.clientX);
      if (t !== null) this.onSeek(t);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const t = resolveTimeFromPointer(e.clientX);
      if (t !== null) this.onSeek(t);
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  draw(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = this.canvas.clientWidth || 320;
    const height = this.canvas.clientHeight || 96;

    if (this.canvas.width !== Math.round(width * dpr) || this.canvas.height !== Math.round(height * dpr)) {
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
    }

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const topPad = 20;
    const waveHeight = height - topPad - 6;
    const centerY = topPad + waveHeight / 2;

    const { peaks, duration, currentTime, pointA, pointB, abEnabled } = this.state;

    // Shaded A-B region
    if (duration > 0 && pointA !== null && pointB !== null) {
      const xA = (pointA / duration) * width;
      const xB = (pointB / duration) * width;
      ctx.fillStyle = abEnabled ? 'rgba(3, 90, 172, 0.12)' : 'rgba(3, 90, 172, 0.06)';
      ctx.fillRect(xA, topPad, Math.max(2, xB - xA), waveHeight);
    }

    // Bars
    const bars = peaks.length > 0 ? peaks : new Array(64).fill(0.2);
    const gap = 2;
    const barWidth = Math.max(2, (width - gap * (bars.length - 1)) / bars.length);
    const playRatio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
    const playX = playRatio * width;

    for (let i = 0; i < bars.length; i++) {
      const x = i * (barWidth + gap);
      const barH = Math.max(4, bars[i] * waveHeight * 0.9);
      const y = centerY - barH / 2;
      const isPlayed = x + barWidth * 0.5 <= playX;
      ctx.fillStyle = isPlayed ? '#035AAC' : '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barH, Math.min(2, barWidth / 2));
      ctx.fill();
    }

    // A and B markers
    if (duration > 0) {
      const drawMarker = (timeSec: number | null, label: string) => {
        if (timeSec === null) return;
        const x = Math.max(10, Math.min(width - 10, (timeSec / duration) * width));
        ctx.strokeStyle = '#035AAC';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, topPad);
        ctx.lineTo(x, height - 4);
        ctx.stroke();

        const badgeW = 18;
        const badgeH = 16;
        ctx.fillStyle = '#035AAC';
        ctx.beginPath();
        ctx.roundRect(x - badgeW / 2, 1, badgeW, badgeH, 4);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, 1 + badgeH / 2 + 0.5);
      };

      drawMarker(pointA, 'A');
      drawMarker(pointB, 'B');
    }

    // Playhead line
    if (duration > 0) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playX, topPad - 2);
      ctx.lineTo(playX, height - 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
