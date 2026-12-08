export class Input {
  constructor({ camera, settings, eventBus, joystick, joystickPoint, lookZone, sprintButton, crouchButton, flashlightButton, focusButton, interactButton, journalButton }) {
    this.camera = camera;
    this.settings = settings;
    this.eventBus = eventBus;
    this.keys = new Set();
    this.active = false;
    this.joystick = { x: 0, y: 0 };
    this.pointerLocked = false;
    this.dragging = false;
    this.sprinting = false;
    this.crouched = false;
    this.cinematicLocked = false;
    this.flashlightOn = true;
    this.focused = false;
    this.pitch = 0;
    this.lookTouch = null;
    this.joystickPointer = null;
    this.joystickElement = joystick;
    this.joystickPoint = joystickPoint;
    this.lookZone = lookZone;
    this.sprintButton = sprintButton;
    this.crouchButton = crouchButton;
    this.flashlightButton = flashlightButton;
    this.focusButton = focusButton;
    this.interactButton = interactButton;
    this.journalButton = journalButton;
    this.bindEvents();
    this.eventBus.on('estado:cambio', ({ currentState }) => {
      this.active = currentState === 'JUGANDO';
      if (!this.active) {
        this.keys.clear();
        this.setFocused(false);
      }
    });
  }

  bindEvents() {
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape') {
        if (this.active) event.preventDefault();
        this.eventBus.emit('entrada:pausa');
        return;
      }
      if (event.code === 'Tab') {
        event.preventDefault();
        if (this.active) this.eventBus.emit('entrada:diario');
        return;
      }
      if (event.code === 'F5' && this.active) {
        event.preventDefault();
        this.eventBus.emit('entrada:guardar');
        return;
      }
      if (!this.active || this.cinematicLocked) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      if (!this.keys.has(event.code) && event.code === 'KeyC') this.crouched = !this.crouched;
      if (!this.keys.has(event.code) && event.code === 'KeyF') this.toggleFlashlight();
      if (!this.keys.has(event.code) && event.code === 'KeyE') this.eventBus.emit('entrada:interactuar');
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.sprinting = false;
      this.dragging = false;
      this.setFocused(false);
    });
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement !== null;
      this.eventBus.emit('entrada:bloqueo-raton', this.pointerLocked);
    });
    document.addEventListener('pointerlockerror', () => {
      this.setFocused(false);
      this.eventBus.emit('entrada:error-raton', 'El navegador no permitió capturar el ratón. Puedes mirar arrastrando sobre la escena.');
    });
    window.addEventListener('mousemove', (event) => {
      if (this.active && !this.cinematicLocked && (this.pointerLocked || this.dragging)) this.look(event.movementX, event.movementY);
    });
    window.addEventListener('pointerup', (event) => {
      if (event.pointerType === 'mouse') this.dragging = false;
      if (event.pointerType === 'mouse' && event.button === 0) this.setFocused(false);
    });
    window.addEventListener('pointerdown', (event) => {
      if (this.active && !this.cinematicLocked && event.pointerType === 'mouse' && !this.pointerLocked) this.dragging = true;
      if (!this.active || this.cinematicLocked || event.pointerType !== 'mouse') return;
      if (event.button === 0) this.setFocused(true);
      if (event.button === 2) {
        event.preventDefault();
        this.toggleFlashlight();
      }
    });
    document.addEventListener('contextmenu', (event) => {
      if (this.active) event.preventDefault();
    });

    this.joystickElement.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.joystickPointer = event.pointerId;
      this.joystickElement.setPointerCapture(event.pointerId);
      this.updateJoystick(event);
    });
    this.joystickElement.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.joystickPointer) this.updateJoystick(event);
    });
    const releaseJoystick = (event) => {
      if (event.pointerId !== this.joystickPointer) return;
      this.joystickPointer = null;
      this.joystick.x = 0;
      this.joystick.y = 0;
      this.joystickPoint.style.transform = 'translate(0, 0)';
    };
    this.joystickElement.addEventListener('pointerup', releaseJoystick);
    this.joystickElement.addEventListener('pointercancel', releaseJoystick);

    this.lookZone.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      this.lookTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.lookZone.setPointerCapture(event.pointerId);
    });
    this.lookZone.addEventListener('pointermove', (event) => {
      if (this.lookTouch?.id !== event.pointerId) return;
      this.look(event.clientX - this.lookTouch.x, event.clientY - this.lookTouch.y);
      this.lookTouch.x = event.clientX;
      this.lookTouch.y = event.clientY;
    });
    const releaseLook = (event) => {
      if (this.lookTouch?.id === event.pointerId) this.lookTouch = null;
    };
    this.lookZone.addEventListener('pointerup', releaseLook);
    this.lookZone.addEventListener('pointercancel', releaseLook);

    this.sprintButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.sprinting = true;
      this.sprintButton.setPointerCapture(event.pointerId);
    });
    const releaseSprint = () => { this.sprinting = false; };
    this.sprintButton.addEventListener('pointerup', releaseSprint);
    this.sprintButton.addEventListener('pointercancel', releaseSprint);
    this.sprintButton.addEventListener('lostpointercapture', releaseSprint);
    this.crouchButton.addEventListener('click', () => { this.crouched = !this.crouched; });
    this.flashlightButton.addEventListener('click', () => this.toggleFlashlight());
    this.focusButton.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.setFocused(true);
      this.focusButton.setPointerCapture(event.pointerId);
    });
    const releaseFocus = () => this.setFocused(false);
    this.focusButton.addEventListener('pointerup', releaseFocus);
    this.focusButton.addEventListener('pointercancel', releaseFocus);
    this.focusButton.addEventListener('lostpointercapture', releaseFocus);
    this.interactButton?.addEventListener('click', () => this.eventBus.emit('entrada:interactuar'));
    this.journalButton?.addEventListener('click', () => this.eventBus.emit('entrada:diario'));
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.eventBus.emit('entrada:linterna', this.flashlightOn);
  }

  setFocused(focused) {
    if (this.focused === focused) return;
    this.focused = focused;
    this.eventBus.emit('entrada:haz-concentrado', focused);
  }

  reset() {
    this.keys.clear();
    this.joystick.x = 0;
    this.joystick.y = 0;
    this.sprinting = false;
    this.crouched = false;
    this.cinematicLocked = false;
    this.flashlightOn = true;
    this.setFocused(false);
  }

  setCinematicLocked(locked) {
    this.cinematicLocked = locked;
    if (locked) {
      this.keys.clear();
      this.sprinting = false;
      this.setFocused(false);
    }
  }

  look(movementX, movementY) {
    const sensitivity = this.settings.value.sensibilidad / 50;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y -= movementX * 0.002 * sensitivity;
    this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - movementY * 0.002 * sensitivity));
    this.camera.rotation.x = this.pitch;
  }

  updateJoystick(event) {
    const bounds = this.joystickElement.getBoundingClientRect();
    const maxDistance = bounds.width * 0.34;
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const distance = Math.hypot(dx, dy);
    const scale = distance > maxDistance ? maxDistance / distance : 1;
    this.joystick.x = (dx * scale) / maxDistance;
    this.joystick.y = (dy * scale) / maxDistance;
    this.joystickPoint.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  }

  getMovement(delta) {
    if (this.cinematicLocked) {
      return { x: 0, z: 0, sprinting: false, crouched: this.crouched, moving: false };
    }
    const gamepad = navigator.getGamepads?.().find((pad) => pad?.connected);
    const gamepadX = gamepad?.axes[0] ?? 0;
    const gamepadY = gamepad?.axes[1] ?? 0;
    const lookX = gamepad?.axes[2] ?? 0;
    const lookY = gamepad?.axes[3] ?? 0;
    if (Math.abs(lookX) > 0.18 || Math.abs(lookY) > 0.18) {
      this.look(lookX * delta * 900, lookY * delta * 900);
    }
    const x = Number(this.keys.has('KeyD') || this.keys.has('ArrowRight'))
      - Number(this.keys.has('KeyA') || this.keys.has('ArrowLeft'))
      + this.joystick.x
      + (Math.abs(gamepadX) > 0.18 ? gamepadX : 0);
    const z = Number(this.keys.has('KeyS') || this.keys.has('ArrowDown'))
      - Number(this.keys.has('KeyW') || this.keys.has('ArrowUp'))
      + this.joystick.y
      + (Math.abs(gamepadY) > 0.18 ? gamepadY : 0);
    const length = Math.hypot(x, z);
    const magnitude = Math.min(1, length);
    return {
      x: length > 0 ? (x / length) * magnitude : 0,
      z: length > 0 ? (z / length) * magnitude : 0,
      sprinting: this.sprinting || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || Boolean(gamepad?.buttons[0]?.pressed),
      crouched: this.crouched,
      moving: length > 0.08,
    };
  }
}
