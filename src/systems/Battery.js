export class Battery {
  constructor(eventBus, initialCharge = 100) {
    this.eventBus = eventBus;
    this.charge = initialCharge;
    this.lastPublished = Math.ceil(initialCharge);
    this.lowWarningSent = false;
  }

  update(delta, lightOn, focused) {
    if (!lightOn || this.charge <= 0) return;
    const drainPerSecond = focused ? 9 : 0.42;
    const previous = this.charge;
    this.charge = Math.max(0, this.charge - drainPerSecond * delta);
    const displayedCharge = Math.ceil(this.charge);

    if (displayedCharge !== this.lastPublished) {
      this.lastPublished = displayedCharge;
      this.eventBus.emit('bateria:cambio', { charge: displayedCharge });
    }
    if (!this.lowWarningSent && previous >= 20 && this.charge < 20) {
      this.lowWarningSent = true;
      this.eventBus.emit('bateria:baja', { charge: displayedCharge });
    }
    if (previous > 0 && this.charge === 0) this.eventBus.emit('bateria:vacia');
  }

  collect(amount) {
    if (!Number.isFinite(amount) || amount <= 0 || this.charge >= 100) return false;
    this.charge = Math.min(100, this.charge + amount);
    this.lastPublished = Math.ceil(this.charge);
    if (this.charge >= 22) this.lowWarningSent = false;
    this.eventBus.emit('bateria:cambio', { charge: this.lastPublished });
    return true;
  }

  reset() {
    this.charge = 100;
    this.lastPublished = 100;
    this.lowWarningSent = false;
    this.eventBus.emit('bateria:cambio', { charge: 100 });
  }
}
