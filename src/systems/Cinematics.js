import * as THREE from 'three';

export class Cinematics {
  constructor(camera, eventBus, bars) {
    this.camera = camera;
    this.eventBus = eventBus;
    this.bars = bars;
    this.active = false;
    this.elapsed = 0;
    this.duration = 0;
    this.target = null;
    this.startPosition = new THREE.Vector3();
    this.endPosition = new THREE.Vector3();
    this.startQuaternion = new THREE.Quaternion();
    this.targetQuaternion = new THREE.Quaternion();
    this.restoreCamera = true;
    this.lookMatrix = new THREE.Matrix4();
    this.lookPoint = new THREE.Vector3();
  }

  play({ target, duration = 4, endPosition = null, restoreCamera = true }) {
    if (this.active) return false;
    this.target = target;
    this.duration = duration;
    this.elapsed = 0;
    this.startPosition.copy(this.camera.position);
    this.endPosition.copy(endPosition ?? this.camera.position.clone().add(new THREE.Vector3(0, 0.06, 0.12)));
    this.restoreCamera = restoreCamera;
    this.startQuaternion.copy(this.camera.quaternion);
    this.active = true;
    this.bars.classList.add('cinematica-activa');
    this.eventBus.emit('cinematica:inicio');
    return true;
  }

  update(delta) {
    if (!this.active) return;
    this.elapsed += delta;
    const progress = Math.min(1, this.elapsed / this.duration);
    const eased = progress * progress * (3 - 2 * progress);
    this.camera.position.lerpVectors(this.startPosition, this.endPosition, eased);
    this.lookPoint.copy(typeof this.target === 'function' ? this.target() : this.target);
    this.lookMatrix.lookAt(this.camera.position, this.lookPoint, this.camera.up);
    this.targetQuaternion.setFromRotationMatrix(this.lookMatrix);
    this.camera.quaternion.copy(this.startQuaternion).slerp(this.targetQuaternion, eased);
    if (progress === 1) this.finish();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    if (this.restoreCamera) {
      this.camera.position.copy(this.startPosition);
      this.camera.quaternion.copy(this.startQuaternion);
    } else {
      this.camera.position.copy(this.endPosition);
      this.camera.quaternion.copy(this.targetQuaternion);
    }
    this.bars.classList.remove('cinematica-activa');
    this.eventBus.emit('cinematica:fin');
  }

  cancel() {
    this.finish();
  }
}
