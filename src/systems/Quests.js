const OBJETIVOS = {
  investigar_vecino: { titulo: 'Investiga lo que vio el vecino', acto: 1 },
  desaparecidos: { titulo: 'Encuentra a los desaparecidos', acto: 1 },
  seguir_radio: { titulo: 'Sigue la señal de la radio', acto: 2 },
  abrir_reja: { titulo: 'Busca una salida hacia la superficie', acto: 2 },
  final_cabina: { titulo: 'Alcanza la cabina de control inundada', acto: 3 },
  final_controls: { titulo: 'Activa las palancas y el tablero eléctrico', acto: 3 },
  final_salida: { titulo: 'Abre la reja y alcanza la superficie', acto: 3 },
};

export class Quests {
  constructor(eventBus, element) {
    this.eventBus = eventBus;
    this.element = element;
    this.current = null;
  }

  activate(id) {
    const objective = OBJETIVOS[id];
    if (!objective) throw new Error(`Objetivo desconocido: ${id}`);
    const previousAct = this.current?.acto;
    this.current = { id, ...objective };
    if (previousAct !== objective.acto) this.eventBus.emit('acto:cambio', objective.acto);
    this.element.textContent = `OBJETIVO // ${objective.titulo}`;
    this.element.classList.add('objetivo-visible');
    this.eventBus.emit('objetivo:activado', this.current);
  }

  complete(id) {
    if (!this.current || this.current.id !== id) return false;
    const completed = this.current;
    this.current = null;
    this.element.classList.remove('objetivo-visible');
    this.eventBus.emit('objetivo:completado', completed);
    return true;
  }

  reset() {
    this.current = null;
    this.element.textContent = '';
    this.element.classList.remove('objetivo-visible');
  }
}
