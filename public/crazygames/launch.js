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

})();
