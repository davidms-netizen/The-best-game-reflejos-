const STORAGE_KEY = 'los-reflejos-finales-v1';
const ENDING_IDS = ['estandar', 'secreto'];

export class Endings {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.lastError = null;
    this.unlocked = this.readUnlocked();
  }

  resolve(progress) {
    const secret = progress.keys.length >= 3 && progress.generatorOverloaded;
    const flags = progress.flags;
    let survivors = 9;
    if (flags.bateria_compartida === 'compartir') survivors += 1;
    if (flags.bateria_compartida === 'reservar') survivors -= 1;
    if (flags.radio === 'dejar_sonar') survivors -= 2;
    if (flags.radio === 'apagar') survivors += 1;
    if (flags.vecino_herido === 'ayudar') survivors += 2;
    if (flags.vecino_herido === 'seguir') survivors -= 3;
    survivors = Math.max(1, survivors);

    const details = [];
    if (flags.bateria_compartida === 'compartir') details.push('El herido usa la batería compartida y alcanza la calle con el grupo.');
    if (flags.bateria_compartida === 'reservar') details.push('El herido se queda atrás cuando el agua cubre el campamento.');
    if (flags.radio === 'dejar_sonar') details.push('La señal de la radio conduce a Los Reflejos hasta la salida.');
    if (flags.radio === 'apagar') details.push('La radio apagada evita que la señal atraiga más sombras.');
    if (flags.vecino_herido === 'ayudar') details.push('El vecino ayudado guía a otros sobrevivientes hasta la superficie.');
    if (flags.vecino_herido === 'seguir') details.push('El vecino queda aislado al otro lado de la corriente.');

    return {
      id: secret ? 'secreto' : 'estandar',
      title: secret ? 'EL AMANECER' : 'BAJO LA LLUVIA',
      survivors,
      narrative: secret
        ? `Las tres llaves abren el cuarto de generadores. La descarga recorre el agua y disuelve a Los Reflejos. ${survivors} sobrevivientes alcanzan la calle mientras Mateo sale justo al amanecer. Las luces de los casinos vuelven a encenderse.`
        : `La reja se alza y ${survivors} sobrevivientes llegan a las calles de Las Vegas. La corriente y las sombras arrastran a Mateo hacia el drenaje. Bajo la lluvia, la gente mira las alcantarillas sin saber quién los salvó.`,
      details,
    };
  }

  createStatistics(progress, outcome) {
    return {
      seconds: progress.statistics.elapsedSeconds,
      chips: progress.chips.length,
      notes: progress.notes.length,
      eggs: progress.eggs.length,
      reflections: progress.statistics.dissolvedReflectionIds.length,
      survivors: outcome.survivors,
      endings: [...new Set([...this.unlocked, outcome.id])],
    };
  }

  unlock(endingId) {
    if (!ENDING_IDS.includes(endingId)) throw new Error(`Final desconocido: ${endingId}`);
    if (this.unlocked.includes(endingId)) return true;
    this.unlocked.push(endingId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, endings: this.unlocked }));
      this.lastError = null;
      return true;
    } catch (error) {
      this.unlocked.pop();
      this.reportError('No se pudo guardar el final desbloqueado.', error);
      return false;
    }
  }

  readUnlocked() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.endings)) {
        throw new Error('El registro de finales tiene un formato incompatible.');
      }
      return [...new Set(parsed.endings.filter((ending) => ENDING_IDS.includes(ending)))];
    } catch (error) {
      this.reportError('No se pudieron leer los finales desbloqueados.', error);
      return [];
    }
  }

  reportError(message, error) {
    this.lastError = message;
    console.error(message, error);
    this.eventBus.emit('save:error', message);
  }
}

export function formatPlayTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}
