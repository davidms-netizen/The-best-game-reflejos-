import * as THREE from 'three';

export class PlayerController {
  constructor(camera, collisionSystem, input, eventBus, ventZones = []) {
    this.camera = camera;
    this.collisionSystem = collisionSystem;
    this.input = input;
    this.eventBus = eventBus;
    this.movement = new THREE.Vector3();
    this.nextPosition = new THREE.Vector3();
    this.position = new THREE.Vector3(0, 0, 0);
    this.walkTime = 0;
    this.stepTimer = 0;
    this.previousCrouch = false;
    this.ventZones = ventZones;
    this.inVent = false;
    this.inAirPocket = false;
    this.waterState = { depth: 0, current: new THREE.Vector3(), zone: 'seca' };
  }

  reset() {
    this.position.set(0, 0, 0);
    this.camera.position.set(0, 1.66, 0);
    this.input.pitch = 0;
    this.camera.rotation.set(0, 0, 0);
    this.walkTime = 0;
    this.stepTimer = 0;
    this.inVent = false;
    this.inAirPocket = false;
    this.waterState = { depth: 0, current: new THREE.Vector3(), zone: 'seca' };
  }

  update(delta) {
    const controls = this.input.getMovement(delta);
    const vent = this.ventZones.find(({ bounds }) => (
      this.position.x >= bounds.minX
      && this.position.x <= bounds.maxX
      && this.position.z >= bounds.minZ
      && this.position.z <= bounds.maxZ
    ));
    const inVent = Boolean(vent);
    if (inVent && !controls.crouched) controls.crouched = true;
    if (inVent !== this.inVent) {
      this.inVent = inVent;
      this.eventBus.emit('jugador:ducto', inVent);
    }
    const waterDrag = this.waterState.depth > 1.2 ? 0.34 : this.waterState.depth > 0.65 ? 0.55 : this.waterState.depth > 0.22 ? 0.78 : 1;
    const speed = (controls.sprinting ? 6.1 : 3.25) * waterDrag * (inVent ? 0.48 : 1);
    const yaw = this.camera.rotation.y;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    this.movement.set(
      (forwardX * -controls.z + rightX * controls.x) * speed * delta,
      0,
      (forwardZ * -controls.z + rightZ * controls.x) * speed * delta,
    );
    if (this.waterState.depth > 0.22) {
      const currentStrength = Math.min(1, (this.waterState.depth - 0.15) * 0.55);
      this.movement.addScaledVector(this.waterState.current, currentStrength * delta);
    }
    const nextPosition = this.collisionSystem.moveCapsule(
      this.position,
      this.movement,
      controls.crouched,
      this.nextPosition,
    );
    this.position.copy(nextPosition);

    if (controls.crouched !== this.previousCrouch) {
      this.eventBus.emit('jugador:agachado', controls.crouched);
      this.previousCrouch = controls.crouched;
    }

    this.walkTime += controls.moving ? delta * (controls.sprinting ? 13 : 8) : 0;
    if (controls.moving) {
      this.stepTimer -= delta;
      if (this.stepTimer <= 0) {
        this.eventBus.emit('jugador:paso', {
          surface: this.getSurface(),
          position: { x: this.position.x, y: 0.1, z: this.position.z },
        });
        this.stepTimer = controls.sprinting ? 0.31 : 0.48;
      }
    } else {
      this.stepTimer = 0;
    }
    const headBob = controls.moving ? Math.sin(this.walkTime) * (controls.sprinting ? 0.045 : 0.025) : 0;
    const swimHeightOffset = this.waterState.depth > 1.2 ? Math.min(0.42, (this.waterState.depth - 1.2) * 0.55) : 0;
    const targetHeight = this.inAirPocket ? 2.55 : controls.crouched ? 1.12 : 1.66 - swimHeightOffset;
    const currentHeight = this.camera.position.y || targetHeight;
    this.camera.position.set(this.position.x, THREE.MathUtils.damp(currentHeight, targetHeight + headBob, 12, delta), this.position.z);
    this.camera.rotation.z = controls.moving ? Math.sin(this.walkTime / 2) * 0.008 : 0;
  }

  getSurface() {
    if (this.inVent) return 'ducto';
    if (this.waterState.depth > 0.65) return 'agua-profunda';
    if (this.waterState.depth > 0.22) return 'charco';
    const puddles = [[-2.2, -5, 1.3], [2.4, -17, 1.8], [-1.4, -31, 1.5], [2.1, -48, 2], [-2.6, -63, 1.6]];
    const inPuddle = puddles.some(([x, z, radius]) => {
      const dx = this.position.x - x;
      const dz = this.position.z - z;
      return dx * dx + dz * dz < radius * radius;
    });
    return inPuddle ? 'charco' : 'seca';
  }

  setWaterState(waterState) {
    this.waterState = waterState;
  }

  setAirPocket(active) {
    this.inAirPocket = active;
  }
}
