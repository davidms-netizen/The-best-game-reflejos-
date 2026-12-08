export const NOTAS = Object.freeze([
  {
    id: 'nota-01',
    titulo: 'Parte de mantenimiento',
    texto: 'La lluvia arrastra un olor a aceite desde el casino clausurado. El supervisor ordenó revisar el drenaje antes del turno de noche.',
  },
  {
    id: 'nota-02',
    titulo: 'Orden de ensayo 09-B',
    texto: 'Se autoriza una prueba breve del generador bajo el casino. Mantener cerradas las compuertas y no conectar el circuito al agua de lluvia.',
  },
  {
    id: 'nota-03',
    titulo: 'Registro de laboratorio',
    texto: 'El campo de energía persiste después de apagar la máquina. Una película oscura se pega a los cables y responde a las vibraciones.',
  },
  {
    id: 'nota-04',
    titulo: 'Informe de incidente',
    texto: 'La contención falló. El agua de lluvia entró en la cámara y llevó el residuo hacia los túneles. Se evacúa al personal de inmediato.',
  },
  {
    id: 'nota-05',
    titulo: 'Diario de una residente',
    texto: 'Anoche vi figuras al otro lado del charco. No dejaron huellas. Cuando la corriente cambió, ellas siguieron caminando contra ella.',
  },
  {
    id: 'nota-06',
    titulo: 'Transcripción de radio',
    texto: '...equipo de rescate, respondan... el agua trae voces desde la sala del generador... no sigan la señal hacia el norte...',
  },
  {
    id: 'nota-07',
    titulo: 'Apunte en la pared',
    texto: 'Para abrir el panel: primero la fase alta, luego la baja y al final la media. La máquina siempre cuenta hacia atrás.',
  },
  {
    id: 'nota-08',
    titulo: 'Bitácora del casino',
    texto: 'El letrero marcó 777 durante el apagón, aunque el edificio lleva años sin corriente. Algo respondió desde el subsuelo.',
  },
  {
    id: 'nota-09',
    titulo: 'Diario del técnico',
    texto: 'Las siluetas aparecen donde el residuo alcanza el agua. No son personas atrapadas: parecen una copia incompleta de todo lo que toca la corriente.',
  },
  {
    id: 'nota-10',
    titulo: 'Último informe',
    texto: 'La prueba de energía debe quedar sellada para siempre. Si alguien encuentra estas páginas, no reactive el generador principal.',
  },
]);

export const PUZZLES = Object.freeze({
  tablero_fases: { sequence: [3, 1, 2], label: 'panel de fases' },
  tablero_respaldo: { sequence: [2, 3, 1], label: 'panel de respaldo' },
});

export const EASTER_EGGS = Object.freeze([
  { id: 'easter-01', title: 'La tragaperras 777', x: -101, z: -47, kind: 'tragamonedas' },
  { id: 'easter-02', title: 'El cartel de Las Vegas', x: 58, z: -90, kind: 'letrero' },
  { id: 'easter-03', title: 'Los dados cargados', x: -2, z: -18, kind: 'dados' },
  { id: 'easter-04', title: 'El gato del campamento', x: -59, z: -49, kind: 'gato' },
  { id: 'easter-05', title: 'La transmisión oculta', x: 35, z: -70, kind: 'radio' },
  { id: 'easter-06', title: 'El as de picas', x: 50, z: -111, kind: 'carta' },
  { id: 'easter-07', title: 'La ficha de la suerte', x: -92, z: -50, kind: 'dolar' },
  { id: 'easter-08', title: 'La estrella de neón', x: 1, z: -122, kind: 'estrella' },
]);

export const FLAGS = Object.freeze({
  bateria_compartida: ['compartir', 'reservar'],
  radio: ['apagar', 'dejar_sonar'],
  vecino_herido: ['ayudar', 'seguir'],
});
