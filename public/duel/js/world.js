// PLACEHOLDER map (to be replaced by the real western street). buildWorld(scene, game) returns:
//   colliders: [{min,max,tag,noBlock?,noRay?}]   see physics.js. tag is one of: ground, wood, hay, stone, metal, bound
//   spawns:    [{pos:Vector3,yaw}, {pos,yaw}]     index = player.side
//   bounds:    {minX,maxX,minZ,maxZ}
//   nav:       {points:[{pos:Vector3,kind,side,face?}], links:[[i,j],...]}   waypoints for the bot
//   update(dt, time)                              ambient animation (dust)
// The map must be identical under a 180-degree turn about the Y axis (x -> -x, z -> -z).
import * as THREE from 'three';

export function buildWorld(scene, game) {
  const colliders = [];
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const box = (x0, y0, z0, x1, y1, z1, color, tag, extra) => {
    for (const s of [1, -1]) { // s = -1 is the mirrored copy
      const ax = Math.min(x0 * s, x1 * s), bx = Math.max(x0 * s, x1 * s), az = Math.min(z0 * s, z1 * s), bz = Math.max(z0 * s, z1 * s);
      const m = new THREE.Mesh(new THREE.BoxGeometry(bx - ax, y1 - y0, bz - az), mat(color));
      m.position.set((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
      colliders.push(Object.assign({ min: new THREE.Vector3(ax, y0, az), max: new THREE.Vector3(bx, y1, bz), tag }, extra));
    }
  };
  scene.background = new THREE.Color(0xd9b98a);
  scene.fog = new THREE.Fog(0xd9b98a, 30, 90);
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x8a6a45, 1.1));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2); sun.position.set(18, 30, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 }); scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), mat(0xc79a62)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  colliders.push({ min: new THREE.Vector3(-60, -1, -60), max: new THREE.Vector3(60, 0, 60), tag: 'ground', noBlock: true });

  // house at +z (mirrored to -z): interior x -5..5, z 16..23, front wall at z 16 with a door and two windows
  const W = 0x8a5a3a, T = 0.25, H = 3;
  const front = (x0, x1, y0, y1) => box(x0, y0, 16 - T, x1, y1, 16, W, 'wood');
  front(-5, -3.6, 0, H); front(-2.4, -0.6, 0, H); front(0.6, 2.4, 0, H); front(3.6, 5, 0, H); // posts
  front(-3.6, -2.4, 0, 1); front(-3.6, -2.4, 2.1, H); front(2.4, 3.6, 0, 1); front(2.4, 3.6, 2.1, H); // window sills and lintels
  front(-0.6, 0.6, 2.2, H); // above the door
  box(-5 - T, 0, 16 - T, -5, H, 23, W, 'wood'); box(5, 0, 16 - T, 5 + T, H, 23, W, 'wood'); box(-5 - T, 0, 23, 5 + T, H, 23 + T, W, 'wood');
  box(-5.5, H, 15.2, 5.5, H + 0.2, 23.6, 0x5e3b25, 'wood');
  // hay bales
  box(-1.2, 0, -0.6, 1.2, 1.1, 0.6, 0xd8b24a, 'hay'); box(3, 0, 4, 4.6, 1.1, 5.2, 0xd8b24a, 'hay'); box(-6, 0, 7, -4.6, 1.1, 8.4, 0xd8b24a, 'hay');
  // map boundary (invisible, blocks players only)
  const bounds = { minX: -11, maxX: 11, minZ: -25, maxZ: 25 };
  box(-13, 0, -27, -11, 6, 27, 0, 'bound', { noRay: true }); box(-13, 0, 25, 13, 6, 27, 0, 'bound', { noRay: true });
  for (const m of scene.children) if (m.isMesh && m.material.color.getHex() === 0) m.visible = false;

  const spawns = [{ pos: new THREE.Vector3(0, 0, 20), yaw: 0 }, { pos: new THREE.Vector3(0, 0, -20), yaw: Math.PI }];
  const nav = { points: [], links: [] };
  return { colliders, spawns, bounds, nav, update() {} };
}
