import * as THREE from 'three';

export class CollisionSystem {
  constructor(colliders, radius = 0.32, height = 1.72) {
    this.colliders = colliders;
    this.radius = radius;
    this.height = height;
    this.closest = new THREE.Vector3();
  }

  moveCapsule(position, movement, crouched, target = new THREE.Vector3()) {
    const next = target.copy(position);
    const height = crouched ? 1.12 : this.height;
    next.x += movement.x;
    this.resolveAxis(next, 'x', height);
    next.z += movement.z;
    this.resolveAxis(next, 'z', height);
    return next;
  }

  resolveAxis(position, axis, capsuleHeight) {
    for (const collider of this.colliders) {
      if (position.y >= collider.max.y || position.y + capsuleHeight <= collider.min.y) continue;

      this.closest.set(
        THREE.MathUtils.clamp(position.x, collider.min.x, collider.max.x),
        0,
        THREE.MathUtils.clamp(position.z, collider.min.z, collider.max.z),
      );
      let dx = position.x - this.closest.x;
      let dz = position.z - this.closest.z;
      const distanceSquared = dx * dx + dz * dz;
      if (distanceSquared >= this.radius * this.radius) continue;

      if (distanceSquared > 1e-8) {
        const push = (this.radius - Math.sqrt(distanceSquared)) / Math.sqrt(distanceSquared);
        position.x += dx * push;
        position.z += dz * push;
      } else if (axis === 'x') {
        position.x = position.x < (collider.min.x + collider.max.x) / 2
          ? collider.min.x - this.radius
          : collider.max.x + this.radius;
      } else {
        position.z = position.z < (collider.min.z + collider.max.z) / 2
          ? collider.min.z - this.radius
          : collider.max.z + this.radius;
      }
    }
  }
}
