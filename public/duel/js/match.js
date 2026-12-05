// PLACEHOLDER match flow: a sandbox with a motionless opponent (to be replaced by real rounds + networking).
// Contract: createMatch(game) -> {
//   start(opts), stop()
//   update(dt)
//   canAct() -> boolean        // may the local player walk and shoot right now
//   spectating() -> boolean    // should the camera follow the opponent (I lost the round)
//   localShot(shot)            // I fired; tell the opponent
//   playerHit(victim, info)    // a bullet reached `victim` and this browser is the one that decides
//   phase: 'idle'|'countdown'|'play'|'end'|'over', score: {me, foe}
// }
import { CFG } from './config.js';
import { placeAtSpawn } from './state.js';

export function createMatch(game) {
  let endAt = 0;
  const round = () => { placeAtSpawn(game.me, game.world.spawns[game.me.side]); placeAtSpawn(game.foe, game.world.spawns[game.foe.side]); game.pistol.clear(); m.phase = 'play'; game.emit('roundStart'); };
  const m = {
    phase: 'idle', score: { me: 0, foe: 0 },
    start() { game.me.side = 0; game.foe.side = 1; game.foe.authoritative = true; game.chars.me.setTint(CFG.TINTS[0]); game.chars.foe.setTint(CFG.TINTS[1]); m.score.me = m.score.foe = 0; game.inMatch = true; round(); },
    stop() { m.phase = 'idle'; game.inMatch = false; },
    update() { if (m.phase === 'end' && game.time >= endAt) round(); },
    canAct() { return m.phase === 'play' && game.me.alive; },
    spectating() { return m.phase === 'end' && !game.me.alive; },
    localShot() {},
    playerHit(victim) {
      if (m.phase !== 'play') return; victim.hp--; victim.hitAt = game.time; game.emit('hit', { victim });
      if (victim.hp > 0) return;
      victim.alive = false; victim.diedAt = game.time; const winner = victim === game.me ? game.foe : game.me; winner.emote = true;
      m.score[winner.id]++; m.phase = 'end'; endAt = game.time + CFG.END_SECONDS; game.emit('roundEnd', { winner });
    },
  };
  return m;
}
