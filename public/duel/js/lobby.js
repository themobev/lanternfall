// PLACEHOLDER lobby (to be replaced by name box, matchmaking, invites, chat, who's online, wins board).
// Contract: createLobby(game) -> { show(), hide() }. It starts matches through game.match.start(...).
export function createLobby(game) {
  const el = document.getElementById('lobby');
  const b = document.createElement('button'); b.textContent = 'Sandbox'; b.id = 'sandbox'; b.style.cssText = 'font-size:22px;padding:12px 28px'; el.append(b);
  const api = { show() { el.classList.remove('hidden'); }, hide() { el.classList.add('hidden'); } };
  b.addEventListener('click', () => { game.audio.unlock(); api.hide(); game.match.start({ mode: 'sandbox' }); game.renderer.domElement.requestPointerLock(); });
  return api;
}
