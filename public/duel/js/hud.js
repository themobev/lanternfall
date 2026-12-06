// Heads-up display: names and round score, health, pistol-ready ring, dash, hit marker, hurt flash,
// round banners, spectating line, in-match chat, the "click to play" / pause menu, the result screen and the
// "shot blocked" cross on the dot (pistol.blocked()).
// Contract: createHud(game) -> { update(dt) }. Listens to game events for anything momentary.
// Optional extras: openChat(), closeChat() (used by tests).
// The markup lives in index.html (#hud); the centre dot (#dot) is never moved, and is hidden only between rounds
// (while the round's winner is being shown) and on the result screen.
import { CFG } from './config.js';
import { settings, saveSettings } from './settings.js';

export const TUNE = {
  GO_WORD: 'Draw!',        // shown when the countdown ends
  GO_MS: 900,              // how long that word stays up
  HITMARK_MS: 170,
  HURT_MS: 140,            // red edge at full strength this long, then it fades (CSS)
  CHAT_LINE_MS: 7000,
  CHAT_LINES: 4,
  UI_MIN: 0.75, UI_MAX: 2, // limits of the on-screen scale (1 = designed size, at 1280 x 720)
  PROTECT_NOTE: 'hits count in a moment',  // shown under the go word while spawn protection lasts ('' for nothing)
  CUE_EVERY: 0.07,         // seconds between "would my shot be blocked" checks
  CUE_ON_SAMPLES: 2,       // checks in a row that must agree before the cue appears ...
  CUE_OFF_SAMPLES: 3,      // ... and before it goes away
};

