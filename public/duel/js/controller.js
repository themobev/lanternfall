// PLACEHOLDER input, movement and over-the-shoulder camera (to be replaced by the real one).
// Contract: createController(game) -> {
//   input: { fire:boolean (trigger held), locked:boolean, keys:{} , look(dx,dy) }   // tests may write to these
//   update(dt, me, canAct)             // applies look always; walking and dash only when canAct
//   updateCamera(dt, target, spectate) // places game.camera behind target's shoulder, never inside geometry
//   aimRay() -> { origin:Vector3, dir:Vector3 }   // through the centre dot
//   addRecoil(pitch, yaw), shake(amount)
// }
import * as THREE from 'three';
import { CFG } from './config.js';
import { raycast, resolveCylinder } from './physics.js';
import { lookDir } from './state.js';

export function createController(game) {
  const canvas = game.renderer.domElement, cam = game.camera;
  const input = { fire: false, locked: false, keys: {}, dx: 0, dy: 0, dash: false, look(dx, dy) { this.dx += dx; this.dy += dy; } };
  canvas.addEventListener('click', () => { if (game.inMatch && !input.locked) canvas.requestPointerLock(); });
  document.addEventListener('pointerlockchange', () => { input.locked = document.pointerLockElement === canvas; if (!input.locked) input.fire = false; });
  document.addEventListener('mousemove', (e) => { if (input.locked) input.look(e.movementX, e.movementY); });
  canvas.addEventListener('mousedown', (e) => { if (input.locked && e.button === 0) input.fire = true; });
  document.addEventListener('mouseup', (e) => { if (e.button === 0) input.fire = false; });
  document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; input.keys[e.code] = true; if (e.code === 'Space') { input.dash = true; e.preventDefault(); } });
  document.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
  const fwd = new THREE.Vector3(), pivot = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3();
  let dashX = 0, dashZ = 0;
  return {
    input,
    update(dt, me, canAct) {
      me.yaw -= input.dx * 0.0022; me.pitch = Math.max(-1.2, Math.min(1.2, me.pitch - input.dy * 0.0022)); input.dx = input.dy = 0;
      me.dashCd = Math.max(0, me.dashCd - dt);
      let vx = 0, vz = 0;
      if (canAct) {
        const k = input.keys, f = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), r = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), l = Math.hypot(f, r) || 1;
        const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
        vx = (-s * f + c * r) / l; vz = (-c * f - s * r) / l;
        if (input.dash && me.dashCd <= 0) { me.dashT = CFG.DASH_TIME; me.dashCd = CFG.DASH_COOLDOWN; if (f || r) { dashX = vx; dashZ = vz; } else { dashX = -s; dashZ = -c; } game.emit('dash', { who: me }); }
        if (me.dashT > 0) { me.dashT -= dt; vx = dashX * CFG.DASH_SPEED; vz = dashZ * CFG.DASH_SPEED; } else { vx *= CFG.WALK_SPEED; vz *= CFG.WALK_SPEED; }
      }
      input.dash = false;
      me.pos.x += vx * dt; me.pos.z += vz * dt; resolveCylinder(game.world.colliders, me.pos);
      me.moveX = vx; me.moveZ = vz; me.speed = Math.hypot(vx, vz);
    },
    updateCamera(dt, t) {
      lookDir(t.yaw, t.pitch, fwd);
      pivot.set(t.pos.x + Math.cos(t.yaw) * 0.55, t.pos.y + CFG.EYE_HEIGHT + 0.15, t.pos.z - Math.sin(t.yaw) * 0.55);
      dir.copy(fwd).negate(); const h = raycast(game.world.colliders, pivot, dir, 2.6);
      want.copy(pivot).addScaledVector(dir, Math.max(0.2, (h ? h.t : 2.6) - 0.2));
      cam.position.copy(want); cam.rotation.set(t.pitch, t.yaw, 0, 'YXZ');
    },
    aimRay() { return { origin: cam.position.clone(), dir: cam.getWorldDirection(new THREE.Vector3()) }; },
    addRecoil(pitch, yaw) { game.me.pitch += pitch; game.me.yaw += yaw; },
    shake() {},
  };
}
