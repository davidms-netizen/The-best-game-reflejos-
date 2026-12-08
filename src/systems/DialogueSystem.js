import { DIALOGOS } from '../data/dialogos.js';

export class DialogueSystem {
  constructor(eventBus, subtitles) {
    this.eventBus = eventBus;
    this.subtitles = subtitles;
    this.lines = [];
    this.index = 0;
    this.remaining = 0;
    this.active = false;
  }

  start(id) {
    const dialogue = DIALOGOS[id];
    if (!dialogue) throw new Error(`Diálogo desconocido: ${id}`);
    if (this.active) this.cancel();
    this.lines = dialogue.lineas;
    this.index = 0;
    this.active = true;
    this.eventBus.emit('dialogo:inicio', id);
    this.showNextLine();
  }

  update(delta) {
    if (!this.active) return;
    this.remaining -= delta;
    if (this.remaining <= 0) this.showNextLine();
  }

  showNextLine() {
    if (this.index >= this.lines.length) {
      this.active = false;
      this.eventBus.emit('dialogo:fin');
      return;
    }
    const line = this.lines[this.index];
    this.index += 1;
    this.remaining = Math.max(2.4, line.texto.length / 15);
    this.subtitles.show(`${line.quien}: ${line.texto}`, 'subtitulo', this.remaining * 1000);
    this.eventBus.emit('dialogo:linea', line);
  }

  cancel() {
    this.active = false;
    this.lines = [];
    this.remaining = 0;
  }
}
