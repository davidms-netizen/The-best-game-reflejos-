export class SubtitleSystem {
  constructor(subtitleElement, thoughtElement) {
    this.subtitleElement = subtitleElement;
    this.thoughtElement = thoughtElement;
    this.timers = new Map();
    this.enabled = true;
  }

  show(text, type = 'subtitulo', duration = 3000) {
    if (!this.enabled) return;
    const isThought = type === 'pensamiento';
    const element = isThought ? this.thoughtElement : this.subtitleElement;
    const key = isThought ? 'pensamiento' : 'subtitulo';
    window.clearTimeout(this.timers.get(key));
    element.textContent = text;
    element.classList.add('texto-visible');
    this.timers.set(key, window.setTimeout(() => {
      element.classList.remove('texto-visible');
    }, duration));
  }

  think(text, duration = 3000) {
    this.show(text, 'pensamiento', duration);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) return;
    for (const [key, timer] of this.timers) {
      window.clearTimeout(timer);
      const element = key === 'pensamiento' ? this.thoughtElement : this.subtitleElement;
      element.classList.remove('texto-visible');
    }
    this.timers.clear();
  }
}
