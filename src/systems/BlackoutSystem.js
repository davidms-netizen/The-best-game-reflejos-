export class BlackoutSystem {
  constructor({ eventBus, lights, audio, subtitles }) {
    this.lights = lights;
    this.audio = audio;
    this.subtitles = subtitles;
    this.phase = 'idle';
    this.phaseTime = 0;
    this.flickerTime = 0;
    this.reducedFlashes = false;
    this.initialLights = {
      ambient: lights.ambient.intensity,
      moonlight: lights.moonlight.intensity,
      neons: lights.neons.map(({ intensity }) => intensity),
      accents: lights.accents.map(({ intensity }) => intensity),
      fire: lights.fire.intensity,
      fireEmissive: lights.fireMesh.material.emissiveIntensity,
    };
    this.eventBus = eventBus;
    this.eventBus.on('mundo:apagón', () => this.start());
  }

  start() {
    if (this.phase !== 'idle') return;
    this.phase = this.reducedFlashes ? 'dark' : 'flicker';
    this.phaseTime = 0;
    this.flickerTime = 0;
    if (this.reducedFlashes) {
      this.setAllDark();
      this.eventBus.emit('apagón:oscuridad');
    }
    this.subtitles.show('El aire huele a aceite quemado...', 'subtitulo', 3600);
    this.subtitles.think('La lluvia ya no suena como lluvia.', 4200);
    this.audio.playMetallicThunder();
    this.eventBus.emit('apagón:inicio');
  }

  update(delta) {
    if (this.phase === 'idle' || this.phase === 'weak') return;
    this.phaseTime += delta;

    if (this.phase === 'flicker') {
      this.flickerTime -= delta;
      if (this.flickerTime <= 0) {
        this.flickerTime = 0.075 + Math.random() * 0.14;
        const on = Math.random() > 0.38;
        this.setNeons(on ? 0.7 + Math.random() * 0.8 : 0);
      }
      if (this.phaseTime >= 0.72) {
        this.phase = 'dark';
        this.phaseTime = 0;
        this.setAllDark();
        this.subtitles.think('No veo nada. Solo queda mi linterna.', 3600);
        this.eventBus.emit('apagón:oscuridad');
      }
      return;
    }

    if (this.phase === 'dark' && this.phaseTime >= 4.5) {
      this.phase = 'weak';
      this.restoreWeakly();
      this.audio.restoreRain();
      this.subtitles.show('Las luces vuelven, débiles y temblorosas.', 'subtitulo', 3400);
      this.eventBus.emit('apagón:fin');
    }
  }

  reset() {
    this.phase = 'idle';
    this.phaseTime = 0;
    this.flickerTime = 0;
    this.lights.ambient.intensity = this.initialLights.ambient;
    this.lights.moonlight.intensity = this.initialLights.moonlight;
    this.lights.neons.forEach(({ light, mesh }, index) => {
      light.intensity = this.initialLights.neons[index];
      mesh.material.color.setScalar(1);
      mesh.visible = true;
    });
    this.lights.accents.forEach(({ light }, index) => {
      light.intensity = this.initialLights.accents[index];
    });
    this.lights.fire.intensity = this.initialLights.fire;
    this.lights.fireMesh.material.emissiveIntensity = this.initialLights.fireEmissive;
    this.audio.restoreRain(true);
  }

  setReducedFlashes(enabled) {
    this.reducedFlashes = enabled;
  }

  setNeons(multiplier) {
    for (const { light, intensity, mesh } of this.lights.neons) {
      light.intensity = intensity * multiplier;
      mesh.material.color.setScalar(multiplier);
      mesh.visible = multiplier > 0.01;
    }
  }

  setAllDark() {
    this.lights.ambient.intensity = 0;
    this.lights.moonlight.intensity = 0;
    this.setNeons(0);
    for (const light of this.lights.accents) light.intensity = 0;
    this.lights.fire.intensity = 0.08;
    this.lights.fireMesh.material.emissiveIntensity = 0.08;
  }

  restoreWeakly() {
    this.lights.ambient.intensity = 0.18;
    this.lights.moonlight.intensity = 0.1;
    this.setNeons(0.14);
    for (const { light, intensity } of this.lights.accents) light.intensity = intensity * 0.12;
    this.lights.fire.intensity = 0;
    this.lights.fireMesh.material.emissiveIntensity = 0;
  }
}
