// PLACEHOLDER pistol (to be replaced by the real one with tracers, impacts, muzzle flash and sound).
// Contract: createPistol(game) -> {
//   fire(shooter, aim) -> shot | null   // aim = controller.aimRay(); null while cooling down. shot = { o:[x,y,z], d:[x,y,z] }
//   spawnRemote(shot, shooter)          // the opponent's (or bot's) shot arriving
//   update(dt)                          // flies bullets; calls onHit when one reaches a player who is `authoritative`
//   onHit: (victim, info) => void       // set by main.js. info = { point:Vector3, dir:Vector3 }
//   clear()                             // remove all bullets (round end)
// }
import * as THREE from 'three';
import { CFG } from './config.js';
import { raycast, rayHitsPlayer } from './physics.js';

export function createPistol(game) {
  const bullets = [], geo = new THREE.SphereGeometry(0.06, 6, 4), mat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
  const spawn = (o, d, owner) => { const m = new THREE.Mesh(geo, mat); m.position.copy(o); game.scene.add(m); bullets.push({ pos: o.clone(), dir: d.clone(), owner, left: CFG.BULLET_RANGE, mesh: m }); };
  const api = {
    onHit: null,
    fire(shooter, aim) {
      if (game.time < shooter.nextFireAt) return null;
      shooter.nextFireAt = game.time + CFG.FIRE_COOLDOWN; shooter.shotAt = game.time;
      const h = raycast(game.world.colliders, aim.origin, aim.dir, 200);
      const target = h ? h.point : aim.origin.clone().addScaledVector(aim.dir, 200);
      const o = shooter.muzzle.clone(), d = target.sub(o).normalize();
      spawn(o, d, shooter); game.sfx('shot', { pos: o });
      return { o: o.toArray(), d: d.toArray() };
    },
    spawnRemote(shot, shooter) { shooter.shotAt = game.time; const o = new THREE.Vector3().fromArray(shot.o); spawn(o, new THREE.Vector3().fromArray(shot.d).normalize(), shooter); game.sfx('shot', { pos: o }); },
    update(dt) {
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i], step = Math.min(b.left, CFG.BULLET_SPEED * dt);
        const w = raycast(game.world.colliders, b.pos, b.dir, step); let t = w ? w.t : step, victim = null;
        for (const p of [game.me, game.foe]) { if (p === b.owner || !p.alive) continue; const tp = rayHitsPlayer(b.pos, b.dir, t, p); if (tp !== null) { t = tp; victim = p; } }
        b.pos.addScaledVector(b.dir, t); b.left -= step; b.mesh.position.copy(b.pos);
        if (victim && victim.authoritative && api.onHit) api.onHit(victim, { point: b.pos.clone(), dir: b.dir.clone() });
        if (victim || w || b.left <= 0) { game.scene.remove(b.mesh); bullets.splice(i, 1); }
      }
    },
    clear() { for (const b of bullets) game.scene.remove(b.mesh); bullets.length = 0; },
  };
  return api;
}
