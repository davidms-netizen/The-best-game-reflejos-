import { CLAVE_CONFIGURACION, CONFIGURACION_INICIAL } from '../data/states.js';

const CALIDADES = new Set(['auto', 'baja', 'media', 'alta']);
const TAMANOS_TEXTO = new Set(['normal', 'grande']);

export class SettingsSystem {
  constructor() {
    this.value = this.load();
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(CLAVE_CONFIGURACION) ?? '{}');
      return {
        volumen: this.clampNumber(saved.volumen, 0, 100, CONFIGURACION_INICIAL.volumen),
        sensibilidad: this.clampNumber(saved.sensibilidad, 10, 100, CONFIGURACION_INICIAL.sensibilidad),
        calidad: CALIDADES.has(saved.calidad) ? saved.calidad : CONFIGURACION_INICIAL.calidad,
        subtitulos: saved.subtitulos !== false,
        tamanoTexto: TAMANOS_TEXTO.has(saved.tamanoTexto) ? saved.tamanoTexto : CONFIGURACION_INICIAL.tamanoTexto,
        modoDaltonico: saved.modoDaltonico === true,
        reducirSustos: saved.reducirSustos === true,
      };
    } catch (error) {
      console.warn('No se pudo leer la configuración guardada; se usarán los valores iniciales.', error);
      return { ...CONFIGURACION_INICIAL };
    }
  }

  clampNumber(value, min, max, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  }

  save(nextValue) {
    this.value = {
      volumen: this.clampNumber(nextValue.volumen, 0, 100, CONFIGURACION_INICIAL.volumen),
      sensibilidad: this.clampNumber(nextValue.sensibilidad, 10, 100, CONFIGURACION_INICIAL.sensibilidad),
      calidad: CALIDADES.has(nextValue.calidad) ? nextValue.calidad : CONFIGURACION_INICIAL.calidad,
      subtitulos: nextValue.subtitulos !== false,
      tamanoTexto: TAMANOS_TEXTO.has(nextValue.tamanoTexto) ? nextValue.tamanoTexto : CONFIGURACION_INICIAL.tamanoTexto,
      modoDaltonico: nextValue.modoDaltonico === true,
      reducirSustos: nextValue.reducirSustos === true,
    };
    try {
      localStorage.setItem(CLAVE_CONFIGURACION, JSON.stringify(this.value));
    } catch (error) {
      console.error('No se pudo guardar la configuración en este navegador.', error);
    }
    return this.value;
  }
}
