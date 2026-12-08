export class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.frameId = 0;
    this.lastTime = 0;
    this.running = false;
    this.frame = this.frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = 0;
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  frame(time) {
    if (!this.running) return;
    const delta = this.lastTime === 0 ? 0 : Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    this.update(delta);
    this.render(delta);
    this.frameId = requestAnimationFrame(this.frame);
  }
}
