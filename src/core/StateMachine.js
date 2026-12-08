import { ESTADOS } from '../data/states.js';

const TRANSICIONES = {
  [ESTADOS.CARGANDO]: [ESTADOS.MENU],
  [ESTADOS.MENU]: [ESTADOS.CINEMATICA, ESTADOS.JUGANDO],
  [ESTADOS.CINEMATICA]: [ESTADOS.JUGANDO, ESTADOS.MENU],
  [ESTADOS.JUGANDO]: [ESTADOS.PAUSA, ESTADOS.FINAL],
  [ESTADOS.PAUSA]: [ESTADOS.JUGANDO, ESTADOS.MENU],
  [ESTADOS.FINAL]: [ESTADOS.MENU],
};

export class StateMachine {
  constructor(initialState, eventBus) {
    this.current = initialState;
    this.eventBus = eventBus;
  }

  change(nextState) {
    if (nextState === this.current) return;
    if (!Object.values(ESTADOS).includes(nextState)) {
      throw new Error(`Estado desconocido: ${nextState}`);
    }
    if (!TRANSICIONES[this.current]?.includes(nextState)) {
      throw new Error(`Transición de estado no permitida: ${this.current} → ${nextState}`);
    }
    const previousState = this.current;
    this.current = nextState;
    this.eventBus.emit('estado:cambio', { previousState, currentState: nextState });
  }
}