export function createHud(game) {
  const $ = (id) => document.getElementById(id);
  const { me, foe, match } = game;
  const root = $('hud'), ring = $('ring'), ringFill = $('ring-fill'), hitmark = $('hitmark'), hurt = $('hurt');
  const banner = $('banner'), bMain = $('banner-main'), bSub = $('banner-sub'), watching = $('watching');
  const pause = $('pause'), result = $('result'), talkIn = $('talk-in'), talkLines = $('talk-lines'), blocked = $('blocked');
  const CIRC = 2 * Math.PI * 17;
  ringFill.style.strokeDasharray = CIRC.toFixed(2);

  // Scale of everything on screen (see style.css): 1 at 1280 x 720, following the smaller of width and height.
  const fit = () => { const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720); document.documentElement.style.setProperty('--ui', Math.max(TUNE.UI_MIN, Math.min(TUNE.UI_MAX, s || 1)).toFixed(3)); };
  window.addEventListener('resize', fit); fit();

  // Only touch the page when a value actually changes.
  const seen = {};
  const put = (key, value, apply) => { if (seen[key] !== value) { seen[key] = value; apply(value); } };
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const pips = (el, n) => { el.textContent = ''; for (let i = 0; i < n; i++) el.append(document.createElement('i')); };
  const light = (el, n, fromEnd) => { const c = el.children; for (let i = 0; i < c.length; i++) c[i].classList.toggle('on', fromEnd ? i >= c.length - n : i < n); };

  // ---- momentary things ----
  let goAt = -1e9, hitT = 0, hurtT = 0;
  game.on('roundStart', () => { goAt = performance.now(); });
  game.on('hit', ({ victim }) => {
    if (victim === foe) {
      hitmark.className = 'on' + (foe.hp <= 0 ? ' kill' : ''); clearTimeout(hitT);
      hitT = setTimeout(() => { hitmark.className = 'fade' + (foe.hp <= 0 ? ' kill' : ''); }, TUNE.HITMARK_MS);
    } else if (victim === me) {
      hurt.className = 'on'; clearTimeout(hurtT);
      hurtT = setTimeout(() => { hurt.className = 'fade'; }, TUNE.HURT_MS);
    }
  });
  game.on('chat', ({ who, text }) => {
    const d = document.createElement('div'), b = document.createElement('b');
    b.textContent = (who === me ? 'You' : who.name || 'Opponent') + ': ';
    d.append(b, document.createTextNode(text)); talkLines.append(d);
    while (talkLines.children.length > TUNE.CHAT_LINES) talkLines.firstChild.remove();
    setTimeout(() => d.remove(), TUNE.CHAT_LINE_MS);
  });

  // ---- in-match chat: Enter opens, Enter sends, Esc cancels ----
  const running = () => game.inMatch && (match.phase === 'countdown' || match.phase === 'play' || match.phase === 'end');
  function openChat() { if (!running() || match.typing) return; match.typing = true; talkIn.value = ''; talkIn.classList.remove('hidden'); talkIn.focus(); }
  function closeChat() { if (!match.typing && talkIn.classList.contains('hidden')) return; match.typing = false; talkIn.classList.add('hidden'); talkIn.blur(); }
  document.addEventListener('keydown', (e) => {
    if ((e.code !== 'Enter' && e.code !== 'NumpadEnter') || !running()) return;
    const t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'BUTTON' || t === 'TEXTAREA') return;
    e.preventDefault(); openChat();
  });
  talkIn.addEventListener('keydown', (e) => {
    e.stopPropagation(); // typing must not reach the movement keys
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { match.say(talkIn.value); closeChat(); }
    else if (e.code === 'Escape') closeChat();
  });
  talkIn.addEventListener('blur', closeChat);
  // Esc with the pointer captured releases the pointer without the page seeing the key: treat it as cancel.
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) closeChat(); });

  // ---- menu shown whenever a match is running and the pointer is free ----
  const ctrl = game.controller, audio = game.audio;
  const baseSens = typeof ctrl.sensitivity === 'number' && isFinite(ctrl.sensitivity) ? ctrl.sensitivity : null;
  const hasVol = typeof audio.setVolume === 'function', hasMute = typeof audio.setMuted === 'function';
  const applySens = () => { if (baseSens !== null) ctrl.sensitivity = baseSens * settings.sens; $('sens-val').textContent = settings.sens.toFixed(2) + '×'; };
  const applyVol = () => { if (hasVol) audio.setVolume(settings.vol); if (hasMute) audio.setMuted(settings.muted); $('vol-val').textContent = Math.round(settings.vol * 100) + '%'; };
  $('sens-row').classList.toggle('hidden', baseSens === null);
  $('vol-row').classList.toggle('hidden', !hasVol);
  $('mute-row').classList.toggle('hidden', !hasMute);
  $('sens').value = settings.sens; $('vol').value = settings.vol; $('mute').checked = settings.muted;
  applySens(); applyVol();
  $('sens').addEventListener('input', () => { settings.sens = +$('sens').value || 1; applySens(); saveSettings(); });
  $('vol').addEventListener('input', () => { settings.vol = Math.max(0, Math.min(1, +$('vol').value)); applyVol(); saveSettings(); });
  $('mute').addEventListener('change', () => { settings.muted = $('mute').checked; applyVol(); saveSettings(); });
  const lock = () => { if (ctrl.lock) ctrl.lock(); };
  pause.addEventListener('click', (e) => { if (e.target === pause) { audio.unlock(); lock(); } }); // click outside the card
  $('pause-resume').addEventListener('click', () => { audio.unlock(); game.sfx('click'); lock(); });
  $('pause-leave').addEventListener('click', () => { game.sfx('click'); match.leave(); });
  $('res-again').addEventListener('click', () => { game.sfx('click'); match.askRematch(); });
  $('res-lobby').addEventListener('click', () => { game.sfx('click'); match.leave(); });

  let hadMouse = false;                                   // has the mouse been captured since this match began
  let cueOn = false, cueLast = false, cueRun = 0, cueT = 0;
  function update(dt = 0.016) {
    const on = game.inMatch;
    // a duel found while the player was looking at another tab: say so where they can see it, in the tab's title
    put('title', on && document.hidden && match.mode === 'net' ? '\u25CF Your duel has started \u2013 Dustdraw' : 'Dustdraw', (v) => { document.title = v; });
    put('on', on, (v) => { root.classList.toggle('hidden', !v); document.body.classList.toggle('playing', v); if (!v) { document.body.classList.remove('noaim'); seen.noaim = false; } if (!v) { closeChat(); talkLines.textContent = ''; } hadMouse = false;
      // whatever had the keyboard in the lobby (the name box, the chat box, a button) gives it up: keys now play the game
      const a = document.activeElement; if (v && a && a !== document.body && a.blur) a.blur();
    });
    if (!on) return;
    const phase = match.phase, W = CFG.ROUNDS_TO_WIN;

    // names, round, score
    put('nm', me.name, (v) => { $('sb-me').textContent = v; });
    put('nf', foe.name, (v) => { $('sb-foe').textContent = v; });
    put('W', W, (v) => { pips($('pips-me'), v); pips($('pips-foe'), v); seen.sm = seen.sf = -1; });
    put('tint', me.side, () => { $('pips-me').style.setProperty('--tint', hex(CFG.TINTS[me.side])); $('pips-foe').style.setProperty('--tint', hex(CFG.TINTS[foe.side])); });
    put('sm', match.score.me, (v) => light($('pips-me'), v, true));
    put('sf', match.score.foe, (v) => light($('pips-foe'), v, false));
    put('rd', match.round, (v) => { $('sb-round').textContent = 'Round ' + v; });

    // health and dash
    put('H', CFG.HITS_TO_KILL, (v) => { pips($('hp'), v); seen.hp = -1; });
    put('hp', me.alive ? me.hp : 0, (v) => light($('hp'), v, false));
    const dash = Math.max(0, Math.min(1, 1 - me.dashCd / CFG.DASH_COOLDOWN));
    put('dash', Math.round(dash * 50), (v) => { $('dash-fill').style.transform = 'scaleX(' + (v / 50) + ')'; $('dash-fill').parentNode.classList.toggle('ready', v >= 50); });

    // pistol-ready ring around the fixed dot: fills as the gun readies, turns brass when ready
    const ready = Math.max(0, Math.min(1, 1 - (me.nextFireAt - game.time) / CFG.FIRE_COOLDOWN));
    put('ring', Math.round(ready * 60), (v) => { ringFill.style.strokeDashoffset = (CIRC * (1 - v / 60)).toFixed(2); ring.classList.toggle('ready', v >= 60); });
    put('ringoff', !(phase === 'play' && me.alive), (v) => ring.classList.toggle('off', v));
    // no dot or ring over the emote / spectate view: there is nothing to aim at until the next round
    put('noaim', phase === 'end' || phase === 'over', (v) => document.body.classList.toggle('noaim', v));

    // banners
    let main = '', sub = '';
    if (phase === 'countdown') { main = 'Round ' + match.round; sub = String(Math.max(1, Math.ceil(match.countdownLeft()))); }
    else if (phase === 'play' && performance.now() - goAt < TUNE.GO_MS) { main = TUNE.GO_WORD; sub = match.protectLeft() > 0 ? TUNE.PROTECT_NOTE : ''; }
    else if (phase === 'end' && match.outcome) {
      main = match.outcome === 'me' ? 'Round to you' : match.outcome === 'foe' ? 'Round to ' + foe.name : 'Both down';
      sub = match.outcome === 'draw' ? 'No score. Play it again.' : match.score.me + ' : ' + match.score.foe;
    }
    put('tick', phase === 'countdown' ? sub : '', (v) => { if (v) game.sfx('tick'); }); // one knock per second counted
    put('bm', main, (v) => { if (v) bMain.textContent = v; banner.classList.toggle('on', !!v); });
    put('bs', main ? sub : seen.bs, (v) => { bSub.textContent = v || ''; });
    const watch = phase === 'end' && match.spectating() && foe.alive ? 'Watching ' + foe.name : '';
    put('watch', watch, (v) => { watching.textContent = v; watching.classList.toggle('hidden', !v); });

    // menu and result screen
    const locked = !!ctrl.input.locked;
    if (locked) hadMouse = true;
    put('pause', running() && !locked && !match.typing, (v) => pause.classList.toggle('hidden', !v));
    put('ptitle', ctrl.canLock === false ? 'x' : hadMouse ? 'r' : 'p', (v) => {
      $('pause-title').textContent = v === 'x' ? 'Mouse capture unavailable' : v === 'r' ? 'Paused' : 'Click to play';
      $('pause-sub').textContent = v === 'x' ? 'This browser cannot capture the mouse (pointer lock), which Dustdraw needs for looking around. Try a desktop version of Chrome, Firefox, Edge or Safari.'
        : v === 'r' ? 'Click to carry on. The duel keeps running while this is open.' : 'Click to take the reins: the game needs your mouse. The duel is already under way.';
      $('pause-resume').textContent = v === 'r' ? 'Resume' : 'Play';
      $('pause-resume').classList.toggle('hidden', v === 'x');
    });

    // "shot blocked" cue: sampled a few times a second, and it takes two samples in a row to switch on and three
    // to switch off, so it cannot flicker while the aim sweeps along an edge.
    const cueOk = phase === 'play' && me.alive && typeof game.pistol.blocked === 'function';
    if (!cueOk) { cueOn = false; cueRun = 0; cueT = 0; }
    else if ((cueT -= dt) <= 0) {
      cueT = TUNE.CUE_EVERY;
      const b = game.pistol.blocked(me, ctrl.aim || ctrl.aimRay());
      cueRun = b === cueLast ? cueRun + 1 : 1; cueLast = b;
      if (b && cueRun >= TUNE.CUE_ON_SAMPLES) cueOn = true; else if (!b && cueRun >= TUNE.CUE_OFF_SAMPLES) cueOn = false;
    }
    put('cue', cueOn, (v) => blocked.classList.toggle('on', v));
    put('over', phase === 'over', (v) => result.classList.toggle('hidden', !v));
    if (phase === 'over' && match.result) {
      const r = match.result, rm = match.rematch, bot = match.mode === 'bot';
      const subText = r.forfeit ? foe.name + (r.why === 'left' ? ' left the match, so the win is yours.' : ' dropped out of the match, so the win is yours.')
        : r.won ? 'You outdrew ' + foe.name + '.' : foe.name + ' outdrew you.';
      const note = bot ? '' : match.peerGone ? (r.forfeit ? '' : foe.name + ' has left.')
        : rm.mine ? 'Waiting for ' + foe.name + ' to agree…' : rm.theirs ? foe.name + ' wants a rematch.' : '';
      put('res', [r.won, subText, note, match.score.me, match.score.foe, bot, rm.possible, rm.mine].join('|'), () => {
        result.classList.toggle('won', r.won); result.classList.toggle('lost', !r.won);
        $('res-title').textContent = r.won ? 'Victory' : 'Defeat';
        $('res-score').textContent = match.score.me + ' : ' + match.score.foe;
        $('res-sub').textContent = subText; $('res-note').textContent = note;
        $('res-again').textContent = bot ? 'Play again' : 'Rematch';
        $('res-again').disabled = !rm.possible || rm.mine;
      });
    } else seen.res = '';
  }

  return { update, openChat, closeChat };
}
