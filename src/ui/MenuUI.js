import { ESTADOS } from '../data/states.js';
import { EASTER_EGGS, NOTAS } from '../data/secrets.js';
import { formatPlayTime } from '../systems/Endings.js';

export class MenuUI {
  constructor(settings, callbacks) {
    this.settings = settings;
    this.callbacks = callbacks;
    this.elements = {
      loading: document.querySelector('#pantalla-carga'),
      menu: document.querySelector('#menu-principal'),
      intro: document.querySelector('#introduccion'),
      pause: document.querySelector('#pantalla-pausa'),
      final: document.querySelector('#pantalla-final'),
      game: document.querySelector('#interfaz-juego'),
      options: document.querySelector('#modal-opciones'),
      credits: document.querySelector('#modal-creditos'),
      note: document.querySelector('#modal-nota'),
      journal: document.querySelector('#modal-diario'),
      decision: document.querySelector('#modal-decision'),
      installDialog: document.querySelector('#modal-instalar-ios'),
      continue: document.querySelector('#boton-continuar-partida'),
      loadingProgress: document.querySelector('#progreso-carga'),
      loadingText: document.querySelector('#texto-carga'),
      loadingTip: document.querySelector('#consejo-carga'),
      volume: document.querySelector('#opcion-volumen'),
      sensitivity: document.querySelector('#opcion-sensibilidad'),
      quality: document.querySelector('#opcion-calidad'),
      subtitles: document.querySelector('#opcion-subtitulos'),
      textSize: document.querySelector('#opcion-tamano-texto'),
      colorBlind: document.querySelector('#opcion-daltonico'),
      reduceScares: document.querySelector('#opcion-reducir-sustos'),
      volumeOutput: document.querySelector('#valor-volumen'),
      sensitivityOutput: document.querySelector('#valor-sensibilidad'),
      gameMessage: document.querySelector('#mensaje-juego'),
      battery: document.querySelector('#hud-bateria'),
      flashlight: document.querySelector('#estado-linterna'),
      focus: document.querySelector('#estado-haz'),
      air: document.querySelector('#hud-aire'),
      airValue: document.querySelector('#valor-aire'),
      airBar: document.querySelector('#barra-aire'),
      objective: document.querySelector('#objetivo-actual'),
      tutorial: document.querySelector('#consejo-tutorial'),
      browserStatus: document.querySelector('#estado-app'),
      interaction: document.querySelector('#indicador-interaccion'),
      noteTitle: document.querySelector('#titulo-nota'),
      noteText: document.querySelector('#texto-nota'),
      journalContent: document.querySelector('#diario-contenido'),
      decisionTitle: document.querySelector('#titulo-decision'),
      decisionText: document.querySelector('#texto-decision'),
      decisionOptions: document.querySelector('#opciones-decision'),
      finalTitle: document.querySelector('#titulo-final'),
      finalText: document.querySelector('#texto-final'),
      finalDetails: document.querySelector('#detalles-final'),
      finalStats: document.querySelector('#estadisticas-final'),
      finalUnlocked: document.querySelector('#finales-finales-desbloqueados'),
      menuUnlocked: document.querySelector('#finales-desbloqueados'),
      finalStory: document.querySelector('#vista-final-historia'),
      finalCredits: document.querySelector('#vista-final-creditos'),
      finalCreditsStats: document.querySelector('#creditos-estadisticas-final'),
    };
    this.journalProgress = null;
    this.journalTab = 'notas';
    this.bindEvents();
    this.syncOptions();
  }

