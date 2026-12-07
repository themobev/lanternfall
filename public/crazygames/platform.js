'use strict';
/* PLATFORM: one place that talks to the hosting portal.
   On CrazyGames it uses their SDK (v3). Anywhere else, or if the SDK is missing or disabled,
   every call quietly does nothing and saving falls back to localStorage, so the game always runs. */
const PLATFORM=(()=>{
  let sdk=null,live=false,playing=false,loading=false,muted=false;
  const muteSubs=[];
  const safe=fn=>{try{return fn();}catch(e){return undefined;}};
  const setMuted=v=>{v=!!v;if(v===muted)return;muted=v;for(const f of muteSubs)safe(()=>f(muted));};
  return{
    /* call once, before anything else, and wait for it */
    async init(){
      try{
        const S=window.CrazyGames&&window.CrazyGames.SDK;if(!S)return false;
        await S.init();
        if(S.environment==='disabled')return false;
        sdk=S;live=true;
        safe(()=>{setMuted(S.game.settings&&S.game.settings.muteAudio);S.game.addSettingsChangeListener(s=>setMuted(s&&s.muteAudio));});
      }catch(e){sdk=null;live=false;}
      return live;
    },
    get live(){return live;},
    get muted(){return muted;},
    onMute(f){muteSubs.push(f);},
    loadingStart(){if(live&&!loading){loading=true;safe(()=>sdk.game.loadingStart());}},
    loadingStop(){if(live&&loading){loading=false;safe(()=>sdk.game.loadingStop());}},
    /* call when the player is actually playing, and stop on every break (menu, pause, cards, death) */
    gameplayStart(){if(live&&!playing){playing=true;safe(()=>sdk.game.gameplayStart());}},
    gameplayStop(){if(live&&playing){playing=false;safe(()=>sdk.game.gameplayStop());}},
    happytime(){if(live)safe(()=>sdk.game.happytime());},
    /* type is 'midgame' or 'rewarded'. Resolves true only when the ad played to the end.
       hooks.pause() runs when the ad really starts, hooks.resume() when it ends or fails. */
    ad(type,hooks){
      return new Promise(res=>{
        if(!live)return res(false);
        let started=false,done=false;
        const end=ok=>{if(done)return;done=true;if(started&&hooks&&hooks.resume)safe(hooks.resume);res(ok);};
        try{sdk.ad.requestAd(type,{
          adStarted(){started=true;if(hooks&&hooks.pause)safe(hooks.pause);},
          adFinished(){end(true);},
          adError(){end(false);}
        });}catch(e){end(false);}
      });
    },
    /* saved data: the portal's synced storage when available, this browser's storage otherwise */
    getItem(k){if(live){const v=safe(()=>sdk.data.getItem(k));if(v!==undefined)return v;}return safe(()=>localStorage.getItem(k))||null;},
    setItem(k,v){if(live&&safe(()=>{sdk.data.setItem(k,v);return true;}))return;safe(()=>localStorage.setItem(k,v));},
    /* 'desktop', 'tablet' or 'mobile' as the portal reports it; null when unknown */
    device(){return live?safe(()=>sdk.user.systemInfo&&sdk.user.systemInfo.device&&sdk.user.systemInfo.device.type)||null:null;},
    async user(){if(!live)return null;try{return await sdk.user.getUser();}catch(e){return null;}}
  };
})();
window.PLATFORM=PLATFORM;
