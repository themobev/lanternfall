// PLACEHOLDER heads-up display (to be replaced: score, health pips, dash/reload indicator, banners, hit marker).
// Contract: createHud(game) -> { update(dt) }. Listens to game events for anything momentary.
export function createHud(game) {
  const el = document.getElementById('hud'), d = document.createElement('div'); d.style.cssText = 'position:absolute;top:10px;left:0;right:0;text-align:center;font-size:20px;text-shadow:0 1px 2px #000'; el.append(d);
  let last = '';
  return { update() { const m = game.match, s = game.inMatch ? `${m.score.me} : ${m.score.foe}   hp ${game.me.hp}   foe ${game.foe.hp}   ${m.phase}` : ''; if (s !== last) d.textContent = last = s; } };
}