  bindEvents() {
    document.querySelector('#boton-jugar').addEventListener('click', this.callbacks.start);
    document.querySelector('#boton-continuar-partida').addEventListener('click', this.callbacks.continueGame);
    document.querySelector('#boton-continuar').addEventListener('click', this.callbacks.continue);
    document.querySelector('#boton-reanudar').addEventListener('click', this.callbacks.resume);
    document.querySelector('#boton-volver-menu').addEventListener('click', this.callbacks.returnToMenu);
    document.querySelector('#boton-final-menu').addEventListener('click', this.callbacks.returnToMenu);
    document.querySelector('#boton-rejugar').addEventListener('click', this.callbacks.replay);
    document.querySelector('#boton-rejugar-creditos').addEventListener('click', this.callbacks.replay);
    document.querySelector('#boton-creditos-final').addEventListener('click', () => this.showFinalCredits(true));
    document.querySelector('#boton-creditos-volver').addEventListener('click', () => this.showFinalCredits(false));
    document.querySelector('#boton-guardar-partida').addEventListener('click', this.callbacks.saveGame);
    document.querySelector('#boton-guardar-diario').addEventListener('click', this.callbacks.saveGame);
    document.querySelector('#cerrar-diario').addEventListener('click', this.callbacks.closeJournal);
    for (const tab of document.querySelectorAll('[data-diario-tab]')) {
      tab.addEventListener('click', () => {
        this.journalTab = tab.dataset.diarioTab;
        this.renderJournal();
      });
    }
    document.querySelector('#boton-opciones').addEventListener('click', () => this.openModal(this.elements.options));
    document.querySelector('#boton-creditos').addEventListener('click', () => this.openModal(this.elements.credits));
    document.querySelector('#cerrar-nota').addEventListener('click', () => this.callbacks.closeNote?.());
    for (const button of document.querySelectorAll('[data-cerrar-nota]')) {
      button.addEventListener('click', () => this.callbacks.closeNote?.());
    }
    for (const button of document.querySelectorAll('[data-cerrar-modal]')) {
      button.addEventListener('click', () => this.closeModals());
    }

    this.elements.volume.addEventListener('input', () => this.saveOptions());
    this.elements.sensitivity.addEventListener('input', () => this.saveOptions());
    this.elements.quality.addEventListener('change', () => this.saveOptions());
    for (const option of [this.elements.subtitles, this.elements.textSize, this.elements.colorBlind, this.elements.reduceScares]) {
      option.addEventListener('change', () => this.saveOptions());
    }
    for (const modal of [this.elements.options, this.elements.credits]) {
      modal.addEventListener('pointerdown', (event) => {
        if (event.target === modal) this.closeModals();
      });
    }
  }

  syncOptions() {
    const { volumen, sensibilidad, calidad } = this.settings.value;
    this.elements.volume.value = String(volumen);
    this.elements.sensitivity.value = String(sensibilidad);
    this.elements.quality.value = calidad;
    this.elements.subtitles.checked = this.settings.value.subtitulos;
    this.elements.textSize.value = this.settings.value.tamanoTexto;
    this.elements.colorBlind.checked = this.settings.value.modoDaltonico;
    this.elements.reduceScares.checked = this.settings.value.reducirSustos;
    this.elements.volumeOutput.value = `${volumen}%`;
    this.elements.sensitivityOutput.value = `${sensibilidad}%`;
  }

  saveOptions() {
    const settings = this.settings.save({
      volumen: Number(this.elements.volume.value),
      sensibilidad: Number(this.elements.sensitivity.value),
      calidad: this.elements.quality.value,
      subtitulos: this.elements.subtitles.checked,
      tamanoTexto: this.elements.textSize.value,
      modoDaltonico: this.elements.colorBlind.checked,
      reducirSustos: this.elements.reduceScares.checked,
    });
    this.elements.volumeOutput.value = `${settings.volumen}%`;
    this.elements.sensitivityOutput.value = `${settings.sensibilidad}%`;
    this.callbacks.settingsChanged(settings);
  }

  showState(state) {
    this.elements.note.classList.add('pantalla-oculta');
    this.elements.journal.classList.add('pantalla-oculta');
    this.elements.decision.classList.add('pantalla-oculta');
    this.elements.installDialog.classList.add('pantalla-oculta');
    this.closeModals();
    for (const element of Object.values(this.elements)) {
      if (element instanceof HTMLElement && element.classList.contains('pantalla')) element.classList.add('pantalla-oculta');
    }
    this.elements.game.classList.toggle('pantalla-oculta', state !== ESTADOS.JUGANDO && state !== ESTADOS.PAUSA);
    if (state === ESTADOS.CARGANDO) this.elements.loading.classList.remove('pantalla-oculta');
    if (state === ESTADOS.MENU) this.elements.menu.classList.remove('pantalla-oculta');
    if (state === ESTADOS.CINEMATICA) this.elements.intro.classList.remove('pantalla-oculta');
    if (state === ESTADOS.PAUSA) this.elements.pause.classList.remove('pantalla-oculta');
    if (state === ESTADOS.FINAL) this.elements.final.classList.remove('pantalla-oculta');
    if (state === ESTADOS.JUGANDO) this.elements.game.classList.remove('pantalla-oculta');
  }

