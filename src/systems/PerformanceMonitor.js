const PRESETS = {
  baja: { scale: 1, shadows: false },
  media: { scale: 1, shadows: true },
  alta: { scale: 1, shadows: true },
  auto: { scale: 1, shadows: true },
};

export class PerformanceMonitor {
  constructor(onChange) {
    this.onChange = onChange;
    this.mode = 'auto';
    this.scale = 1;
    this.shadows = true;
    this.elapsed = 0;
    this.frames = 0;
    this.lowWindows = 0;
    this.highWindows = 0;
    this.targetFps = matchMedia('(pointer: coarse)').matches ? 30 : 60;
    this.setMode(this.mode);
  }

  setMode(mode) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, mode)) {
      throw new Error(`Calidad gráfica desconocida: ${mode}`);
    }
    this.mode = mode;
    this.elapsed = 0;
    this.frames = 0;
    this.lowWindows = 0;
    this.highWindows = 0;
    const preset = PRESETS[mode];
    this.scale = preset.scale;
    this.shadows = preset.shadows;
    this.apply();
  }

  sample(delta) {
    if (this.mode !== 'auto' || delta <= 0) return;
    this.elapsed += delta;
    this.frames += 1;
    if (this.elapsed < 2) return;

    const fps = this.frames / this.elapsed;
    this.elapsed = 0;
    this.frames = 0;
    if (fps < this.targetFps - 3) {
      this.lowWindows += 1;
      this.highWindows = 0;
    } else if (fps > this.targetFps + 10) {
      this.highWindows += 1;
      this.lowWindows = 0;
    } else {
      this.lowWindows = 0;
      this.highWindows = 0;
    }

    if (this.lowWindows >= 2 && this.scale > 0.65) {
      this.scale = Math.max(0.65, this.scale - 0.15);
      if (this.scale <= 0.85) this.shadows = false;
      this.lowWindows = 0;
      this.apply();
    } else if (this.highWindows >= 3 && this.scale < 1.3) {
      this.scale = Math.min(1.3, this.scale + 0.1);
      if (this.scale >= 0.95) this.shadows = true;
      this.highWindows = 0;
      this.apply();
    }
  }

  apply() {
    this.onChange({ mode: this.mode, scale: this.scale, shadows: this.shadows });
  }
}
