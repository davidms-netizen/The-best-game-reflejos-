import * as THREE from 'three';

export class FlashlightSystem {
  constructor({ camera, rig, spotlight, beam, battery, input }) {
    this.camera = camera;
    this.rig = rig;
    this.spotlight = spotlight;
    this.beam = beam;
    this.battery = battery;
    this.input = input;
    this.viewQuaternion = new THREE.Quaternion();
    this.inverseViewQuaternion = new THREE.Quaternion();
    this.lagQuaternion = camera.quaternion.clone();
    this.elapsed = 0;
  }

  update(delta) {
    this.elapsed += delta;
    this.camera.getWorldQuaternion(this.viewQuaternion);
    this.lagQuaternion.slerp(this.viewQuaternion, 1 - Math.exp(-7 * delta));
    this.inverseViewQuaternion.copy(this.viewQuaternion).invert();
    this.rig.quaternion.copy(this.inverseViewQuaternion).multiply(this.lagQuaternion);

    const lowBattery = this.battery.charge < 20;
    const flicker = lowBattery && Math.sin(this.elapsed * 31) > 0.77
      ? 0.16
      : lowBattery && Math.sin(this.elapsed * 13) > 0.93 ? 0.46 : 1;
    const powered = this.input.flashlightOn && this.battery.charge > 0;
    const focused = powered && this.input.focused;
    this.spotlight.visible = powered;
    this.spotlight.angle = focused ? Math.PI / 15 : Math.PI / 7;
    this.spotlight.intensity = (focused ? 105 : 54) * flicker;
    this.beam.visible = powered;
    this.beam.material.uniforms.uOpacity.value = (focused ? 0.105 : 0.052) * flicker;
    this.beam.scale.setScalar(focused ? 0.58 : 1);
  }
}