  setLoading(progress, message) {
    this.elements.loadingProgress.style.width = `${progress}%`;
    this.elements.loadingText.textContent = message;
  }

  setLoadingTip(message) {
    this.elements.loadingTip.textContent = message;
  }

  showTutorial(message, duration = 7000) {
    this.elements.tutorial.textContent = message;
    this.elements.tutorial.classList.toggle('consejo-visible', Boolean(message));
    window.clearTimeout(this.tutorialTimeout);
    if (message) {
      this.tutorialTimeout = window.setTimeout(() => {
        this.elements.tutorial.classList.remove('consejo-visible');
      }, duration);
    }
  }

  setBattery(charge) {
    this.elements.battery.textContent = `BATERÍA ${charge}%`;
    this.elements.battery.classList.toggle('bateria-baja', charge < 20);
  }

  setAir(air, visible = true) {
    const value = Math.max(0, Math.min(100, Math.round(air)));
    this.elements.airValue.textContent = `${value}%`;
    this.elements.airBar.style.width = `${value}%`;
    this.elements.air.classList.toggle('aire-visible', visible);
    this.elements.air.classList.toggle('aire-baja', value <= 25);
  }

  setUnlockedEndings(endings) {
    const labels = endings.map((ending) => ending === 'secreto' ? 'AMANECER' : 'BAJO LA LLUVIA');
    const text = labels.length ? `FINALES DESBLOQUEADOS // ${labels.join(' · ')}` : 'ACTOS 1–3 // UNA NOCHE QUE NO TERMINA';
    this.elements.menuUnlocked.textContent = text;
  }

  setFlashlight(enabled) {
    this.elements.flashlight.textContent = enabled ? 'LINTERNA ENCENDIDA' : 'LINTERNA APAGADA';
    this.elements.flashlight.classList.toggle('linterna-apagada', !enabled);
  }

  setFocused(focused) {
    this.elements.focus.classList.toggle('haz-activo', focused);
  }

  showMessage(message) {
    this.elements.gameMessage.textContent = message;
    this.elements.gameMessage.classList.add('mensaje-visible');
    window.clearTimeout(this.messageTimeout);
    this.messageTimeout = window.setTimeout(() => this.elements.gameMessage.classList.remove('mensaje-visible'), 3800);
  }

  setObjective(objective) {
    this.elements.objective.textContent = objective ? `OBJETIVO // ${objective.titulo}` : '';
    this.elements.objective.classList.toggle('objetivo-visible', Boolean(objective));
  }

  setInteraction(label) {
    this.elements.interaction.textContent = label ? `E  ·  ${label}` : '';
    this.elements.interaction.classList.toggle('interaccion-visible', Boolean(label));
  }

  showNote({ titulo, texto }) {
    this.elements.noteTitle.textContent = titulo;
    this.elements.noteText.textContent = texto;
    this.elements.note.classList.remove('pantalla-oculta');
  }

  closeNote() {
    this.elements.note.classList.add('pantalla-oculta');
  }

  setContinueAvailable(available) {
    this.elements.continue.classList.toggle('pantalla-oculta', !available);
  }

  showDecision({ title, text, options }) {
    this.elements.decisionTitle.textContent = title;
    this.elements.decisionText.textContent = text;
    this.elements.decisionOptions.replaceChildren();
    for (const option of options) {
      const button = document.createElement('button');
      button.className = 'boton boton-principal';
      button.textContent = option.label;
      button.addEventListener('click', () => this.callbacks.chooseDecision(option.value));
      this.elements.decisionOptions.append(button);
    }
    this.elements.decision.classList.remove('pantalla-oculta');
  }

