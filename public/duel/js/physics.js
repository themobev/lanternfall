// Collision primitives shared by movement, camera, bullets and the bot.
// A collider is an axis-aligned box: { min: Vector3, max: Vector3, tag: string, noBlock?: true, noRay?: true }
//   noBlock: rays hit it but players walk over/through it (the ground, low boardwalks)
//   noRay:   players are blocked but rays pass (invisible map boundary)
import * as THREE from 'three';
import { CFG } from './config.js';

const AX = ['x', 'y', 'z'];

// Nearest hit of a ray against the colliders. o, d: Vector3 (d unit length). Returns
// { t, point: Vector3, normal: Vector3, collider } or null. Boxes that contain the origin are ignored.
export function raycast(colliders, o, d, maxDist = 1e9) {
  let best = maxDist, hit = null, hitAxis = 0, hitSign = 0;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.noRay) continue;
    let t0 = 0, t1 = best, axis = -1, sign = 0, miss = false;
    for (let a = 0; a < 3; a++) {
      const k = AX[a], ok = o[k], dk = d[k];
      if (Math.abs(dk) < 1e-9) { if (ok < c.min[k] || ok > c.max[k]) { miss = true; break; } continue; }
      const inv = 1 / dk;
      let ta = (c.min[k] - ok) * inv, tb = (c.max[k] - ok) * inv, s = -1;
      if (ta > tb) { const q = ta; ta = tb; tb = q; s = 1; }
      if (ta > t0) { t0 = ta; axis = a; sign = s; }
      if (tb < t1) t1 = tb;
      if (t0 > t1) { miss = true; break; }
    }
    if (miss || axis < 0) continue;
    best = t0; hit = c; hitAxis = axis; hitSign = sign;
  }
  if (!hit) return null;
  const normal = new THREE.Vector3(); normal[AX[hitAxis]] = hitSign;
  return { t: best, point: new THREE.Vector3().copy(d).multiplyScalar(best).add(o), normal, collider: hit };
}

// Push an upright cylinder (feet at pos) out of every blocking box. Mutates pos (x and z only).
export function resolveCylinder(colliders, pos, radius = CFG.PLAYER_RADIUS, height = CFG.PLAYER_HEIGHT) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.noBlock || c.max.y <= pos.y + 0.05 || c.min.y >= pos.y + height) continue;
      const cx = Math.max(c.min.x, Math.min(pos.x, c.max.x)), cz = Math.max(c.min.z, Math.min(pos.z, c.max.z));
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      if (d2 > 1e-10) { const dist = Math.sqrt(d2), push = radius - dist; pos.x += dx / dist * push; pos.z += dz / dist * push; }
      else { // centre is inside the box: leave by the nearest face
        const l = pos.x - c.min.x, r = c.max.x - pos.x, n = pos.z - c.min.z, f = c.max.z - pos.z, m = Math.min(l, r, n, f);
        if (m === l) pos.x = c.min.x - radius; else if (m === r) pos.x = c.max.x + radius; else if (m === n) pos.z = c.min.z - radius; else pos.z = c.max.z + radius;
      }
      moved = true;
    }
    if (!moved) break;
  }
  return pos;
}

// Distance along a ray (o, unit d, up to maxDist) at which it enters a player's hit cylinder, or null.
export function rayHitsPlayer(o, d, maxDist, p, radius = CFG.HIT_RADIUS, height = CFG.PLAYER_HEIGHT) {
  const ox = o.x - p.pos.x, oz = o.z - p.pos.z, y0 = p.pos.y, y1 = p.pos.y + height;
  const a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - radius * radius;
  let t = null;
  if (a > 1e-12) {
    const disc = b * b - a * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc), tIn = Math.max(0, (-b - s) / a), tOut = (-b + s) / a;
      if (tOut >= 0 && tIn <= maxDist) {
        const y = o.y + d.y * tIn;
        if (y >= y0 && y <= y1) t = tIn;
        else if (Math.abs(d.y) > 1e-9) { // came in through the top or bottom cap
          const tc = ((y > y1 ? y1 : y0) - o.y) / d.y;
          if (tc >= tIn && tc <= tOut && tc <= maxDist) t = tc;
        }
      }
    }
  } else if (c <= 0 && Math.abs(d.y) > 1e-9) {
    const tc = ((d.y < 0 ? y1 : y0) - o.y) / d.y;
    if (tc >= 0 && tc <= maxDist) t = tc;
  }
  return t;
}
