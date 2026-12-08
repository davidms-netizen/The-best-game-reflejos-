export const ESTADOS = Object.freeze({
  CARGANDO: 'CARGANDO',
  MENU: 'MENU',
  JUGANDO: 'JUGANDO',
  PAUSA: 'PAUSA',
  CINEMATICA: 'CINEMATICA',
  FINAL: 'FINAL',
});

export const CONFIGURACION_INICIAL = Object.freeze({
  volumen: 35,
  sensibilidad: 50,
  calidad: 'auto',
  subtitulos: true,
  tamanoTexto: 'normal',
  modoDaltonico: false,
  reducirSustos: false,
});

export const CLAVE_CONFIGURACION = 'los-reflejos-opciones';
