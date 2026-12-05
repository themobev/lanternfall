// PLACEHOLDER cowboy (to be replaced by the real low-poly model with procedural animation).
// Contract: createCharacter() -> { group, update(dt, time, p), getMuzzle(out), setTint(hex) }
//   group is placed at p.pos, turned to p.yaw; the model must stand with its feet at the group's origin.
import * as THREE from 'three';

export function createCharacter() {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x6b4a2f }), tintMat = new THREE.MeshLambertMaterial({ color: 0xb5412f });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.35), mat); body.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), tintMat); head.position.y = 1.6;
  const arm = new THREE.Group(); arm.position.set(-0.36, 1.2, 0); // right hand side when facing -Z is +x... the model faces -Z, right = +x
  arm.position.x = 0.36;
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.5), new THREE.MeshLambertMaterial({ color: 0x222222 })); gun.position.z = -0.4; arm.add(gun);
  const tip = new THREE.Object3D(); tip.position.z = -0.68; arm.add(tip);
  group.add(body, head, arm);
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return {
    group,
    update(dt, time, p) {
      group.position.copy(p.pos); group.rotation.y = p.yaw;
      arm.rotation.x = p.pitch + Math.max(0, 0.6 - (time - p.shotAt) * 3);
      group.rotation.x = p.alive ? 0 : -Math.min(1.5, (time - p.diedAt) * 5);
      head.position.y = 1.6 + (p.emote ? Math.abs(Math.sin(time * 9)) * 0.25 : 0);
    },
    getMuzzle(out) { return tip.getWorldPosition(out); },
    setTint(hex) { tintMat.color.setHex(hex); },
  };
}