  closeDecision() {
    this.elements.decision.classList.add('pantalla-oculta');
  }

  openJournal(progress) {
    this.journalProgress = progress;
    this.journalTab = 'notas';
    this.elements.journal.classList.remove('pantalla-oculta');
    this.renderJournal();
  }

  closeJournal() {
    this.elements.journal.classList.add('pantalla-oculta');
  }

  renderJournal() {
    const progress = this.journalProgress;
    if (!progress) return;
    for (const tab of document.querySelectorAll('[data-diario-tab]')) {
      tab.classList.toggle('activa', tab.dataset.diarioTab === this.journalTab);
    }
    const content = this.elements.journalContent;
    content.replaceChildren();
    if (this.journalTab === 'notas') {
      const heading = document.createElement('h3');
      heading.textContent = `NOTAS LEÍDAS // ${progress.notes.length}/10`;
      content.append(heading);
      const list = document.createElement('ol');
      for (const [index, note] of NOTAS.entries()) {
        if (!progress.notes.includes(note.id)) continue;
        const item = document.createElement('li');
        item.textContent = `${index + 1}. ${note.titulo} — ${note.texto}`;
        list.append(item);
      }
      if (!list.childElementCount) list.textContent = 'Todavía no has encontrado notas.';
      content.append(list);
      return;
    }
    if (this.journalTab === 'inventario') {
      const list = document.createElement('ul');
      for (const line of [
        `Fichas antiguas: ${progress.chips.length}/20`,
        `Llaves maestras: ${progress.keys.length}/3`,
        `Easter eggs: ${progress.eggs.length}/8`,
        `Zonas exploradas: ${progress.exploredAreas.length}`,
      ]) {
        const item = document.createElement('li');
        item.textContent = line;
        list.append(item);
      }
      content.append(list);
      if (progress.chips.length >= 10) {
        const color = document.createElement('button');
        color.className = 'boton boton-principal';
        color.textContent = `CAMBIAR COLOR DE LINTERNA // ${progress.flashlightColor}`;
        color.addEventListener('click', this.callbacks.cycleFlashlightColor);
        content.append(color);
      } else {
        const hint = document.createElement('p');
        hint.textContent = 'Encuentra 10 fichas para desbloquear colores de linterna.';
        content.append(hint);
      }
      return;
    }
    if (this.journalTab === 'mapa') {
      this.renderMap(content, progress.exploredAreas);
      return;
    }
    const heading = document.createElement('h3');
    heading.textContent = 'RECOMPENSAS DE EXPLORACIÓN';
    content.append(heading);
    const gallery = document.createElement('p');
    gallery.textContent = progress.chips.length >= 20
      ? `GALERÍA DESBLOQUEADA // ${progress.eggs.length} de 8 secretos registrados.`
      : `Galería bloqueada. Reúne las 20 fichas antiguas (${progress.chips.length}/20).`;
    content.append(gallery);
    const found = document.createElement('ul');
    for (const egg of progress.eggs) {
      const item = document.createElement('li');
      item.textContent = EASTER_EGGS.find((entry) => entry.id === egg)?.title ?? egg;
      found.append(item);
    }
    content.append(found);
  }

