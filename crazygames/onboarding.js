'use strict';
/* First visit: one Play button straight into a run, then a short, skippable tutorial that teaches
   by doing (move, dash, pick a card, follow the map). Returning players get the camp screen as usual.
   Loaded after game.js; it only reads game state, so the game itself needs no changes. */
(()=>{
  const css=document.createElement('style');css.textContent=`
#splash{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(circle at 50% 42%,rgba(244,183,64,.16),rgba(6,11,10,.86) 55%);text-align:center;padding:16px}
#splash h1{margin:0;font-size:clamp(40px,9vw,96px)} #splash p{margin:0;max-width:34ch;font-size:clamp(18px,2.4vw,24px)}
#splash .primary{font-size:clamp(24px,3.4vw,36px);padding:10px 44px} #splash .link{background:none;border:0;box-shadow:none;color:var(--dim);font-size:18px;text-decoration:underline;padding:4px}
#tut{position:fixed;left:50%;bottom:14%;transform:translateX(-50%);z-index:8;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;text-align:center;transition:opacity .25s}
#tut .tip{background:rgba(6,11,10,.82);border:2px solid var(--amber);padding:8px 16px;font-size:clamp(18px,2.2vw,24px);box-shadow:0 3px 0 #060b0a}
#tut .keys{display:flex;gap:6px;justify-content:center;align-items:center;margin-top:6px;flex-wrap:wrap}
#tut kbd{font-family:var(--display);font-size:20px;min-width:34px;padding:4px 8px;background:var(--bog);border:2px solid var(--glow);box-shadow:0 3px 0 #060b0a;color:var(--glow);text-transform:uppercase}
#tut kbd.wide{min-width:120px} #tut .or{color:var(--dim);font-size:17px;margin:0 4px}
#tut button{pointer-events:auto;font-size:16px;padding:1px 10px;opacity:.8}
#tut.up{bottom:auto;top:12%}
@media (prefers-reduced-motion: reduce){#tut{transition:none}}`;
  document.head.append(css);
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const touch=()=>{const d=window.PLATFORM&&PLATFORM.device&&PLATFORM.device();return d?d!=='desktop':matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches;};
  // the letters printed on this keyboard for the four movement keys (ZQSD on AZERTY, and so on)
  let L={KeyW:'W',KeyA:'A',KeyS:'S',KeyD:'D'};
  if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{for(const k in L){const v=m.get(k);if(v)L[k]=v.toUpperCase();}}).catch(()=>{});
  const done=()=>{META.tut=1;save();};

  /* ---------- tutorial ---------- */
  let box=null,stepI=-1,timer=0,x0=0,y0=0,t0=0;
  function keysRow(...parts){const r=el('div','keys');for(const p of parts){if(p==='or')r.append(el('span','or','or'));else{const k=el('kbd',p.length>3?'wide':'',p);r.append(k);}}return r;}
  const STEPS=[
    {show(){const t=el('div','tip');t.append(el('div','',touch()?'Drag anywhere to walk':'Walk around. Your weapons fire on their own.'));if(!touch())t.append(keysRow(L.KeyW,L.KeyA,L.KeyS,L.KeyD,'or','↑','←','↓','→'));return t;},
      begin(){x0=G.p.x;y0=G.p.y;},ok(){return Math.hypot(G.p.x-x0,G.p.y-y0)>70;}},
    {show(){const t=el('div','tip');t.append(el('div','',touch()?'Double-tap to dash out of trouble':'Dash out of trouble'));if(!touch()){t.append(keysRow('Space','or','double click'));}return t;},
      begin(){},ok(){return G.p.dashCd>0;}},
    {show(){const t=el('div','tip');t.append(el('div','','Collect the gems they drop to level up'));return t;},
      begin(){},ok(){return G.p.lv>1||state==='levelup';}},
    {up:true,show(){const t=el('div','tip');t.append(el('div','',touch()?'Tap a card to take it':'Pick a card'));if(!touch())t.append(keysRow('1','2','3','or','click'));return t;},
      begin(){},ok(){return state==='play'&&G.p.lv>1&&!G.pending;},wait(){return state!=='levelup';}},
    {show(){const t=el('div','tip');t.append(el('div','','Marks on the map lead to relics and merchants. Survive as long as you can.'));return t;},
      begin(){t0=performance.now();},ok(){return performance.now()-t0>7000;}}
  ];
  function setStep(i){
    stepI=i;if(!box)return;box.textContent='';
    if(i>=STEPS.length){stopTut(true);return;}
    const s=STEPS[i];box.classList.toggle('up',!!s.up);s.begin();box.append(s.show());
    const sk=el('button','', 'Skip tutorial');sk.type='button';sk.addEventListener('click',()=>stopTut(true));box.append(sk);
  }
  function stopTut(finished){clearInterval(timer);timer=0;if(box){box.remove();box=null;}if(finished)done();}
  function startTut(){
    if(box)return;box=el('div');box.id='tut';document.body.append(box);setStep(0);
    timer=setInterval(()=>{
      if(!box)return;
      if(state==='over'||state==='title'){stopTut(false);return;}
      const s=STEPS[stepI];if(!s)return;
      box.style.opacity=(s.up?state==='levelup':state==='play')?'1':'0';
      if(s.ok())setStep(stepI+1);
    },150);
  }

  /* ---------- first visit ---------- */
  if(!META.tut&&!window.__noSplash){
    const sp=el('div');sp.id='splash';
    const play=el('button','primary','Play');play.type='button';play.id='splashplay';
    const more=el('button','link','Choose a bearer and options first');more.type='button';
    sp.append(el('h1','','LANTERNFALL'),el('p','','Carry the last lantern through the drowned marsh.'),play,more);
    document.body.append(sp);
    play.addEventListener('click',()=>{sp.remove();start();startTut();});
    more.addEventListener('click',()=>{sp.remove();});
    // if they go through the camp screen instead, the tutorial still runs on their first run
    document.getElementById('startbtn').addEventListener('click',()=>{if(!META.tut)setTimeout(startTut,50);});
  }
  window.LFTUT={start:startTut,stop:stopTut};
})();
