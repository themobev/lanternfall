// PLACEHOLDER sound (to be replaced by real synthesised effects). Everything is generated with WebAudio; no files.
// Contract: createAudio(game) -> { play(name, {pos?:Vector3, vol?:number}), unlock(), update(dt) }
// Names used so far: shot, impact, hit (I was hit), hitmark (my shot landed), dash, step, roundstart, roundwin, roundlose, matchwin, matchlose, click
export function createAudio(game) {
  let ac = null;
  return {
    unlock() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ac && ac.state === 'suspended') ac.resume(); },
    play(name) {
      if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = name === 'shot' ? 'sawtooth' : 'square'; o.frequency.setValueAtTime(name === 'shot' ? 180 : 660, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.25);
    },
    update() {},
  };
}
