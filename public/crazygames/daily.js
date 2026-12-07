'use strict';
/* daily.js: the daily run. One run per calendar day (UTC), the same for every player: a fixed bearer, Dread 0,
   no weapons left behind, and two or three modifiers. Loaded after content.js.
   Determinism: the date seeds a small generator (mulberry32) that is used ONLY for the daily setup: the bearer,
   the modifiers, the merchant and well positions, and where the lighthouse, objectives and stones start.
   Everything else in the run (spawns, cards, drops) still uses the game's own R(), so normal runs are untouched.
   Nothing here changes a normal run: every wrapper below does nothing unless G.dy is set, and G.dy only exists
   on a run started from the Daily run button.
   Saved in META: META.dy (best run of each day, written through BOARD in game.js) and META.dys (the streak).
   Wraps (no edits in game.js): newGame, recalc, mkEnemy, hitPlayer, cardPool, update, gameOver, buildScreen. */
window.LFD=(function(){
const MODS={
  gems:{n:'Heavy gems',d:'Gems give 40% more experience. Foes move 12% faster.'},
  bare:{n:'Empty roads',d:'No roadside merchants. Only the Bone Broker comes, after a boss.'},
  pack:{n:'Light pack',d:'One weapon slot fewer. A relic is offered at 1:00 and at 3:00.'},
  moon:{n:'Moonless',d:'The night is darker beyond the lantern.'},
  swarm:{n:'Restless marsh',d:'Swarms come twice as often. Gold is worth 50% more.'},
  glass:{n:'Thin glass',d:'You take 25% more damage. Three more rerolls.'},
  dusk:{n:'Early dusk',d:'The first boss rises at 2:00. Experience +15%.'},
  dry:{n:'Dry wells',d:'No healing wells. Foes move 10% slower.'},
};
const MID=Object.keys(MODS);
/* ---------- dates and the seeded generator ---------- */
const today=()=>{const o=window.__lfDate;return typeof o==='string'&&/^\d{4}-\d\d-\d\d$/.test(o)?o:new Date().toISOString().slice(0,10);};
const shift=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
function seedOf(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function mulberry(a){return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* the day's setup: everything a player sees before starting comes from here */
function setup(date){
  const g=mulberry(seedOf('lanternfall daily '+date)),hero=g()*HEROES.length|0,n=g()<.5?2:3,pool=MID.slice(),mods=[];
  while(mods.length<n){const id=pool.splice(g()*pool.length|0,1)[0];if(id==='dry'&&mods.includes('bare'))continue;if(id==='bare'&&mods.includes('dry'))continue;mods.push(id);}
  return{date:date,hero:hero,mods:mods,seed:seedOf('lanternfall map '+date)};
}
const modNames=ids=>(Array.isArray(ids)?ids:[]).filter(id=>MODS[id]).map(id=>MODS[id].n).join(', ');
const modText=ids=>(Array.isArray(ids)?ids:[]).filter(id=>MODS[id]).map(id=>MODS[id].n+': '+MODS[id].d).join('\n');
const has=id=>!!(G&&G.dy&&G.dy.mods.includes(id));

/* ---------- seeded placement (mirrors placeLandmarks in game.js and the opening layout in content.js) ---------- */
function placeLm(g,mods){
  const rn=(a,b)=>a+g()*(b-a),lm=[],kinds=['peddler','peddler','smith','herbal','collector',['peddler','smith','herbal'][g()*3|0],'well','well','well'];
  const ok=(x,y)=>Math.hypot(x,y)>280&&lm.every(o=>Math.hypot(o.x-x,o.y-y)>360);
  for(const k of kinds){let x,y,t=0;do{x=rn(-B+120,B-120);y=rn(-B+120,B-120);}while(!ok(x,y)&&++t<300);
    if(k==='well'?mods.includes('dry'):mods.includes('bare'))continue;
    lm.push(k==='well'?{k:'well',x:x,y:y,ready:0}:{k:'merchant',kind:k,x:x,y:y,stock:null,restock:0,away:true});}
  return lm;
}
/* the same rules as spot() in content.js: inside the map, clear of the lighthouse, landmarks and each other */
function placeOb(g){
  const c=G.c;if(!c||!Array.isArray(c.ob))return;const rn=(a,b)=>a+g()*(b-a),done=[];
  const spot=(rmin,rmax)=>{let x=0,y=0;
    for(let t=0;t<240;t++){if(rmax){const a=g()*TAU,r=rn(rmin,rmax);x=Math.cos(a)*r;y=Math.sin(a)*r;}else{x=rn(-B+140,B-140);y=rn(-B+140,B-140);if(Math.hypot(x,y)<rmin)continue;}
      if(Math.abs(x)>B-140||Math.abs(y)>B-140)continue;
      let ok=!(c.lh&&done.length&&Math.hypot(c.lh.x-x,c.lh.y-y)<190);if(ok)for(const l of G.lm)if(Math.hypot(l.x-x,l.y-y)<120){ok=false;break;}
      if(ok)for(const o of done)if(Math.hypot(o.x-x,o.y-y)<(t<160?210:120)){ok=false;break;}
      if(ok)break;}
    return[x,y];};
  if(c.lh){const q=spot(560,0);c.lh.x=q[0];c.lh.y=q[1];done.push(c.lh);}
  const BAND={beacon:[300,430],shrine:[330,520],lair:[380,600],vault:[420,700]},seen={};
  for(const o of c.ob){const k=o.k,i=seen[k]=(seen[k]|0)+1;let q;
    if(k==='stone')q=i<=2?spot(260,520):spot(420,0);else if(BAND[k]&&i===1)q=spot(BAND[k][0],BAND[k][1]);else q=spot(BAND[k]?500:400,0);
    o.x=o.hx=q[0];o.y=o.hy=q[1];done.push(o);}
}

/* ---------- starting a daily run ---------- */
let want=false;            /* set by the Daily run button; "Try again" after a daily run starts the daily again */
let darkCv=null,lightN=null;
/* Moonless: the darkness overlay drawn two and a half times over, so the edge of the light closes in */
function moon(on){
  if(darkCv&&lightCv===darkCv){if(!on)lightCv=lightN;return;}
  if(!on||!lightCv)return;
  lightN=lightCv;darkCv=document.createElement('canvas');darkCv.width=lightN.width;darkCv.height=lightN.height;
  const g=darkCv.getContext('2d');g.drawImage(lightN,0,0);g.drawImage(lightN,0,0);g.globalAlpha=.5;g.drawImage(lightN,0,0);lightCv=darkCv;}
{const bs=buildScreen;buildScreen=function(){bs.apply(this,arguments);darkCv=null;lightN=null;if(has('moon'))moon(true);};}
{const ng=newGame;newGame=function(){
  if(!want){ng.apply(this,arguments);moon(false);return;}
  const d=setup(today()),h0=META.hero,d0=META.dread;META.hero=d.hero;META.dread=0;
  try{ng.apply(this,arguments);}finally{META.hero=h0;META.dread=d0;}
  G.dy=d;const g=mulberry(d.seed);G.lm=placeLm(g,d.mods);placeOb(g);
  if(has('glass'))G.rerolls+=3;if(has('dusk'))G.nextBoss=120;if(has('swarm')){G.nextSwarm=40;d.sw=G.nextSwarm;}
  moon(has('moon'));recalc();G.p.hp=G.p.mhp;
};}
{const rc=recalc;recalc=function(){rc.apply(this,arguments);if(!G||!G.dy)return;const p=G.p;
  if(has('gems'))p.xpMul*=1.4;if(has('dusk'))p.xpMul*=1.15;if(has('swarm'))p.goldMul*=1.5;};}
{const mk=mkEnemy;mkEnemy=function(){const e=mk.apply(this,arguments);if(e&&G.dy){if(has('gems'))e.spd*=1.12;if(has('dry'))e.spd*=.9;}return e;};}
{const hp=hitPlayer;hitPlayer=function(d){return hp.call(this,G&&G.dy&&has('glass')?d*1.25:d);};}
{const cp=cardPool;cardPool=function(){
  if(!G||!G.dy)return cp.apply(this,arguments);
  const off=META.off;META.off=[];let pool;try{pool=cp.apply(this,arguments);}finally{META.off=off;}
  if(has('pack')&&G.wp.length>=5)pool=pool.filter(c=>!(c.t==='w'&&c.isNew));
  return pool;};}
{const up=update;update=function(dt){up.apply(this,arguments);if(!G||!G.dy||state!=='play')return;const d=G.dy;
  if(has('swarm')&&G.nextSwarm!==d.sw){G.nextSwarm-=37;d.sw=G.nextSwarm;}
  if(has('bare'))for(let i=G.lm.length-1;i>=0;i--)if(G.lm[i].k==='merchant'&&G.lm[i].kind!=='broker')G.lm.splice(i,1);
  if(has('pack')&&G.c&&Array.isArray(G.c.rq)){d.rl=d.rl|0;if((d.rl===0&&G.t>=60)||(d.rl===1&&G.t>=180)){d.rl++;G.c.rq.push({n:3,why:'A relic for the road',tx:'',pid:''});}}
};}
/* a daily run keeps its own record: it does not replace the normal best run */
{const go=gameOver;gameOver=function(){
  if(state==='over'||!G||!G.dy)return go.apply(this,arguments);
  const b=META.best;go.apply(this,arguments);META.best=b;
  if(!window.__god&&G.t>=1){const s=META.dys&&typeof META.dys==='object'?META.dys:(META.dys={n:0,last:'',top:0});const day=G.dy.date;
    if(s.last!==day){s.n=s.last===shift(day,-1)?(s.n|0)+1:1;s.last=day;s.top=Math.max(s.top|0,s.n);}}
  if(!FAST&&META.runs[0])META.runs[0].dy=1;save();
  if(!FAST){const t=G.t|0;$('oversub').textContent='Daily run, '+dayName(G.dy.date)+'. '+HEROES[G.hero].name+' held the marsh back for '+(t/60|0)+' min '+(t%60)+' s.';}
};}
const dayName=s=>{const d=new Date(s+'T00:00:00Z');return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getUTCDay()]+' '+d.getUTCDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()];};
/* consecutive days with a finished daily run, counting today or, if today is not played yet, up to yesterday */
function streak(){const s=META.dys;if(!s||!s.last)return 0;const t=today();return s.last===t||s.last===shift(t,-1)?s.n|0:0;}
function best(day){const d=META.dy&&META.dy[day||today()];return d&&typeof d==='object'?d:null;}
function startDaily(){want=true;start();}
function startNormal(){want=false;}
/* the plain start button and the way back to camp always mean a normal run */
$('startbtn').addEventListener('click',startNormal,true);$('campbtn').addEventListener('click',startNormal,true);
if(window.__lf)window.__lf.daily=startDaily;
return{MODS:MODS,setup:setup,today:today,shift:shift,dayName:dayName,streak:streak,best:best,start:startDaily,normal:startNormal,modNames:modNames,modText:modText,get on(){return want;}};
})();