  renderMap(container, exploredAreas) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 360 270');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Mapa dibujado de los túneles y sus rutas ocultas');
    const routes = [
      { areas: ['campamento', 'tunel-central'], d: 'M45 25 C55 55 42 79 58 103 S48 145 62 174 S45 220 65 245' },
      { areas: ['tunel-central', 'campamento-oeste'], d: 'M58 103 C98 110 112 122 138 119' },
      { areas: ['campamento-oeste', 'vent-oeste', 'laboratorio'], d: 'M138 119 C150 89 165 80 192 82 S216 70 232 63' },
      { areas: ['tunel-profundo', 'sala-maquinas'], d: 'M62 174 C103 163 150 175 207 167' },
      { areas: ['tunel-profundo', 'vent-central', 'archivo'], d: 'M62 174 C103 175 122 151 147 151 S184 180 219 205' },
      { areas: ['salida', 'drenaje-principal'], d: 'M65 245 C120 252 185 252 245 236' },
    ];
    for (const route of routes) {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', route.d);
      path.setAttribute('class', `trazo-mapa${route.areas.some((area) => exploredAreas.includes(area)) ? ' descubierta' : ''}`);
      svg.append(path);
    }
    const areas = [
      ['campamento', 45, 25, 'CAMPAMENTO'],
      ['tunel-central', 58, 103, 'TÚNEL'],
      ['campamento-oeste', 138, 119, 'CAMPAMENTO OESTE'],
      ['vent-oeste', 175, 83, 'DUCTO'],
      ['tunel-profundo', 62, 174, 'TÚNEL PROFUNDO'],
      ['sala-maquinas', 207, 167, 'MÁQUINAS'],
      ['laboratorio', 232, 63, 'LAB. CASINO'],
      ['vent-central', 147, 151, 'DUCTO ESTE'],
      ['archivo', 219, 205, 'ARCHIVO'],
      ['salida', 65, 245, 'REJA'],
      ['drenaje-principal', 245, 236, 'DRENAJE FINAL'],
    ];
    for (const [id, x, y, label] of areas) {
      const group = document.createElementNS(svgNS, 'g');
      group.setAttribute('class', `zona-mapa${exploredAreas.includes(id) ? ' descubierta' : ''}`);
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', x);
      circle.setAttribute('cy', y);
      circle.setAttribute('r', 5);
      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('x', x + 8);
      text.setAttribute('y', y + 3);
      text.textContent = label;
      group.append(circle, text);
      svg.append(group);
    }
    container.append(svg);
    const hint = document.createElement('p');
    hint.textContent = 'El trazo se revela al recorrer cada zona. Las marcas tenues son caminos aún desconocidos.';
    container.append(hint);
  }

  setFinalText(text) {
    this.elements.finalText.textContent = text;
  }

  showFinal(outcome, statistics) {
    this.elements.finalTitle.textContent = outcome.title;
    this.elements.finalText.textContent = outcome.narrative;
    this.elements.finalDetails.replaceChildren();
    for (const detail of outcome.details) {
      const item = document.createElement('li');
      item.textContent = detail;
      this.elements.finalDetails.append(item);
    }
    this.elements.finalStats.replaceChildren();
    const cards = [
      ['TIEMPO', formatPlayTime(statistics.seconds)],
      ['FICHAS', `${statistics.chips}/20`],
      ['NOTAS', `${statistics.notes}/10`],
      ['SECRETOS', `${statistics.eggs}/8`],
      ['REFLEJOS DISUELTOS', String(statistics.reflections)],
      ['SUPERVIVIENTES', String(statistics.survivors)],
    ];
    for (const [label, value] of cards) {
      const card = document.createElement('div');
      card.className = 'estadistica-final';
      const amount = document.createElement('strong');
      amount.textContent = value;
      card.append(amount, document.createTextNode(label));
      this.elements.finalStats.append(card);
    }
    const unlocked = statistics.endings.map((ending) => ending === 'secreto' ? 'AMANECER' : 'BAJO LA LLUVIA');
    const endingsText = `FINALES DESBLOQUEADOS // ${unlocked.join(' · ')}`;
    this.elements.finalUnlocked.textContent = endingsText;
    this.elements.finalCreditsStats.textContent = `${formatPlayTime(statistics.seconds)} // ${statistics.chips} fichas // ${statistics.notes} notas // ${statistics.reflections} Reflejos disueltos`;
    this.showFinalCredits(false);
  }

  showFinalCredits(show) {
    this.elements.finalStory.classList.toggle('pantalla-oculta', show);
    this.elements.finalCredits.classList.toggle('pantalla-oculta', !show);
  }

  openModal(modal) {
    this.closeModals();
    modal.classList.remove('pantalla-oculta');
  }

  closeModals() {
    this.elements.options.classList.add('pantalla-oculta');
    this.elements.credits.classList.add('pantalla-oculta');
  }
}
