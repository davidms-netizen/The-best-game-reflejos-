import * as THREE from 'three';

export class NeighborNPC {
  constructor(scene, eventBus, startPosition, endPosition) {
    this.scene = scene;
    this.eventBus = eventBus;
    this.group = new THREE.Group();
    this.startPosition = startPosition.clone();
    this.endPosition = endPosition.clone();
    this.elapsed = 0;
    this.duration = 2.8;
    this.state = 'oculto';
    this.gait = 0;
    this.group.visible = false;

    const coat = new THREE.MeshStandardMaterial({ color: '#67504b', roughness: 0.92 });
    const trousers = new THREE.MeshStandardMaterial({ color: '#252a2a', roughness: 0.95 });
    const skin = new THREE.MeshStandardMaterial({ color: '#8a6558', roughness: 0.9 });
    this.torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.86, 7), coat);
    this.torso.position.y = 1.12;
    this.torso.castShadow = true;
    this.group.add(this.torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), skin);
    head.position.y = 1.78;
    head.castShadow = true;
    this.group.add(head);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.68), coat);
    hood.position.set(0, 1.81, -0.035);
    this.group.add(hood);

    this.limbs = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.14, 0.7, 0);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.62, 6), trousers);
      legMesh.position.y = -0.28;
      leg.add(legMesh);
      this.group.add(leg);
      this.limbs.push(leg);

      const arm = new THREE.Group();
      arm.position.set(side * 0.3, 1.44, 0);
      const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.62, 6), coat);
      armMesh.position.y = -0.27;
      arm.add(armMesh);
      this.group.add(arm);
      this.limbs.push(arm);
    }
    this.group.position.copy(startPosition);
    scene.add(this.group);
  }

  activate() {
    if (this.state !== 'oculto') return;
    this.state = 'corriendo';
    this.elapsed = 0;
    this.group.visible = true;
    this.eventBus.emit('vecino:llegada-inicio');
  }

  update(delta) {
    if (this.state !== 'corriendo') return;
    this.elapsed += delta;
    const progress = Math.min(1, this.elapsed / this.duration);
    const eased = progress * progress * (3 - 2 * progress);
    this.group.position.lerpVectors(this.startPosition, this.endPosition, eased);
    this.group.rotation.y = Math.PI;
    this.gait += delta * 12;
    this.limbs[0].rotation.x = Math.sin(this.gait) * 0.72;
    this.limbs[1].rotation.x = -Math.sin(this.gait) * 0.72;
    this.limbs[2].rotation.x = -Math.sin(this.gait) * 0.64;
    this.limbs[3].rotation.x = Math.sin(this.gait) * 0.64;
    this.torso.rotation.z = Math.sin(this.gait * 0.5) * 0.04;
    if (progress === 1) {
      this.state = 'llegó';
      this.eventBus.emit('vecino:llegó', this.group.position.clone());
    }
  }

  getLookPoint() {
    return this.group.position.clone().add(new THREE.Vector3(0, 1.55, 0));
  }

  reset() {
    this.state = 'oculto';
    this.elapsed = 0;
    this.group.position.copy(this.startPosition);
    this.group.visible = false;
    this.limbs.forEach((limb) => limb.rotation.set(0, 0, 0));
  }
}
