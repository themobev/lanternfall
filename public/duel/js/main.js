// Dustdraw: wires the modules together and runs the frame loop. Each module's contract is
// documented at the top of its file; shared player state is in state.js, tunables in config.js.
import * as THREE from 'three';
import { CFG } from './config.js';
import { makePlayer } from './state.js';
import { buildWorld } from './world.js';
import { createCharacter } from './character.js';
import { createController } from './controller.js';
import { createPistol } from './pistol.js';
import { createAudio } from './audio.js';
import { createMatch } from './match.js';
import { createLobby } from './lobby.js';
import { createHud } from './hud.js';
import { createBot } from './bot.js';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.08, 300);

const handlers = {};
const game = {
  THREE, CFG, renderer, scene, camera,
  time: 0,            // seconds of game time; every timestamp in player state uses this clock
  inMatch: false,     // false while the lobby is showing
  me: makePlayer('me'), foe: makePlayer('foe'),
  bot: null,          // set to { update(dt) } while playing the practice bot
  // Events: shot {who, shot} | hit {victim, info} | countdown {round} | roundStart {round} |
  //   roundEnd {winner, loser, draw, round} | matchEnd {won} | dash {who} | chat {who, text}
  on(name, fn) { (handlers[name] || (handlers[name] = [])).push(fn); },
  emit(name, data) { for (const fn of handlers[name] || []) fn(data || {}); },
};
game.world = buildWorld(scene, game);
game.audio = createAudio(game);
game.sfx = (name, opts) => game.audio.play(name, opts);
game.chars = { me: createCharacter(), foe: createCharacter() };
scene.add(game.chars.me.group, game.chars.foe.group);
game.controller = createController(game);
game.pistol = createPistol(game);
game.match = createMatch(game);
game.hud = createHud(game);
game.lobby = createLobby(game);
game.pistol.onHit = (victim, info) => game.match.playerHit(victim, info);
const bot = createBot(game);
game.startBot = () => { bot.start(); game.bot = bot; };   // called by match.js when a practice match begins
game.stopBot = () => { game.bot = null; bot.stop(); };

// Footsteps and dash sounds for both players (the local player's are centred, the opponent's are positioned).
const STEP_EVERY = 2.1; // metres of travel between footfalls
const feet = { me: { d: 0, x: 0, z: 0, dash: 0 }, foe: { d: 0, x: 0, z: 0, dash: 0 } };
function footsteps(p) {
  const f = feet[p.id], moved = Math.hypot(p.pos.x - f.x, p.pos.z - f.z);
  f.x = p.pos.x; f.z = p.pos.z;
  const opts = p === game.me ? undefined : { pos: p.pos };
  if (p.dashT > 0 && f.dash <= 0) game.sfx('dash', opts);
  f.dash = p.dashT;
  if (!p.alive || moved > 3 || p.dashT > 0) { f.d = 0; return; } // dead, teleported or mid-dash
  f.d += moved;
  if (f.d >= STEP_EVERY) { f.d = 0; game.sfx('step', opts); }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

function tryFire() {
  const { me, controller, pistol, match } = game;
  const shot = pistol.fire(me, controller.aimRay());
  if (!shot) return;
  controller.addRecoil(CFG.RECOIL_PITCH, (Math.random() - 0.5) * 2 * CFG.RECOIL_YAW);
  match.localShot(shot);
  game.emit('shot', { who: me, shot });
}

const idle = { pos: new THREE.Vector3(), yaw: 0, pitch: -0.12 };
function step(dt) {
  game.time += dt;
  const { me, foe, match, controller, pistol, chars, world } = game;
  match.update(dt);
  if (game.inMatch) {
    const act = match.canAct();
    controller.update(dt, me, act);
    if (act && controller.input.fire) tryFire();
    if (game.bot) game.bot.update(dt);
    pistol.update(dt);
    footsteps(me); footsteps(foe);
  }
  chars.me.group.visible = chars.foe.group.visible = game.inMatch;
  chars.me.update(dt, game.time, me); chars.foe.update(dt, game.time, foe);
  chars.me.group.updateMatrixWorld(true); chars.foe.group.updateMatrixWorld(true);
  chars.me.getMuzzle(me.muzzle); chars.foe.getMuzzle(foe.muzzle);
  if (game.inMatch) controller.updateCamera(dt, match.spectating() ? foe : me, match.spectating());
  else { // lobby backdrop: slow drift over the street
    idle.yaw = game.time * 0.05; idle.pos.set(Math.sin(idle.yaw) * 6, 2.2, Math.cos(idle.yaw) * 6);
    camera.position.set(idle.pos.x, 4.5, idle.pos.z); camera.lookAt(0, 1.2, 0);
  }
  world.update(dt, game.time);
  game.audio.update(dt);
  game.hud.update(dt);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  step(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For scripted tests and debugging in the console.
window.__duel = { game, step, CFG };
