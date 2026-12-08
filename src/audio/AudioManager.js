export class AudioManager {
  constructor(eventBus, volume) {
    this.eventBus = eventBus;
    this.volume = volume / 100;
    this.context = null;
    this.master = null;
    this.underwaterFilter = null;
    this.waterDepth = 0;
    this.buses = {};
    this.reverb = null;
    this.rainFilter = null;
    this.rainSource = null;
    this.ambientStarted = false;
    this.ambientTimer = null;
    this.heartbeatTimer = 0;
    this.breathTimer = 1;
    this.timers = new Set();
    this.oscillators = [];
    this.radioActive = false;
    this.radioTimer = null;
    this.radioStep = 0;
  }

  startAmbient() {
    if (this.ambientStarted) {
      if (this.context.state === 'suspended') this.resumeContext();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      this.eventBus.emit('audio:error', 'Este navegador no admite audio Web Audio.');
      return;
    }
    this.context = new AudioContextClass();
    this.createBuses();
    this.createReverb();
    this.startRain();
    this.startTensionDrone();
    this.ambientStarted = true;
    this.resumeContext();
    this.scheduleDrip();
  }

  createBuses() {
    this.master = this.context.createGain();
    this.master.gain.value = this.volume;
    this.underwaterFilter = this.context.createBiquadFilter();
    this.underwaterFilter.type = 'lowpass';
    this.underwaterFilter.frequency.value = 18000;
    this.master.connect(this.underwaterFilter);
    this.underwaterFilter.connect(this.context.destination);
    for (const [name, level] of [['musica', 0.48], ['sfx', 0.9], ['ambiente', 0.72]]) {
      const bus = this.context.createGain();
      bus.gain.value = level;
      bus.connect(this.master);
      this.buses[name] = bus;
    }
  }

  createReverb() {
    const sampleRate = this.context.sampleRate;
    const length = Math.floor(sampleRate * 2.8);
    const impulse = this.context.createBuffer(2, length, sampleRate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        const decay = Math.pow(1 - i / length, 2.7);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    this.reverb = this.context.createConvolver();
    this.reverb.buffer = impulse;
    const reverbReturn = this.context.createGain();
    reverbReturn.gain.value = 0.24;
    this.reverb.connect(reverbReturn);
    reverbReturn.connect(this.buses.sfx);
  }

  createNoiseBuffer(duration) {
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) samples[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startRain() {
    this.rainSource = this.context.createBufferSource();
    this.rainSource.buffer = this.createNoiseBuffer(3);
    this.rainSource.loop = true;
    const highPass = this.context.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = 95;
    this.rainFilter = this.context.createBiquadFilter();
    this.rainFilter.type = 'lowpass';
    this.rainFilter.frequency.value = 1450;
    const rainGain = this.context.createGain();
    rainGain.gain.value = 0.2;
    this.rainSource.connect(highPass);
    highPass.connect(this.rainFilter);
    this.rainFilter.connect(rainGain);
    rainGain.connect(this.buses.ambiente);
    this.rainSource.start();
  }

  startTensionDrone() {
    for (const [frequency, detune] of [[41, -7], [43.5, 6]]) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      gain.gain.value = 0.035;
      oscillator.connect(gain);
      gain.connect(this.buses.musica);
      oscillator.start();
      this.oscillators.push(oscillator);
    }
  }

  resumeContext() {
    this.context.resume().catch((error) => {
      console.error('No se pudo reanudar el audio procedural.', error);
      this.eventBus.emit('audio:error', 'El navegador bloqueó el audio. Comprueba los permisos del sitio.');
    });
  }

  connectToBus(source, busName = 'sfx', position = null) {
    let output = source;
    if (position) {
      const panner = this.context.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = 40;
      panner.rolloffFactor = 1.15;
      this.setPannerPosition(panner, position);
      source.connect(panner);
      output = panner;
    }
    output.connect(this.buses[busName]);
    if (this.reverb && busName !== 'musica') output.connect(this.reverb);
  }

  setPannerPosition(panner, position) {
    if (panner.positionX) {
      panner.positionX.value = position.x;
      panner.positionY.value = position.y;
      panner.positionZ.value = position.z;
    } else {
      panner.setPosition(position.x, position.y, position.z);
    }
  }

  updateListener(camera) {
    if (!this.context) return;
    const listener = this.context.listener;
    const position = camera.getWorldPosition(camera.position.clone());
    const forward = camera.getWorldDirection(camera.position.clone());
    const up = camera.up;
    if (listener.positionX) {
      listener.positionX.value = position.x;
      listener.positionY.value = position.y;
      listener.positionZ.value = position.z;
      listener.forwardX.value = forward.x;
      listener.forwardY.value = forward.y;
      listener.forwardZ.value = forward.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    } else {
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  playTone(frequency, duration, type = 'sine', volume = 0.05, endFrequency = frequency * 0.55, position = null, busName = 'sfx') {
    if (!this.context || this.context.state === 'closed') return;
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(1, frequency), now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    envelope.gain.setValueAtTime(Math.max(0.0001, volume), now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    this.connectToBus(envelope, busName, position);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playNoise(duration, volume, { filter = 'lowpass', frequency = 900, position = null, busName = 'sfx' } = {}) {
    if (!this.context || this.context.state === 'closed') return;
    const source = this.context.createBufferSource();
    source.buffer = this.createNoiseBuffer(duration);
    const filterNode = this.context.createBiquadFilter();
    filterNode.type = filter;
    filterNode.frequency.value = frequency;
    const envelope = this.context.createGain();
    const now = this.context.currentTime;
    envelope.gain.setValueAtTime(Math.max(0.0001, volume), now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filterNode);
    filterNode.connect(envelope);
    this.connectToBus(envelope, busName, position);
    source.start(now);
    source.stop(now + duration);
  }

  scheduleDrip() {
    if (!this.ambientStarted) return;
    this.ambientTimer = this.schedule(() => {
      this.ambientTimer = null;
      const position = { x: (Math.random() - 0.5) * 8, y: 3.8, z: -5 - Math.random() * 40 };
      this.playTone(430 + Math.random() * 480, 0.13, 'sine', 0.04, 130, position, 'ambiente');
      this.scheduleDrip();
    }, 900 + Math.random() * 2400);
  }

  schedule(callback, delay) {
    const timer = window.setTimeout(() => {
      this.timers.delete(timer);
      callback();
    }, delay);
    this.timers.add(timer);
    return timer;
  }

  playFootstep(surface, position) {
    if (surface === 'ducto') {
      this.playNoise(0.13, 0.1, { filter: 'highpass', frequency: 850, position });
      this.playTone(430, 0.12, 'triangle', 0.07, 190, position);
      return;
    }
    if (surface === 'agua-profunda') {
      this.playNoise(0.24, 0.16, { filter: 'lowpass', frequency: 410, position });
      this.playTone(82, 0.2, 'triangle', 0.09, 44, position);
      return;
    }
    if (surface === 'charco') {
      this.playNoise(0.12, 0.12, { filter: 'lowpass', frequency: 1100, position });
      this.playTone(145, 0.16, 'sine', 0.08, 65, position);
      return;
    }
    this.playNoise(0.07, 0.09, { filter: 'highpass', frequency: 360, position });
    this.playTone(96, 0.075, 'triangle', 0.06, 52, position);
  }

  playBreath() {
    this.playNoise(0.52, 0.045, { filter: 'bandpass', frequency: 680, busName: 'sfx' });
  }

  playHeartbeat() {
    this.playTone(62, 0.15, 'sine', 0.13, 37);
    this.schedule(() => this.playTone(48, 0.18, 'sine', 0.095, 31), 170);
  }

  playStinger() {
    this.playTone(185, 0.65, 'sawtooth', 0.16, 34);
    this.playTone(91, 0.85, 'triangle', 0.17, 25);
    this.playNoise(0.42, 0.14, { filter: 'lowpass', frequency: 620 });
  }

  playMetallicThunder() {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.rainFilter.frequency.cancelScheduledValues(now);
    this.rainFilter.frequency.setValueAtTime(this.rainFilter.frequency.value, now);
    this.rainFilter.frequency.exponentialRampToValueAtTime(250, now + 0.65);
    this.playNoise(2.4, 0.22, { filter: 'lowpass', frequency: 260 });
    this.playTone(47, 2.1, 'sawtooth', 0.12, 25);
    this.playStinger();
  }

  playVentClank(position) {
    this.playTone(690, 0.32, 'square', 0.055, 112, position);
    this.playNoise(0.24, 0.075, { filter: 'highpass', frequency: 1200, position });
  }

  playCrowdVoices(position) {
    this.playNoise(1.4, 0.12, { filter: 'bandpass', frequency: 430, position });
    this.playTone(176, 1.1, 'triangle', 0.06, 112, position);
    this.schedule(() => this.playTone(224, 0.9, 'sine', 0.045, 138, position), 420);
  }

  playEndingMusic(secret) {
    if (!this.context || !this.buses.musica) return;
    const notes = secret ? [261.6, 329.6, 392, 523.3, 392] : [220, 196, 174.6, 146.8, 130.8];
    this.setBusVolume('musica', secret ? 0.64 : 0.55);
    notes.forEach((note, index) => {
      this.schedule(() => {
        this.playTone(note, 1.45, 'sine', secret ? 0.07 : 0.065, note * 0.98, null, 'musica');
        if (secret) this.playTone(note / 2, 1.7, 'triangle', 0.025, note / 2, null, 'musica');
      }, index * 920);
    });
  }

  startRadio(position) {
    if (!this.context || this.context.state === 'closed') return false;
    if (this.radioActive) return true;
    this.radioActive = true;
    this.radioStep = 0;
    const notes = [392, 494, 587, 494, 440, 523, 659, 523, 349, 440, 523, 440];
    const playNext = () => {
      if (!this.radioActive) return;
      const note = notes[this.radioStep % notes.length];
      const flutter = 1 + Math.sin(this.radioStep * 1.7) * 0.004 + (Math.random() - 0.5) * 0.002;
      this.playTone(note * flutter, 0.34, 'triangle', 0.035, note * 0.96, position, 'musica');
      if (this.radioStep % 3 === 0) {
        this.playTone(note * 0.75 * flutter, 0.31, 'sine', 0.018, note * 0.72, position, 'musica');
      }
      if (this.radioStep % 6 === 5) {
        this.playNoise(0.18, 0.055, { filter: 'bandpass', frequency: 1650, position, busName: 'sfx' });
      }
      if (this.radioStep % 12 === 11) this.playRadioVoice(position);
      this.radioStep += 1;
      this.radioTimer = this.schedule(playNext, 370 + Math.random() * 35);
    };
    playNext();
    this.playNoise(0.5, 0.08, { filter: 'lowpass', frequency: 720, position, busName: 'sfx' });
    return true;
  }

  playRadioVoice(position) {
    if (!this.context || this.context.state === 'closed') return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const lowFormant = this.context.createBiquadFilter();
    const highFormant = this.context.createBiquadFilter();
    const lowGain = this.context.createGain();
    const highGain = this.context.createGain();
    const envelope = this.context.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(116 + Math.random() * 18, now);
    oscillator.frequency.exponentialRampToValueAtTime(78 + Math.random() * 12, now + 0.85);
    lowFormant.type = 'bandpass';
    lowFormant.frequency.value = 620;
    lowFormant.Q.value = 5;
    highFormant.type = 'bandpass';
    highFormant.frequency.value = 1180;
    highFormant.Q.value = 7;
    lowGain.gain.value = 0.65;
    highGain.gain.value = 0.28;
    envelope.gain.setValueAtTime(0.0001, now);
    for (const [start, end] of [[0.04, 0.23], [0.34, 0.52], [0.62, 0.79]]) {
      envelope.gain.setValueAtTime(0.0001, now + start);
      envelope.gain.linearRampToValueAtTime(0.035, now + start + 0.035);
      envelope.gain.setValueAtTime(0.035, now + end - 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + end);
    }
    oscillator.connect(lowFormant);
    oscillator.connect(highFormant);
    lowFormant.connect(lowGain);
    highFormant.connect(highGain);
    lowGain.connect(envelope);
    highGain.connect(envelope);
    this.connectToBus(envelope, 'sfx', position);
    oscillator.start(now);
    oscillator.stop(now + 0.9);
  }

  stopRadio(position) {
    this.radioActive = false;
    if (this.radioTimer !== null) {
      window.clearTimeout(this.radioTimer);
      this.timers.delete(this.radioTimer);
      this.radioTimer = null;
    }
    if (position) this.playNoise(0.25, 0.045, { filter: 'lowpass', frequency: 520, position, busName: 'sfx' });
  }

  setWaterDepth(depth) {
    if (!this.underwaterFilter || Math.abs(depth - this.waterDepth) < 0.035) return;
    this.waterDepth = depth;
    const submerged = Math.min(1, Math.max(0, depth / 1.25));
    const frequency = 18000 - submerged * 16600;
    this.underwaterFilter.frequency.setTargetAtTime(frequency, this.context.currentTime, 0.18);
  }

  restoreRain(full = false) {
    if (!this.context || !this.rainFilter) return;
    const now = this.context.currentTime;
    this.rainFilter.frequency.cancelScheduledValues(now);
    this.rainFilter.frequency.setValueAtTime(250, now);
    this.rainFilter.frequency.exponentialRampToValueAtTime(full ? 1450 : 860, now + 2.4);
  }

  update(delta, danger, camera) {
    this.updateListener(camera);
    if (!this.ambientStarted) return;
    if (danger > 0.12) {
      this.breathTimer -= delta;
      if (this.breathTimer <= 0) {
        this.playBreath();
        this.breathTimer = Math.max(0.75, 3.2 - danger * 2.2);
      }
    }
    if (danger > 0.36) {
      this.heartbeatTimer -= delta;
      if (this.heartbeatTimer <= 0) {
        this.playHeartbeat();
        this.heartbeatTimer = Math.max(0.42, 1.3 - danger * 0.72);
      }
    } else {
      this.heartbeatTimer = Math.max(this.heartbeatTimer, 0.35);
    }
  }

  setVolume(volume) {
    this.volume = volume / 100;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(this.volume, this.context.currentTime, 0.08);
    }
  }

  setBusVolume(busName, volume) {
    const bus = this.buses[busName];
    if (!bus || !this.context) throw new Error(`Bus de audio desconocido: ${busName}`);
    bus.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.context.currentTime, 0.08);
  }

  dispose() {
    this.ambientStarted = false;
    this.radioActive = false;
    if (this.ambientTimer !== null) window.clearTimeout(this.ambientTimer);
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers.clear();
    for (const oscillator of this.oscillators) oscillator.stop();
    this.oscillators.length = 0;
    if (this.rainSource) this.rainSource.stop();
    if (this.context) this.context.close();
  }
}
