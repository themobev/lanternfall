'use strict';
/* Ties the game to the portal and the soundtrack without touching game logic:
   it watches the game's state a few times a second and reports gameplay breaks, drives the music,
   syncs saved data, and shows an ad only between runs. Loaded last. */
(()=>{
  const KEY='lanternfall.v1';let last='',adAt=performance.now(),playMs=0,lastTick=performance.now(),bossesSeen=0,adBusy=false;
  window.PMUTE=false;
  PLATFORM.onMute(m=>{window.PMUTE=m||adBusy;});
  PLATFORM.init().then(live=>{
    PLATFORM.loadingStart();
    if(live){ // bring in progress saved on the player's account; keep the newer of the two copies
      try{const raw=PLATFORM.getItem(KEY),here=localStorage.getItem(KEY);
        if(raw&&raw!==here){const s=JSON.parse(raw);if(s&&typeof s==='object'){Object.assign(META,s);if(state==='title'){newGame();renderTitle();}if(META.tut){const sp=document.getElementById('splash');if(sp)sp.remove();}}}
        else if(!raw&&here)PLATFORM.setItem(KEY,here);}catch(e){}
      PLATFORM.user();
    }
    (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(()=>PLATFORM.loadingStop(),()=>PLATFORM.loadingStop());
  });
  function tick(){
    const now=performance.now(),dt=now-lastTick;lastTick=now;if(typeof G==='undefined'||!G)return;
    const playing=state==='play';if(playing)playMs+=dt;
    if(playing)PLATFORM.gameplayStart();else PLATFORM.gameplayStop();
    // soundtrack
    if(typeof AC!=='undefined'&&AC){MUSIC.start(AC);
      let boss=false;if(state!=='title'&&state!=='over')for(const e of G.en)if(e.boss&&!e.dead){boss=true;break;}
      const silent=META.muted||window.PMUTE||META.vol<=0;
      MUSIC.setVolume(silent?0:META.vol*(typeof META.mvol==='number'?META.mvol:1));MUSIC.setMode(state==='title'||state==='over'?'camp':boss?'boss':'run');
      MUSIC.setIntensity(Math.min(1,G.t/600));MUSIC.duck(state==='pause'||state==='levelup'||state==='shop'||document.hidden);}
    // a big moment: a boss goes down
    if(state==='play'){if(G.bosses<bossesSeen)bossesSeen=G.bosses;let alive=0;for(const e of G.en)if(e.boss&&!e.dead)alive++;
      if(tick.alive>0&&alive<tick.alive)PLATFORM.happytime();tick.alive=alive;}else tick.alive=0;
    last=state;
  }
  setInterval(tick,120);
  // an ad only at a natural break: leaving the game-over screen, at most once every three minutes of real play
  function between(e){
    if(adBusy){e.stopImmediatePropagation();e.preventDefault();return;}
    if(!PLATFORM.live||state!=='over'||playMs<180000||performance.now()-adAt<180000)return;
    e.stopImmediatePropagation();e.preventDefault();const btn=e.currentTarget;adBusy=true;playMs=0;adAt=performance.now();
    PLATFORM.ad('midgame',{pause(){window.PMUTE=true;},resume(){window.PMUTE=PLATFORM.muted;}}).then(()=>{adBusy=false;window.PMUTE=PLATFORM.muted;btn.click();});
  }
  for(const id of['againbtn','campbtn']){const b=document.getElementById(id);if(b)b.addEventListener('click',between,true);}

  /* second wind: on the game-over screen, only where ads run, once per run. A rewarded ad that plays to the end
     brings the bearer back at half health with two seconds of safety and the nearest foes thrown back. */
  const wcss=document.createElement('style');wcss.textContent=`
#windbtn{display:inline-flex;align-items:center;gap:8px}
#windbtn i{position:relative;width:22px;height:15px;border:2px solid currentColor;border-radius:3px;flex:none}
#windbtn i::after{content:'';position:absolute;left:6px;top:2px;border-style:solid;border-width:4.5px 0 4.5px 7px;border-color:transparent transparent transparent currentColor}`;
  document.head.append(wcss);
  const wind=document.createElement('button');wind.type='button';wind.id='windbtn';wind.className='hidden';
  const windLbl=t=>{wind.textContent='';wind.append(document.createElement('i'),document.createTextNode(t));};
  {const ag=document.getElementById('againbtn');if(ag)ag.before(wind);}
  let windRun=null;
  function windCheck(){
    const can=PLATFORM.live&&state==='over'&&typeof G!=='undefined'&&G&&G.p.hp<=0&&!G.wind&&!FAST;
    if(can&&windRun!==G){windRun=G;wind.disabled=false;windLbl('Second wind: watch an ad to revive');}
    wind.classList.toggle('hidden',!can);
  }
  setInterval(windCheck,150);
  wind.addEventListener('click',()=>{
    if(adBusy||state!=='over'||!G||G.wind||!PLATFORM.live)return;const run=G;adBusy=true;wind.disabled=true;windLbl('Loading the ad...');
    PLATFORM.ad('rewarded',{pause(){window.PMUTE=true;},resume(){window.PMUTE=PLATFORM.muted;}}).then(ok=>{
      adBusy=false;window.PMUTE=PLATFORM.muted;
      if(ok&&state==='over'&&G===run&&!run.wind)revive();else{windLbl('No ad available right now, so no revive');wind.disabled=true;}
    });
  });
  function revive(){
    const p=G.p,t=G.t|0;G.wind=1;
    // the death was already written down; take it back so this run is recorded once, when it really ends
    if(META.runs[0]&&META.runs[0].t===t&&META.runs[0].l===p.lv)META.runs.shift();
    if(Array.isArray(META.board)){const i=META.board.findIndex(r=>r.t===t&&r.lv===p.lv&&r.k===G.kills);if(i>=0)META.board.splice(i,1);}
    save();
    p.hp=Math.round(p.mhp*.5);p.inv=2;
    for(const e of G.en){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,q=dx*dx+dy*dy;if(q<150*150){const l=Math.sqrt(q)||1,f=e.boss?220:420;e.kx+=dx/l*f;e.ky+=dy/l*f;}}
    for(const b of G.eb)if(Math.hypot(b.x-p.x,b.y-p.y)<160)b.dead=true;
    if(G.c){for(const o of G.c.ob)if(o.k==='shrine'&&o.st===1)G.c.curse=o;}   // the game-over screen lifted a shrine's curse; it is still running
    G.fx.push({k:'ring',x:p.x,y:p.y,r:150,life:.5,max:.5,col:'#fff3c4'});G.shake=.3;
    for(const k in hud)delete hud[k];
    document.getElementById('over').classList.add('hidden');document.getElementById('hud').classList.remove('hidden');wind.classList.add('hidden');
    state='play';lastT=0;toast('A second wind');
  }
})();
