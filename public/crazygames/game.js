/* ---------- audio ----------
   The effects are one small instrument family with the soundtrack (music.js): D minor, triangle and sine bodies with a soft
   attack, a short click or a breath of noise on top where a sound needs an edge. Everything runs through one low-pass and one
   limiter, so a screenful of hits is a patter and never a wall, and the whole set stays under the music.
   sfx(name) is the only thing callers use. A new effect is one entry in SFX (and, if it may repeat fast, a gap in SGAP).
   tone(type, f0, f1, decay, peak, delay, attack, raw)  one oscillator gliding f0 -> f1; raw skips the low-pass (the hurt sound)
   hiss(decay, peak, delay, f0, f1, kind, attack, raw)   filtered noise, the filter sweeping f0 -> f1 */
let AC=null,SB=null,gemN=0,gemT=-9,hitN=0,sLv=1;const lastS={};
const NT=n=>440*Math.pow(2,(n-69)/12),PENT=[62,65,67,69,72,74,77,79,81,84,86];   /* D minor pentatonic, D4 to D6 */
function sbus(){if(SB&&SB.ac===AC)return SB;
  const lim=AC.createDynamicsCompressor(),out=AC.createGain(),lp=AC.createBiquadFilter(),nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=nb.getChannelData(0);
  let s=1234567;for(let i=0;i<d.length;i++){s=Math.imul(s,1664525)+1013904223|0;d[i]=s/2147483648;}
  lim.threshold.value=-12;lim.knee.value=3;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.12;lp.type='lowpass';lp.frequency.value=3800;lp.Q.value=.5;
  lp.connect(lim);lim.connect(out);out.connect(AC.destination);return SB={ac:AC,soft:lp,raw:lim,out:out,nb:nb,n:0};}
function senv(g,t,att,peak,dec){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+att+dec);}
function tone(type,f0,f1,dur,vol,delay,att,raw){const b=sbus(),t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();att=att||.005;
  o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+att+dur);
  senv(g,t,att,vol*sLv,dur);o.connect(g);g.connect(raw?b.raw:b.soft);b.n++;o.onended=()=>{b.n--;};o.start(t);o.stop(t+att+dur+.02);}
function hiss(dur,vol,delay,f0,f1,kind,att,raw){const b=sbus(),t=AC.currentTime+(delay||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();att=att||.002;
  s.buffer=b.nb;s.loop=true;f.type=kind||'bandpass';f.Q.value=.9;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+att+dur);
  senv(g,t,att,vol*sLv,dur);s.connect(f);f.connect(g);g.connect(raw?b.raw:b.soft);b.n++;s.onended=()=>{b.n--;};s.start(t,(t*7.13)%0.9);s.stop(t+att+dur+.02);}
const bell=(n,dur,vol,delay)=>{const f=NT(n);tone('sine',f,f,dur,vol,delay,.006);tone('sine',f*2.76,f*2.76,dur*.4,vol*.22,delay,.004);};
/* SLVL trims each effect to its place in the mix (measured, see the art-pass report): the patter of hits lowest, finds and
   choices above it, rewards above those, the hurt sound and the bosses on top */
const SLVL={crit:1.6,kill:.72,gem:1.25,coin:1.45,heart:1.6,pick:1.6,level:1.7,card:1.7,dash:2,boss:1.35,objective:1.6,relic:1.55,merchant:1.7,click:1.15},
  /* least time between two plays of the same effect; the ones in SLOW are also dropped while many voices are sounding */
  SGAP={hit:.075,crit:.09,kill:.085,gem:.05,coin:.07,shoot:.16,zap:.13,boom:.12,hurt:.15,boss:.4,click:.04,objective:1.5},SLOW={hit:1,kill:1,shoot:1,zap:1,gem:1};
const SFX={
  /* an enemy takes a hit: a soft tick that walks around three notes so a stream of them is not one pitch */
  hit(){const f=NT([69,67,69,72][hitN++&3]);tone('triangle',f,f*.84,.05,.05,0,.004);hiss(.012,.02,0,3200);},
  /* a crit: the same tick an octave up with a bright fifth on top */
  crit(){tone('square',NT(81),NT(81),.06,.03,0,.003);tone('triangle',NT(88),NT(88),.1,.055,.012,.003);hiss(.015,.035,0,4200);},
  /* a kill: a falling octave over a small thump */
  kill(){tone('triangle',NT(74),NT(62),.09,.06,0,.004);tone('sine',NT(50),NT(43),.08,.08,0,.003);},
  /* a gem: one clear note that climbs the scale while they keep coming, up to eight steps, and falls back after a pause */
  gem(t){gemN=t-gemT<.6?Math.min(gemN+1,8):0;gemT=t;const f=NT(PENT[2+gemN]);tone('sine',f,f,.09,.055,0,.005);tone('triangle',f*2,f*2,.04,.018,0,.003);},
  coin(){for(const[n,d]of[[81,0],[86,.05]]){tone('square',NT(n),NT(n),d?.1:.05,.028,d,.003);tone('sine',NT(n+12),NT(n+12),d?.12:.05,.03,d,.003);}},
  /* a heart, the well: a warm rising major third and fifth */
  heart(){[65,69,72].forEach((n,i)=>{tone('sine',NT(n),NT(n),.2,.07,i*.07,.012);tone('triangle',NT(n+12),NT(n+12),.1,.02,i*.07,.008);});},
  /* magnets, keystones and other finds */
  pick(){tone('sine',NT(79),NT(86),.13,.06,0,.008);tone('triangle',NT(86),NT(86),.09,.022,.06,.004);},
  level(){[62,65,69,74].forEach((n,i)=>{tone('triangle',NT(n),NT(n),.16,.075,i*.075,.006);tone('square',NT(n),NT(n),.1,.02,i*.075,.004);});tone('sine',NT(86),NT(86),.4,.04,.3,.01);},
  card(){tone('triangle',NT(67),NT(67),.06,.055,0,.004);tone('triangle',NT(74),NT(74),.14,.06,.055,.004);hiss(.01,.02,0,3000);},
  /* dash: a breath of air sweeping up */
  dash(){hiss(.15,.085,0,500,2600,'bandpass',.03);tone('sine',300,150,.12,.04,0,.01);},
  /* the bearer is hurt: the one rough sound in the set, a minor second falling, past the low-pass so it cuts through anything */
  hurt(){tone('sawtooth',196,82,.24,.15,0,.004,1);tone('square',207.65,87,.2,.075,0,.004,1);hiss(.07,.12,0,2400,600,'lowpass',.002,1);},
  /* boss warning: a low horn on the keynote and its fifth, a semitone leaning down onto it */
  boss(){tone('sawtooth',NT(38),NT(38),.9,.11,0,.06);tone('sawtooth',NT(45),NT(45),.9,.07,0,.06);tone('triangle',NT(63),NT(62),.8,.075,.05,.08);},
  bossdie(){tone('sine',130,36,.6,.22,0,.004);hiss(.5,.13,0,1200,150,'lowpass',.004);[62,69,74,78].forEach((n,i)=>tone('triangle',NT(n),NT(n),.7,.055,.2+i*.06,.02));},
  boom(){tone('sine',120,40,.32,.17,0,.004);hiss(.28,.11,0,1000,180,'lowpass',.004);},
  objective(){[62,69,74,81].forEach((n,i)=>bell(n,.5,.065,i*.09));},
  relic(){bell(74,.9,.08,0);bell(81,.9,.065,.14);tone('triangle',NT(86),NT(86),.7,.03,.28,.01);},
  merchant(){bell(79,.22,.055,0);bell(84,.32,.055,.11);},
  click(){tone('triangle',NT(74),NT(74),.03,.035,0,.003);hiss(.008,.014,0,3500);},
  shoot(){tone('triangle',NT(74),NT(69),.035,.016,0,.004);},
  zap(){tone('sawtooth',880,196,.11,.03,0,.004);hiss(.07,.03,0,3000);},
};
function sfx(n){if(!AC||META.muted||window.PMUTE||FAST||META.vol<=0)return;const f=SFX[n];if(!f)return;const t=AC.currentTime,b=sbus();
  if(t-(lastS[n]||-9)<(SGAP[n]||.06)||(SLOW[n]&&b.n>22)||b.n>48)return;lastS[n]=t;b.out.gain.value=META.vol*SVOL;sLv=SLVL[n]||1;f(t);}
const SVOL=.4;
/* buttons click; picking a card and the rest have their own calls */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('button');if(b&&!b.classList.contains('card'))sfx('click');},true);
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}

/* ---------- saved progress ---------- */
let META={v5:1,best:null,muted:false,hero:0,dread:0,off:[],fx:1,vol:.7,auto:false,runs:[]};
try{const s=JSON.parse(localStorage.getItem('lanternfall.v1'));if(s&&typeof s==='object'){if(!s.v5){s.dread=0;s.best=null;}delete s.gold;delete s.up;META=Object.assign(META,s);META.v5=1;if(!Array.isArray(META.off))META.off=[];if(!Array.isArray(META.runs))META.runs=[];if(typeof META.fx!=='number')META.fx=1;if(typeof META.vol!=='number')META.vol=.7;}}catch(e){}
function save(){try{const v=JSON.stringify(META);if(window.PLATFORM)PLATFORM.setItem('lanternfall.v1',v);else localStorage.setItem('lanternfall.v1',v);}catch(e){}}

/* ---------- definitions ---------- */
const HEROES=[
  {name:'Wick',role:'Lampwright',w:'bolt',perk:'+15% damage, and 5% more every 5 levels',might:1.15,grow:'damage',spr:heroSpr('#b8552f','#8a3a1e',0,{h:'#6a4a2a'})},
  {name:'Bryn',role:'Reedcutter',w:'scythe',perk:'+40 health, and 25 more every 5 levels',hp:40,grow:'health',spr:heroSpr('#4f7d46','#36592f',1,{h:'#d8b860',s:'#c4d2cc'})},
  {name:'Oda',role:'Mothkeeper',w:'halo',perk:'+12% speed, and every 5 levels 2% more speed and 8% more pickup range',spd:1.12,grow:'speed',spr:heroSpr('#6a5fb5','#463f80',2,{m:'#efe8ff'})},
  {name:'Sel',role:'Stormcaller',w:'storm',perk:'12% faster attacks, and 3% faster again every 5 levels',cd:.88,grow:'tempo',spr:heroSpr('#3f8fa8','#2a6478',3,{h:'#2a3566'})},
];
const big=v=>v>=1000?fmt(v):v>=20?''+Math.round(v):v.toFixed(1);
const WG=1.03,wd=(b,L)=>b*(1+.2*(L-1))*Math.pow(WG,L-1);
const WEAPONS={
  bolt:{name:'Ember Bolt',icon:SP.ember,desc:'Flings embers at the nearest foes.',
    st:L=>({dmg:wd(11,L),cd:.9,n:1+(L/4|0),pierce:L/5|0}),info:s=>`${big(s.dmg)} damage, ${s.n} bolt${s.n>1?'s':''}`},
  halo:{name:'Moth Halo',icon:SP.orb,desc:'Glowing moths circle you and burn what they touch.',
    st:L=>({dmg:wd(7.5,L),n:2+(L/3|0),rad:34+Math.min(L,30)}),info:s=>`${big(s.dmg)} damage, ${s.n} moths`},
  scythe:{name:'Reed Scythe',icon:SP.scytheI,desc:'Sweeps a wide arc the way you are facing. Knocks foes back.',
    st:L=>({dmg:wd(17,L),cd:1.2,rad:42+1.5*Math.min(L,30),both:L>=4}),info:s=>`${big(s.dmg)} damage${s.both?', both sides':''}`},
  flare:{name:'Lantern Flare',icon:SP.flareI,desc:'The lantern bursts, scorching everything nearby.',
    st:L=>({dmg:wd(14,L),cd:2.6,rad:52+2.5*Math.min(L,30)}),info:s=>`${big(s.dmg)} damage, ${Math.round(s.rad)} reach`},
  glaive:{name:'Heron Glaive',icon:SP.glaive[0],desc:'A thrown blade that cuts through everything and returns.',
    st:L=>({dmg:wd(12.5,L),cd:1.6,n:1+(L/5|0)}),info:s=>`${big(s.dmg)} damage, ${s.n} blade${s.n>1?'s':''}`},
  storm:{name:'Storm Call',icon:SP.stormI,desc:'Lightning strikes random foes in sight.',
    st:L=>({dmg:wd(22,L),cd:1.5,n:1+(L/3|0),rad:15+.5*Math.min(L,30)}),info:s=>`${big(s.dmg)} damage, ${s.n} strike${s.n>1?'s':''}`},
  flask:{name:'Bogfire Flask',icon:SP.flask,desc:'Lobs flasks that leave burning pools.',
    st:L=>({dmg:wd(5.8,L),cd:2.5,n:1+(L/4|0),rad:24+Math.min(L,30)}),info:s=>`${big(s.dmg)} per tick, ${s.n} pool${s.n>1?'s':''}`},
  fly:{name:'Firefly Swarm',icon:SP.fly,desc:'Fireflies that hunt down their targets.',
    st:L=>({dmg:wd(8.4,L),cd:1.3,n:2+(L/3|0),pierce:L/6|0}),info:s=>`${big(s.dmg)} damage, ${s.n} flies`},
};
const pct=x=>'+'+Math.round(x*100)+'%';
const xs=v=>'x'+(v>=100?fmt(v):v.toFixed(2));
const PASSIVES={
  might:{name:'Whetstone',cat:'Power',icon:charmI('might'),desc:'Damage x1.06 per level.',val:L=>xs(Math.pow(1.06,L))+' damage'},
  rot:{name:'Marsh Rot',cat:'Curse',icon:charmI('rot'),desc:'Enemies take x1.05 damage per level.',val:L=>xs(Math.pow(1.05,L))+' damage taken by enemies'},
  haste:{name:'Quick Wick',cat:'Tempo',icon:charmI('haste'),desc:'Attack rate x1.045 per level.',val:L=>xs(Math.pow(1.045,L))+' attack rate'},
  keen:{name:'Heron Eye',cat:'Precision',icon:charmI('keen'),desc:'+5% chance to crit. Crits start at double damage. Past 100%, the extra becomes crit damage.',val:L=>L>19?'100% crit chance, +'+(5*(L-19))+'% crit damage':(5+5*L)+'% crit chance'},
  barb:{name:'Barbed Tip',cat:'Precision',icon:charmI('barb'),desc:'Crit damage x1.08 per level.',val:L=>xs(2*Math.pow(1.08,L))+' crit damage'},
  reach:{name:'Wide Glow',cat:'Reach',icon:charmI('reach'),desc:'Areas and ranges +8%.',val:L=>pct(.08*L)+' area'},
  vigor:{name:'Marsh Bread',cat:'Body',icon:charmI('vigor'),desc:'Max health x1.12 per level.',val:L=>xs(Math.pow(1.12,L))+' max health'},
  mend:{name:'Leech Salve',cat:'Body',icon:charmI('mend'),desc:'Regenerate 0.4% of max health per second.',val:L=>(.4*L).toFixed(1)+'% health per second'},
  plate:{name:'Bark Plate',cat:'Guard',icon:charmI('plate'),desc:'Damage taken x0.93 per level.',val:L=>'-'+Math.round((1-Math.pow(.93,L))*100)+'% damage taken'},
  stride:{name:'Stilt Boots',cat:'Utility',icon:charmI('stride'),desc:'Move faster. Each pair helps a little less.',val:L=>pct(.3*Math.log(1+.25*L))+' speed'},
  lure:{name:'Moth Lure',cat:'Utility',icon:charmI('lure'),desc:'Pick things up from 25% farther away.',val:L=>pct(.25*L)+' pickup range'},
  wisdom:{name:'Old Map',cat:'Utility',icon:charmI('wisdom'),desc:'Gain 11% more experience.',val:L=>pct(.11*L)+' experience'},
  greed:{name:'Coin Purse',cat:'Utility',icon:charmI('greed'),desc:'Find 15% more gold.',val:L=>pct(.15*L)+' gold'},
  candle:{name:'Black Candle',cat:'Dread',icon:SP.candleI,desc:'Raises Dread by 1. Enemies get tougher and more numerous; you find more gold and experience.',val:L=>'+'+L+' Dread',fixed:true},
  volley:{name:'Second Hand',cat:'Volley',icon:charmI('volley'),desc:'Every weapon throws one more projectile. Stops at 5.',val:L=>'+'+L+' projectiles',max:5,fixed:true},
};
const MAXOFF=4;
const RAR={1:'Common',2:'Rare',3:'Epic',5:'Legendary',8:'Mythic'},PRICE={1:20,2:45,3:80,5:150,8:260},RN=[1,2,3,5,8];
const ITEMS={tonic:{name:'Marsh Tonic',icon:SP.heart,desc:'Restores half your health.'}};
const MERCH={
  peddler:{name:'Marsh Peddler',line:'A bit of everything, mostly ordinary.',w:[62,28,8,2,0],pm:1,col:['#9a7a3a','#6e5526']},
  smith:{name:'Reed Smith',line:'Weapons only. Sharper than they look.',w:[45,35,15,4.95,.05],pm:1.2,f:c=>c.t==='w',col:['#7a6650','#54452f']},
  herbal:{name:'Herbalist',line:'Tonics and charms, freshly picked.',w:[45,35,15,4.95,.05],pm:1,f:c=>c.t==='p',tonic:true,col:['#4f9a6a','#2f6a44']},
  collector:{name:'The Collector',line:'Only the rare things. Priced to match.',w:[0,0,65,34.5,.5],pm:1.4,col:['#8a5fb5','#5a3a80']},
  broker:{name:'Bone Broker',line:'Picked from what the Maw swallowed. Mythic, every one.',w:[0,0,0,0,100],pm:.5,col:['#c23a5a','#7a1e36'],once:true},
};
for(const k in MERCH)MERCH[k].spr=merchSpr(MERCH[k].col[0],MERCH[k].col[1]);
const dreadFx=d=>d?'Enemies '+xs(Math.pow(1.2,d))+' health, '+xs(Math.pow(1.1,d))+' damage, '+xs(Math.pow(1.08,d))+' numbers. You find '+xs(Math.pow(1.15,d))+' gold and '+xs(Math.pow(1.07,d))+' experience.':'The marsh as intended. Each level multiplies enemy strength and your rewards.';
let HA=.26,HB=.03,GD=1.1,WK=.16;
/* the wall: past minute 8 everything ramps far faster than any build should; elites and bosses take it in full */
const wall=m=>Math.exp(Math.min(600,WK*Math.pow(Math.max(0,m-8),2)));
const ET={
  mud:{spr:SP.mud,hp:6,spd:26,dmg:5,xp:1,r:5,from:0,w:10},
  gnat:{spr:SP.gnat,hp:4,spd:52,dmg:4,xp:1,r:4,from:.5,w:6},
  husk:{spr:SP.husk,hp:18,spd:21,dmg:8,xp:2,r:5,from:1.2,w:8},
  toad:{spr:SP.toad,hp:14,spd:24,dmg:7,xp:3,r:5,from:2.5,w:3},
  wisp:{spr:SP.wisp,hp:10,spd:34,dmg:6,xp:3,r:4,from:3,w:3},
  bloat:{spr:SP.bloat,hp:12,spd:46,dmg:15,xp:3,r:5,from:4,w:4},
  brute:{spr:SP.brute,hp:60,spd:17,dmg:14,xp:6,r:7,from:5,w:3},
  frog:{spr:SP.frog,hp:22,spd:30,dmg:10,xp:4,r:5,from:6,w:4},
  skit:{spr:SP.skit,hp:14,spd:40,dmg:9,xp:3,r:5,from:7,w:4},
  eel:{spr:SP.eel,hp:20,spd:48,dmg:7,xp:4,r:5,from:8,w:3},
  brood:{spr:SP.brood,hp:110,spd:13,dmg:12,xp:12,r:7,from:9.5,w:1.5},
  gazer:{spr:SP.gazer,hp:30,spd:26,dmg:14,xp:6,r:5,from:11,w:2},
  maw:{spr:SP.maw,hp:320,spd:24,dmg:22,xp:60,r:17,from:1e9,w:0},
};
/* four difficulty tints of every enemy; hueSpr() lives in art.js and repaints the sprite with a shifted palette */
for(const k in ET){const sp=ET[k].spr;ET[k].tiers=[0,1,2,3].map(deg=>{const a=sp.map(s=>hueSpr(s,deg));a.cyc=sp.cyc;a.fps=sp.fps;return a;});}
/* ---------- game state ---------- */
let G=null,state='title',FAST=false;
const keys={};const joy={x:0,y:0,on:false,ox:0,oy:0,id:-1};
function newGame(){
  const h=HEROES[META.hero]||HEROES[0];
  G={t:0,hero:META.hero,p:{x:0,y:0,hp:100,mhp:100,inv:0,face:0,left:false,walk:0,r:4,xp:0,lv:1},
    en:[],pr:[],eb:[],pk:[],pud:[],fx:[],pt:[],dn:[],hz:[],
    wp:[{id:h.w,lv:1,t:0,ang:0}],pas:{},kills:0,gold:0,pending:0,rerolls:3,
    dread:META.dread|0,lm:placeLandmarks(),met:{mud:1},freeze:0,spawnAcc:0,nextElite:40,nextBoss:180,nextSwarm:75,nextTier:240,bosses:0,shake:0,dealt:{},grid:new Map(),saveT:0,gemCount:0};
  G.soft=META.runs.length<2; // a player's first two runs: foes hit 25% softer and the first boss is gentler (decided by saved run history only)
  recalc();G.p.hp=G.p.mhp;
  if(window.LFC)LFC.newGame();
}
function placeLandmarks(){
  const lm=[],kinds=['peddler','peddler','smith','herbal','collector',['peddler','smith','herbal'][R()*3|0],'well','well','well'];
  const ok=(x,y)=>Math.hypot(x,y)>280&&lm.every(o=>Math.hypot(o.x-x,o.y-y)>360);
  for(const k of kinds){let x,y,t=0;do{x=rnd(-B+120,B-120);y=rnd(-B+120,B-120);}while(!ok(x,y)&&++t<300);
    lm.push(k==='well'?{k:'well',x:x,y:y,ready:0}:{k:'merchant',kind:k,x:x,y:y,stock:null,restock:0,away:true});}
  return lm;
}
const lv=id=>G.pas[id]|0;
function recalc(){
  const p=G.p,h=HEROES[G.hero],hr=p.lv/5|0; // hr: the bearer's own gift grows a step every 5 levels
  p.might=Math.pow(1.06,lv('might'))*((h.might||1)+(h.grow==='damage'?.05*hr:0));p.rot=Math.pow(1.05,lv('rot'));
  p.cdMul=1/Math.pow(1.045,lv('haste'))*(h.cd||1)*(h.grow==='tempo'?Math.pow(.97,hr):1);
  p.area=1+.08*lv('reach');
  const mh=Math.round((100+(h.hp||0)+(h.grow==='health'?25*hr:0))*Math.pow(1.12,lv('vigor')));if(mh>p.mhp)p.hp+=mh-p.mhp;p.mhp=mh;
  p.regen=p.mhp*.004*lv('mend');
  p.spd=62*(1+.3*Math.log(1+.25*lv('stride')))*((h.spd||1)+(h.grow==='speed'?.02*Math.min(hr,24):0));
  p.pick=38*(1+.25*lv('lure'))*(h.grow==='speed'?1+.08*hr:1);
  p.armor=Math.pow(.93,lv('plate'));
  {const c=.05+.05*lv('keen');p.crit=Math.min(1,c);p.critMul=2*Math.pow(1.08,lv('barb'))*(1+Math.max(0,c-1));}
  p.dread=G.dread+lv('candle');
  p.xpMul=(1+.11*lv('wisdom'))*Math.pow(1.07,p.dread);
  p.goldMul=(1+.15*lv('greed'))*Math.pow(1.15,p.dread);
  p.amount=lv('volley');
  if(window.LFC)LFC.recalc(p);
  if(G.hr===undefined)G.hr=hr;else if(hr>G.hr){G.hr=hr;toast(h.name+' grows stronger: '+(h.grow==='damage'?'+'+Math.round(((h.might||1)+.05*hr-1)*100)+'% damage':h.grow==='health'?'+'+(40+25*hr)+' health':h.grow==='speed'?'+'+Math.round((.12+.02*Math.min(hr,24))*100)+'% speed, +'+8*hr+'% pickup range':Math.round((1/(.88*Math.pow(.97,hr))-1)*100)+'% faster attacks'));}
}
const need=l=>Math.max(1,Math.floor((5+l*4+Math.pow(l,1.9)*.5)*.85));
const viewR=()=>Math.hypot(W,H)/2;

/* ---------- spatial grid ---------- */
const CELL=32;
function gridBuild(){const g=G.grid;g.clear();for(const e of G.en){const k=(Math.floor(e.x/CELL)*73856093)^(Math.floor(e.y/CELL)*19349663);let a=g.get(k);if(!a){a=[];g.set(k,a);}a.push(e);}}
function gridQ(x,y,r,cb){const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
  for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){const a=G.grid.get((cx*73856093)^(cy*19349663));if(a)for(let i=0;i<a.length;i++){const e=a[i];if(e.dead)continue;const dx=e.x-x,dy=e.y-y,rr=r+e.r;if(dx*dx+dy*dy<rr*rr)cb(e);}}}
function nearest(k,maxD){const p=G.p,md=maxD*maxD,a=[];for(const e of G.en){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,d=dx*dx+dy*dy;if(d<md){e._d=d;a.push(e);}}a.sort((u,v)=>u._d-v._d);if(a.length>k)a.length=k;return a;}

/* ---------- combat helpers ---------- */
function num(x,y,v,ci){if(FAST||(ci<2&&META.fx<.05))return null;const p=G.p,a=G.dn,cap=clamp(W*H/3000|0,12,32)*(ci<2?META.fx:1);
  if(a.length>(ci?cap*1.5:cap)||Math.abs(x-p.x)>W/2+8||Math.abs(y-p.y)>H/2+8)return null;
  x+=rnd(-2,2);for(let k=0;k<2;k++)for(let i=a.length-1;i>=0;i--){const o=a[i];if(Math.abs(o.y-y)<7&&Math.abs(o.x-x)<o.s.length*2+6){y=o.y-7;break;}}
  const n={x:x,y:y,v:v,s:fmt(v),ci:ci,life:.6,t0:G.t};a.push(n);return n;}
function puff(x,y,col,n){if(FAST)return;n=Math.round(n*META.fx);for(let i=0;i<n&&G.pt.length<300;i++)G.pt.push({x:x,y:y,vx:rnd(-40,40),vy:rnd(-50,10),life:rnd(.2,.45),col:col});}
function hurt(e,dmg,src,kb){
  if(e.dead)return;const p=G.p;let d=dmg*p.might*p.rot,ci=0;
  if(R()<p.crit){d*=p.critMul;ci=1;}
  if(window.LFC)d=LFC.hurt(e,d,ci,src);
  if(!(d<1e300))d=d>0?1e300:1;if(e.boss&&d>e.mhp*.25)d=e.mhp*.25; // guards: never a non-finite hit, and no single hit takes more than a quarter of a boss
  d=Math.max(1,Math.round(d));e.hp-=d;e.flash=.1;G.dealt[src]=(G.dealt[src]||0)+d;
  {const n=e.dn;if(n&&!n.dead&&G.t-n.t0<.45){n.v+=d;n.s=fmt(n.v);if(ci)n.ci=1;n.life=.6;n.y=e.y-e.r-6;}else e.dn=num(e.x,e.y-e.r-6,d,ci);}
  if(kb&&!e.boss){const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;e.kx+=dx/l*kb;e.ky+=dy/l*kb;}
  if(e.hp<=0)kill(e);else sfx(ci?'crit':'hit');
}
function drop(k,x,y,v){x=clamp(x,-B+8,B-8);y=clamp(y,-B+8,B-8);G.pk.push({k:k,x:x,y:y,v:v||0,pull:false,dead:false});}
function kill(e){
  const p_=G.p;e.dead=true;G.kills++;sfx('kill');puff(e.x,e.y,'#d4e3cf',e.elite||e.boss?14:4);
  if(window.LFC)LFC.onKill(e);
  if(e.boss){G.holdT=G.t+2.5;p_.inv=Math.max(p_.inv,2.5);if(!G.en.some(o=>o.boss&&!o.dead&&o!==e)){G.eb.length=0;if(G.c)for(const o of G.c.tl)o.dead=true;}} /* the kill plays out: no popups, no hits for 2.5 s */
  if(e.boss&&!(G.flood>0)){G.flood=5;G.floodN=(G.floodN||0)+1;G.floodT=G.t+3;toast('The marsh boils over');sfx('boss');}
  if(G.gemCount>260){for(let i=0;i<8;i++){const g=G.pk[R()*G.pk.length|0];if(g&&g.k==='gem'&&!g.dead){g.v+=e.xp;break;}}}
  else{drop('gem',e.x,e.y,e.xp);G.gemCount++;}
  if(e.boss){const cv_=10*(1+.25*G.t/60);for(let i=0;i<10;i++)drop('coin',e.x+rnd(-20,20),e.y+rnd(-20,20),cv_);sfx('bossdie');G.freeze=.18;G.shake=.4;G.fx.push({k:'ring',x:e.x,y:e.y,r:70,life:.5,max:.5,col:'#fff3c4'});
    const l={k:'merchant',kind:'broker',x:clamp(e.x,-B+20,B-20),y:clamp(e.y,-B+20,B-20),stock:null,restock:0,away:true,seen:true};G.lm.push(l);toast('A Bone Broker sets up where it fell');return;}
  if(e.elite){const ev=2*(1+.25*G.t/60);for(let i=0;i<5;i++)drop('coin',e.x+rnd(-10,10),e.y+rnd(-10,10),ev);G.fx.push({k:'ring',x:e.x,y:e.y,r:30,life:.3,max:.3,col:'#f4b740'});return;}
  const r=R();
  if(r<.05)drop('coin',e.x+4,e.y,1);
  else if(r<.056)item('heart',e);
  else if(r<.056+(G.t<180?.003:.0025))item('magnet',e); // magnets are 20% more common in the first three minutes
  else if(r<.058+(G.t<180?.003:.0025))item('bomb',e);
}
/* hearts, magnets and bombs thin out after the third minute: kills come far faster late, so the chance per kill falls
   and each kind also has a growing wait between drops. Late in a run an item is something to save, not to trip over. */
function item(k,e){
  const m=G.t/60;
  if(m>3){if(R()>1/(1+(m-3)*.35))return;const dt_=G.dropT||(G.dropT={});if(G.t<(dt_[k]||0))return;dt_[k]=G.t+Math.min(k==='bomb'?45:25,(m-3)*(k==='bomb'?3:1.6));}
  drop(k,e.x,e.y);
}
function hitPlayer(d){
  const p=G.p;if(p.inv>0)return;d=Math.max(1,Math.round(d*p.armor));if(window.__god)d=0;if(window.LFC)d=LFC.hit(d);p.hp-=d;p.inv=.5;G.shake=.2;sfx('hurt');num(p.x,p.y-14,d,2);
  if(p.hp<=0){p.hp=0;die();}
}

/* ---------- spawning ---------- */
function mkEnemy(type,x,y,mods){
  const d=ET[type],m=G.t/60,D=G.p.dread||0,W=wall(m),hpMul=1.3*Math.exp(HA*m+HB*m*m)*Math.pow(1.2,D)*Math.sqrt(W)*early(m,.65),tier=Math.min(m/4|0,3);
  const e={type:type,d:d,x:x,y:y,hp:d.hp*hpMul,spd:d.spd*Math.min(1.5,1+.012*m)*rnd(.9,1.1),dmg:d.dmg*Math.pow(1.1,D),r:d.r,xp:d.xp*(1+.08*m),
    flash:0,kx:0,ky:0,ph:R()*10,sc:1,fr:d.tiers[tier],elite:false,boss:false,dead:false,hT:-9,pT:-9,st:0,tm:rnd(1,3),dx:0,dy:0,air:0,dir:R()<.5?1:-1};
  if(mods)Object.assign(e,mods);
  if(e.elite||e.boss){e.hp*=Math.sqrt(W);e.spd*=Math.min(1.5,1+.04*Math.max(0,m-8));}
  if(e.elite){e.hp=Math.max(e.hp*8,240*hpMul*Math.sqrt(W)*(1+.6*G.bosses));e.sc=2;e.r*=1.8;e.xp*=25;e.dmg*=1.8;}
  if(e.boss&&!G.bosses){e.hp*=.6;e.dmg*=.7;if(G.soft){e.hp*=.8;e.soft=1;}} // the first boss of a run is gentler, so new players get past it; in a first or second run more so
  if(e.boss){e.hp*=3*(1+.6*G.bosses);e.sc=3;e.sa=0;e.sT=0;e.vl=0;e.tm=2;}
  e.mhp=e.hp;G.en.push(e);return e;
}
function ringPos(){const a=R()*TAU,r=viewR()+24;return[G.p.x+Math.cos(a)*r,G.p.y+Math.sin(a)*r];}
function pickType(){const m=G.t/60;let tot=0;const c=[];for(const k in ET){const d=ET[k];if(m>=d.from&&d.w){const w=d.w*Math.min(1,.25+(m-d.from)/2);tot+=w;c.push([k,w]);}}
  let r=R()*tot;for(const[k,w]of c){r-=w;if(r<=0)return k;}return'mud';}
function spawner(dt){
  if(G.flood>0&&G.t>=G.floodT){ // after the first boss falls: five rings of weak, gem-rich enemies
    G.flood--;G.floodT=G.t+2.5;const n=Math.min(90,36+12*G.floodN),a0=R()*TAU,r=viewR()+12+G.flood*6;for(let i=0;i<n;i++){const e=mkEnemy(G.floodN>1?pickType():R()<.5?'mud':'gnat',G.p.x+Math.cos(a0+i/n*TAU)*r,G.p.y+Math.sin(a0+i/n*TAU)*r);e.hp*=.4;e.mhp=e.hp;e.xp*=3;}}
  const m=G.t/60,rate=Math.min(110,(1.6+m*2.2+.06*m*m)*1.1*Math.pow(1.08,G.p.dread||0)),cap=Math.min(650,70+m*30);
  G.spawnAcc+=dt*rate;
  while(G.spawnAcc>=1){G.spawnAcc-=1;if(G.en.length<cap){const[x,y]=ringPos(),ty=pickType();if(!G.met[ty]){G.met[ty]=1;if(INTRO[ty])toast(INTRO[ty]);}mkEnemy(ty,x,y);}}
  if(G.t>=G.nextElite){G.nextElite+=Math.max(15,40-m);const[x,y]=ringPos();mkEnemy(pickType(),x,y,{elite:true});}
  if(G.t>=G.nextSwarm){G.nextSwarm+=75;const n=Math.min(44,16+2*m|0),a0=R()*TAU,r=viewR()+16,t=m>3&&R()<.5?'gnat':'mud';
    for(let i=0;i<n;i++)mkEnemy(m<1.5?'mud':t,G.p.x+Math.cos(a0+i/n*TAU)*r,G.p.y+Math.sin(a0+i/n*TAU)*r);toast('A swarm closes in');}
  if(G.t>=G.nextBoss){G.nextBoss+=180;if(window.LFC&&LFC.boss())return;for(let i=0;i<=(m/9|0);i++){const[x,y]=ringPos();mkEnemy('maw',x,y,{boss:true});}G.bosses++;toast('The Bog Maw rises');sfx('boss');}
}

/* ---------- weapons ---------- */
function shoot(o){o.hit=new Set();o.dead=false;o.t=0;G.pr.push(o);return o;}
const FIRE={
  bolt(w,s,p){const n=s.n+p.amount,ts=nearest(Math.min(n,6),viewR());if(!ts.length)return false;
    for(let i=0;i<n;i++){const t=ts[i%ts.length],k=i/ts.length|0,a=Math.atan2(t.y-p.y,t.x-p.x)+(k?((k+1>>1)*.14*(k%2?1:-1)):0);
      shoot({k:'bolt',x:p.x,y:p.y,vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:3,dmg:s.dmg,pierce:s.pierce,life:1.4,src:'bolt'});}sfx('shoot');return true;},
  scythe(w,s,p){const rad=s.rad*p.area,dirs=s.both?[p.face,p.face+Math.PI]:[p.face];let any=false;
    for(const a of dirs){G.fx.push({k:'swipe',a:a,r:rad,life:.18});
      gridQ(p.x,p.y,rad,e=>{let da=Math.atan2(e.y-p.y,e.x-p.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<1.15||Math.hypot(e.x-p.x,e.y-p.y)<12){hurt(e,s.dmg,'scythe',110);any=true;}});}
    return true;},
  flare(w,s,p){const rad=s.rad*p.area;G.fx.push({k:'ring',x:p.x,y:p.y,r:rad,life:.28,max:.28,col:'#f4b740'});gridQ(p.x,p.y,rad,e=>hurt(e,s.dmg,'flare',40));sfx('zap');return true;},
  glaive(w,s,p){const n=s.n+p.amount,ts=nearest(3,viewR()*.8);const base=ts.length?Math.atan2(ts[0].y-p.y,ts[0].x-p.x):p.face;
    for(let i=0;i<n;i++){const a=base+(i-(n-1)/2)*.45;shoot({k:'glaive',x:p.x,y:p.y,vx:Math.cos(a)*210,vy:Math.sin(a)*210,r:6*Math.sqrt(p.area),dmg:s.dmg,pierce:1e9,life:3,src:'glaive',back:false});}return true;},
  storm(w,s,p){const n=s.n+p.amount,c=[];for(const e of G.en)if(!e.dead&&Math.abs(e.x-p.x)<W/2&&Math.abs(e.y-p.y)<H/2)c.push(e);if(!c.length)return false;
    const rad=s.rad*p.area;for(let i=0;i<n;i++){const t=c[R()*c.length|0],x=t.x,y=t.y,z=[];for(let j=0;j<24;j++)z.push(rnd(-3,3));
      G.fx.push({k:'bolt',x:x,y:y,z:z,life:.16});G.fx.push({k:'ring',x:x,y:y,r:rad,life:.18,max:.18,col:'#7fd6e8'});gridQ(x,y,rad,e=>hurt(e,s.dmg,'storm',0));}sfx('zap');return true;},
  flask(w,s,p){const n=s.n+p.amount,c=nearest(12,viewR()*.75);
    for(let i=0;i<n;i++){let tx,ty;if(c.length){const t=c[R()*c.length|0];tx=t.x;ty=t.y;}else{const a=R()*TAU;tx=p.x+Math.cos(a)*50;ty=p.y+Math.sin(a)*50;}
      G.pr.push({k:'flask',x:p.x,y:p.y,sx:p.x,sy:p.y,tx:tx,ty:ty,t:0,dmg:s.dmg,rad:s.rad*p.area,dead:false});}return true;},
  fly(w,s,p){const n=s.n+p.amount,ts=nearest(8,viewR());if(!ts.length)return false;
    for(let i=0;i<n;i++){const a=R()*TAU;shoot({k:'fly',x:p.x,y:p.y,vx:Math.cos(a)*120,vy:Math.sin(a)*120,r:3,dmg:s.dmg,pierce:s.pierce,life:3.2,src:'fly',tg:ts[R()*ts.length|0]});}return true;},
};
function weapons(dt){
  const p=G.p;
  for(const w of G.wp){const s=WEAPONS[w.id].st(w.lv);
    if(w.id==='halo'){w.ang+=dt*2.7;const n=s.n+p.amount,vis=Math.min(10,n),iv=Math.max(.1,.45*p.cdMul),dm=s.dmg*n/vis*(iv/(.45*p.cdMul)),rad=s.rad*p.area;w.vis=vis;w.rad=rad;
      for(let i=0;i<vis;i++){const a=w.ang+i/vis*TAU,x=p.x+Math.cos(a)*rad,y=p.y+Math.sin(a)*rad;gridQ(x,y,6,e=>{if(G.t-e.hT>iv){e.hT=G.t;hurt(e,dm,'halo',30);}});}
      continue;}
    w.t-=dt;if(w.t<=0){let cd=s.cd*p.cdMul;if(cd<.1){s.dmg*=.1/cd;cd=.1;}w.t=FIRE[w.id](w,s,p)?cd:.15;}
  }
}
function projectiles(dt){
  const p=G.p;
  for(const o of G.pr){
    o.t+=dt;
    if(o.k==='flask'){const u=o.t/.5;if(u>=1){o.dead=true;let z=null;for(let i=G.pud.length-1;i>=0&&i>=G.pud.length-40;i--){const q=G.pud[i];if(q.life>2.6&&Math.abs(q.r-o.rad)<1&&Math.hypot(q.x-o.tx,q.y-o.ty)<o.rad*.3){z=q;break;}}if(z)z.dmg+=o.dmg;else G.pud.push({x:o.tx,y:o.ty,r:o.rad,life:3,tick:0,dmg:o.dmg});}else{o.x=o.sx+(o.tx-o.sx)*u;o.y=o.sy+(o.ty-o.sy)*u;}continue;}
    if(o.k==='glaive'){if(o.t>.32){if(!o.back){o.back=true;o.hit.clear();}const dx=p.x-o.x,dy=p.y-o.y,l=Math.hypot(dx,dy)||1;o.vx+=dx/l*900*dt;o.vy+=dy/l*900*dt;const sp=Math.hypot(o.vx,o.vy);if(sp>260){o.vx*=260/sp;o.vy*=260/sp;}if(l<10&&o.t>.5)o.dead=true;}
      else{o.vx*=1-2.2*dt;o.vy*=1-2.2*dt;}}
    if(o.k==='fly'){if(!o.tg||o.tg.dead){const ts=nearest(4,viewR());o.tg=ts[R()*ts.length|0];}
      if(o.tg){const dx=o.tg.x-o.x,dy=o.tg.y-o.y,l=Math.hypot(dx,dy)||1;o.vx+=(dx/l*150-o.vx)*Math.min(1,6*dt);o.vy+=(dy/l*150-o.vy)*Math.min(1,6*dt);}}
    o.x+=o.vx*dt;o.y+=o.vy*dt;o.life-=dt;if(o.life<=0)o.dead=true;
    if(o.dead)continue;
    gridQ(o.x,o.y,o.r,e=>{if(o.dead||o.hit.has(e))return;o.hit.add(e);hurt(e,o.dmg,o.src,o.k==='glaive'?20:35);if(o.pierce--<=0)o.dead=true;});
  }
  for(const z of G.pud){z.life-=dt;z.tick-=dt;if(z.tick<=0){z.tick=.4;gridQ(z.x,z.y,z.r,e=>hurt(e,z.dmg,'flask',0));}if(z.life<=0)z.dead=true;}
}

/* ---------- enemies ---------- */
const INTRO={gnat:'Gnats: fast and erratic',husk:'Husks: slow but tough',toad:'Toads: they lob poison pools',wisp:'Wisps: they keep back and shoot',bloat:'Bloats: they explode next to you',
  brute:'Brutes: heavy hitters',frog:'Frogs: they leap and slam',skit:'Skitters: they wind up and dash',eel:'Eels: they circle and fire spreads',brood:'Broods: they spawn gnats',gazer:'Gazers: watch for the aim line'};
/* a gentle opening: enemies start at 65% health and 70% damage and reach full strength at minute 3 */
function early(m,lo){return m>=3?1:lo+(1-lo)*m/3;}
const dmgNow=()=>1.24*Math.pow(GD,G.t/60)*Math.pow(wall(G.t/60),.25)*early(G.t/60,.7)*(G.soft?.75:1);
function enemies(dt){
  const p=G.p,m=G.t/60,dmgMul=dmgNow(),far=viewR()*1.7,born=[];
  for(const e of G.en){
    if(e.dead)continue;
    let dx=p.x-e.x,dy=p.y-e.y;const dist=Math.hypot(dx,dy)||1;dx/=dist;dy/=dist;const ux=dx,uy=dy,T=e.type;
    if(dist>far&&!e.boss){const[x,y]=ringPos();e.x=x;e.y=y;e.st=0;e.air=0;continue;}
    let sp=e.spd;
    if(e.cai)sp=LFC.ai(e,dt,dist,ux,uy,dmgMul);else
    if(T==='gnat'){const s=Math.sin(G.t*5+e.ph)*.8;dx+=-uy*s;dy+=ux*s;}
    else if(T==='wisp'){e.tm-=dt;if(dist<95){sp=dist<60?-sp*.6:0;if(e.tm<=0){e.tm=2.6;G.eb.push({x:e.x,y:e.y,vx:ux*55,vy:uy*55,r:3,dmg:e.dmg*dmgMul,life:5,dead:false});}}}
    else if(T==='skit'){e.tm-=dt;
      if(e.st===0){if(dist<115&&e.tm<=0){e.st=1;e.tm=.45;}}
      else if(e.st===1){sp=0;e.flash=.05;if(e.tm<=0){e.st=2;e.tm=.55;e.dx=ux;e.dy=uy;}}
      else{dx=e.dx;dy=e.dy;sp=200;if(e.tm<=0){e.st=0;e.tm=1.3;}}}
    else if(T==='toad'){e.tm-=dt;if(dist<130){sp=dist<70?-sp*.5:sp*.2;if(e.tm<=0){e.tm=3.2;G.hz.push({x:p.x,y:p.y,sx:e.x,sy:e.y,r:15,t:0,fly:.9,life:3.5,dmg:e.dmg*dmgMul,dead:false});}}}
    else if(T==='bloat'){if(e.st===0){if(dist<24){e.st=1;e.tm=.6;}}
      else{sp=0;e.flash=.05;e.tm-=dt;if(e.tm<=0){e.dead=true;G.fx.push({k:'ring',x:e.x,y:e.y,r:32,life:.3,max:.3,col:'#e2553e'});puff(e.x,e.y,'#f4b740',10);sfx('boom');if(dist<32+p.r)hitPlayer(e.dmg*dmgMul);continue;}}}
    else if(T==='eel'){e.tm-=dt;const rad=dist>100?1:dist<70?-1:0;dx=ux*rad*.8-uy*e.dir;dy=uy*rad*.8+ux*e.dir;
      if(e.tm<=0&&dist<150){e.tm=2.4;const a0=Math.atan2(uy,ux);for(let i=-1;i<=1;i++){const a=a0+i*.3;G.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*70,vy:Math.sin(a)*70,r:3,dmg:e.dmg*dmgMul,life:4,dead:false});}}}
    else if(T==='brood'){e.tm-=dt;if(e.tm<=0&&dist<220){e.tm=4.5;if(G.en.length<680)for(let i=0;i<3;i++)born.push([e.x+rnd(-8,8),e.y+rnd(-8,8)]);e.flash=.15;}}
    else if(T==='frog'){e.tm-=dt;
      if(e.st===0){sp*=.4;if(e.tm<=0&&dist<150){e.st=1;e.tm=.55;e.sx=e.x;e.sy=e.y;const l=Math.min(dist,130);e.tx=e.x+ux*l;e.ty=e.y+uy*l;}}
      else{const u=clamp(1-e.tm/.55,0,1);sp=0;e.x=e.sx+(e.tx-e.sx)*u;e.y=e.sy+(e.ty-e.sy)*u;e.air=Math.sin(u*Math.PI)*18+.01;
        if(e.tm<=0){e.st=0;e.tm=rnd(1.4,2.2);e.air=0;G.fx.push({k:'ring',x:e.x,y:e.y,r:22,life:.22,max:.22,col:'#a8c83a'});if(Math.hypot(p.x-e.x,p.y-e.y)<22+p.r)hitPlayer(e.dmg*dmgMul);}}}
    else if(T==='gazer'){e.tm-=dt;
      if(e.st===0){if(dist<135){sp=0;if(e.tm<=0){e.st=1;e.tm=1;e.dx=ux;e.dy=uy;}}}
      else if(e.st===1){sp=0;if(e.tm<=0){e.st=2;e.tm=.25;sfx('zap');const px=p.x-e.x,py=p.y-e.y,al=px*e.dx+py*e.dy,pe=Math.abs(px*e.dy-py*e.dx);if(al>0&&al<230&&pe<5+p.r)hitPlayer(e.dmg*dmgMul*1.5);}}
      else{sp=0;if(e.tm<=0){e.st=0;e.tm=2.5;}}}
    else if(e.boss){const rage=e.hp<e.mhp*.5,bd=e.dmg*dmgMul*.4,cdm=Math.max(.6,1-.05*G.bosses),shot=(a,v)=>G.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:3,dmg:bd,life:6,dead:false});
      if(rage&&!e.rage){e.rage=1;e.flash=.3;toast('The Bog Maw is enraged');sfx('boss');}
      if(rage)sp*=1.35;e.tm-=dt*(rage?1.4:1);
      if(e.st===1){sp=0;e.flash=.05;e.dx=ux;e.dy=uy;if(e.tm<=0){e.st=2;e.tm=.7;}}
      else if(e.st===2){dx=e.dx;dy=e.dy;sp=230;if(e.tm<=0){e.st=0;e.tm=1.2*cdm;}}
      else if(e.st===3){sp*=.3;e.sa+=dt*4.5;e.sT-=dt;if(e.sT<=0){e.sT=.09;shot(e.sa,60);shot(e.sa+Math.PI,60);}if(e.tm<=0){e.st=0;e.tm=1.5*cdm;}}
      else if(e.st===4){sp*=.5;e.sT-=dt;if(e.sT<=0){e.sT=.35;e.vl--;const a0=Math.atan2(uy,ux);for(let i=-3;i<=3;i++)shot(a0+i*.16,85);if(e.vl<=0){e.st=0;e.tm=1.8*cdm;}}}
      else if(e.tm<=0){const k=R()*6|0;
        if(k===0){const n=12+2*Math.min(8,G.bosses),a0=R()*TAU;for(let i=0;i<n;i++)shot(a0+i/n*TAU,55);e.tm=2.2*cdm;}
        else if(k===1){e.st=4;e.vl=3;e.sT=0;e.tm=9;}
        else if(k===2&&dist<260){e.st=1;e.tm=.8;}
        else if(k===3){e.st=3;e.tm=2.4;e.sT=0;e.sa=R()*TAU;}
        else if(k===4){for(let i=0;i<5;i++){const a=i*TAU/4,rr=i?45:0;G.hz.push({x:p.x+Math.cos(a)*rr,y:p.y+Math.sin(a)*rr,sx:e.x,sy:e.y,r:20,t:0,fly:1,life:4,dmg:e.dmg*dmgMul*.5,dead:false});}e.tm=2.4*cdm;}
        else{if(G.en.length<680)for(let i=0;i<5;i++)born.push([e.x+rnd(-30,30),e.y+rnd(-30,30),pickType()]);e.flash=.2;e.tm=2.6*cdm;}}}
    e.x+=(dx*sp+e.kx)*dt;e.y+=(dy*sp+e.ky)*dt;
    const kd=Math.max(0,1-8*dt);e.kx*=kd;e.ky*=kd;
    if(e.flash>0)e.flash-=dt;
    if(dist<e.r+p.r+1&&!e.air)hitPlayer(e.dmg*dmgMul);
  }
  for(const b of born)mkEnemy(b[2]||'gnat',b[0],b[1]);
  // soft separation within cells
  for(const a of G.grid.values()){const n=Math.min(a.length,12);for(let i=0;i<n;i++){const u=a[i];for(let j=i+1;j<n;j++){const v=a[j],dx=v.x-u.x,dy=v.y-u.y,d2=dx*dx+dy*dy,rr=(u.r+v.r)*.9;
    if(d2<rr*rr&&d2>.01){const d=Math.sqrt(d2),f=(rr-d)/d*.5;if(!u.boss&&!u.air){u.x-=dx*f;u.y-=dy*f;}if(!v.boss&&!v.air){v.x+=dx*f;v.y+=dy*f;}}}}}
  for(const b of G.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.life<=0)b.dead=true;else if(Math.hypot(b.x-p.x,b.y-p.y)<b.r+p.r){b.dead=true;hitPlayer(b.dmg);}}
  for(const h of G.hz){h.t+=dt;if(h.t>h.fly+h.life)h.dead=true;else if(h.t>h.fly&&Math.hypot(h.x-p.x,h.y-p.y)<h.r+p.r)hitPlayer(h.dmg*.5);}
}

/* ---------- pickups ---------- */
function pickups(dt){
  const p=G.p,pr2=p.pick*p.pick;
  for(const g of G.pk){
    const dx=p.x-g.x,dy=p.y-g.y,d2=dx*dx+dy*dy;
    if(g.pull||d2<pr2){g.pull=true;const d=Math.sqrt(d2)||1,s=Math.max(160,p.spd*2.2);g.x+=dx/d*s*dt;g.y+=dy/d*s*dt;}
    if(d2<64){g.dead=true;
      if(g.k==='gem'){G.gemCount--;p.xp+=g.v*p.xpMul;sfx('gem');}
      else if(g.k==='coin'){const v=g.v*p.goldMul*1.15;G.gold+=v;G.earned=(G.earned||0)+v;sfx('coin');}
      else if(g.k==='heart'){p.hp=Math.min(p.mhp,p.hp+p.mhp*.25);sfx('heart');puff(p.x,p.y,'#e2553e',8);}
      else if(g.k==='magnet'){for(const o of G.pk)if(o.k==='gem'||o.k==='coin')o.pull=true;sfx('pick');}
      else if(g.k==='bomb'){G.fx.push({k:'ring',x:p.x,y:p.y,r:viewR(),life:.4,max:.4,col:'#fff3c4'});G.shake=.3;sfx('boom');
        for(const e of G.en)if(!e.dead&&Math.abs(e.x-p.x)<W/2+20&&Math.abs(e.y-p.y)<H/2+20){if(e.boss||e.elite){e.bombs=(e.bombs||0)+1;const d=Math.round(e.mhp*.15/Math.pow(2,e.bombs-1)); /* each further bomb on the same foe does half the last */e.hp-=d;e.flash=.1;G.dealt.bomb=(G.dealt.bomb||0)+d;if(e.hp<=0)kill(e);} /* a flat 15% of its health: no crits or relics on top, or a bomb ends any boss */else{G.dealt.bomb=(G.dealt.bomb||0)+Math.round(e.hp);kill(e);}}}
    }
  }
  while(p.xp>=need(p.lv)){p.xp-=need(p.lv);p.lv++;G.pending++;}
}

/* ---------- update ---------- */
function update(dt){
  const p=G.p;if(G.freeze>0){G.freeze-=dt;return;}G.t+=dt;
  let ix=(keys.r?1:0)-(keys.l?1:0)+joy.x,iy=(keys.d?1:0)-(keys.u?1:0)+joy.y;const il=Math.hypot(ix,iy);
  const diag=Math.abs(ix)>.3&&Math.abs(iy)>.3;if(diag&&!p.diag){p.x=Math.round(p.x);p.y=Math.round(p.y);}p.diag=diag;
  p.dashCd=(p.dashCd||0)-dt;
  if(p.dashT>0){p.dashT-=dt;p.x=clamp(p.x+p.ddx*300*dt,-B+6,B-6);p.y=clamp(p.y+p.ddy*300*dt,-B+6,B-6);p.walk+=dt*20;if(!FAST&&G.pt.length<300)G.pt.push({x:p.x,y:p.y+3,vx:0,vy:-10,life:.25,col:'#fff3c4'});}
  else if(il>.05){if(il>1){ix/=il;iy/=il;}p.x=clamp(p.x+ix*p.spd*dt,-B+6,B-6);p.y=clamp(p.y+iy*p.spd*dt,-B+6,B-6);p.face=Math.atan2(iy,ix);if(ix<-.1)p.left=true;else if(ix>.1)p.left=false;p.walk+=dt*9;}
  p.inv-=dt;if(p.regen)p.hp=Math.min(p.mhp,p.hp+p.regen*dt);
  if(G.t>=G.nextTier){G.nextTier+=240;toast('The marsh grows darker');}spawner(dt);gridBuild();enemies(dt);
  if(state!=='play')return;
  weapons(dt);projectiles(dt);pickups(dt);landmarks();if(state!=='play')return;
  if(window.LFC){LFC.update(dt);if(state!=='play')return;}
  for(const f of G.fx){f.life-=dt;if(f.life<=0)f.dead=true;}
  for(const q of G.pt){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=120*dt;q.life-=dt;if(q.life<=0)q.dead=true;}
  for(const n of G.dn){n.y-=22*dt;n.life-=dt;if(n.life<=0)n.dead=true;}
  if(G.shake>0)G.shake-=dt;
  for(const a of[G.en,G.pr,G.eb,G.pk,G.pud,G.fx,G.pt,G.dn,G.hz]){let j=0;for(let i=0;i<a.length;i++)if(!a[i].dead)a[j++]=a[i];a.length=j;}
  G.saveT+=dt;if(G.saveT>15){G.saveT=0;save();}
  if(state==='play'&&G.pending>0&&!(G.t<G.holdT)){if(META.auto)autoPick();else openLevel();}
}

/* dash: Space goes the way you are moving (or facing), a double click or double tap goes toward that point */
function dash(dx,dy){
  if(state!=='play'||!G)return;const p=G.p;if(p.dashCd>0||p.dashT>0)return;
  if(dx===undefined||!(Math.hypot(dx,dy)>1)){dx=(keys.r?1:0)-(keys.l?1:0)+joy.x;dy=(keys.d?1:0)-(keys.u?1:0)+joy.y;if(Math.hypot(dx,dy)<.05){dx=Math.cos(p.face);dy=Math.sin(p.face);}}
  const l=Math.hypot(dx,dy)||1;p.ddx=dx/l;p.ddy=dy/l;p.dashT=.16;p.dashMax=p.dashCd=2;if(dx<-.1)p.left=true;else if(dx>.1)p.left=false;
  p.inv=Math.max(p.inv,.3);sfx('dash');puff(p.x,p.y+3,'#fff3c4',6);
  if(window.LFC)LFC.dash(p);
}

/* ---------- draw ---------- */
/* Everything here is in art pixels: world units * Z (see the note at the top of art.js). ds(), ring(), disc() and wrect()
   take world units and convert; cx,cy are the world position of the top-left corner of the view. */
let drawT=0,lastWalk=0,ACT=[],ACTP=[],heroS=null,heroW=false;
function enemyFrame(e,T){
  if(e.cai)return LFC.frame(e,T);
  const fr=e.fr,c=fr.cyc||fr.length,ty=e.type;let i=((T*(fr.fps||5)+e.ph*3)|0)%c;
  if(fr.length>c){
    if(ty==='frog'){if(e.air)i=c;}
    else if(ty==='skit'){if(e.st===1)i=c;else if(e.st===2)i=c+1;}
    else if(ty==='bloat'){if(e.st===1)i=c+((T*12|0)&1);}
    else if(ty==='gazer'){if(e.st===1)i=c;else if(e.st===2)i=c+1;}
    else if(ty==='toad'){if(e.tm>2.9)i=c;}
    else if(ty==='maw'){if(e.st===1)i=c;else if(e.st>=2)i=c+1;}
  }
  return fr[i];
}
function bar(x,y,w,frac,col,hi){
  const px=Math.round(x*Z),py=Math.round(y*Z),pw=Math.round(w*Z),h=Math.max(2,Math.round(Z)),f=Math.max(0,Math.ceil(pw*frac));
  ctx.fillStyle=K;ctx.fillRect(px-1,py-1,pw+2,h+2);ctx.fillStyle='#2a1f1c';ctx.fillRect(px,py,pw,h);
  if(f>0){ctx.fillStyle=col;ctx.fillRect(px,py,f,h);ctx.fillStyle=hi;ctx.fillRect(px,py,f,Math.max(1,h>>1));}
}
function draw(){
  const p=G.p,T=G.t,now=performance.now(),rdt=state==='play'||state==='title'?Math.min(.05,(now-drawT)/1000)||0:0;drawT=now;
  /* safety net: if frames stay well below the pace of the quiet first seconds while at the densest settings,
     halve the density once (art pixels become 2x2 screen pixels). A new run on a fresh page starts dense again. */
  if(rdt>0&&Z>=3&&!lowQ&&state==='play'){if(T<12)baseDt+=(rdt-baseDt)*.05;else{slowF=Math.max(0,slowF+(rdt>Math.max(.024,baseDt*1.35)?1:-1));if(slowF>150){lowQ=true;resize();}}}
  let camX=Math.round(p.x*Z)-(CW>>1),camY=Math.round(p.y*Z)-(CH>>1);
  if(G.shake>0&&!REDUCED&&META.fx>.2){const k=Math.round(Z);camX+=((R()*5|0)-2)*k;camY+=((R()*5|0)-2)*k;}
  const cx=camX/Z,cy=camY/Z,vx1=cx+CW/Z,vy1=cy+CH/Z,FXv=META.fx,fa=.3+.7*FXv,hw=W/2,hh_=H/2;
  drawGround(camX,camY);
  ctx.setTransform(1,0,0,1,-camX,-camY);
  shimmer(cx,cy,vx1,vy1,T);
  // landmarks
  for(const l of G.lm){if(Math.abs(l.x-p.x)>hw+24||Math.abs(l.y-p.y)>hh_+24)continue;
    l.seen=true;
    if(l.k==='well'){const sh=shadowFor(Math.round(20*Z));ctx.drawImage(sh,Math.round(l.x*Z-sh.width/2),Math.round((l.y+6.5)*Z-sh.height/2));ds(T>=l.ready?SP.well.fr[REDUCED?0:(T*3|0)%3]:SP.wellDry,l.x,l.y);}
    else{const ms=MERCH[l.kind].spr,sh=shadowFor(Math.round(28*Z));ctx.drawImage(sh,Math.round(l.x*Z-sh.width/2),Math.round((l.y+11)*Z-sh.height/2));
      if(ms.length)ds(ms[(T*2|0)%ms.length],l.x,l.y);else ds(ms,l.x,l.y,p.x<l.x);
      ds(SP.coin.fr[REDUCED?0:(T*7|0)&3],l.x,l.y-(ms.length?17:12)+(REDUCED?0:Math.sin(T*3+l.x)*1.5));}}
  if(window.LFC)LFC.ground(cx,cy);   /* objective structures, warnings and whatever lies on the ground: under the actors */
  // poison: a marked target while the glob is in the air, then a pool
  for(const h of G.hz){
    if(Math.abs(h.x-p.x)>hw+h.r+30||Math.abs(h.y-p.y)>hh_+h.r+40)continue;
    if(h.t<h.fly){const u=h.t/h.fly;ctx.fillStyle='#7ac83a';ctx.globalAlpha=.1+.14*u;disc(h.x,h.y,h.r);ctx.globalAlpha=1;ctx.fillStyle='#d8ff8a';ring(h.x,h.y,h.r,1,8,REDUCED?0:T*.6);
      const gx=h.sx+(h.x-h.sx)*u,gy=h.sy+(h.y-h.sy)*u,sh=shadowFor(Math.round(6*Z));ctx.drawImage(sh,Math.round(gx*Z-sh.width/2),Math.round((gy+2)*Z));ds(h.kd?CSP.burr[(T*8|0)&1]:SP.glob,gx,gy-Math.sin(u*Math.PI)*22);}
    else{const al=Math.min(1,(h.fly+h.life-h.t)*2),rp=Math.round(h.r*Z),pc=poolFor(rp,h.kd?2:1);ctx.globalAlpha=al;ctx.drawImage(pc,Math.round(h.x*Z)-rp,Math.round(h.y*Z)-rp);
      const hx_=Math.round(h.x),hy_=Math.round(h.y);if(h.kd)for(let i=0;i<6;i++){const hh=hash(i*5+hx_,i*11+hy_),a=i/6*TAU+(hh%100)/100,rr=i?(.45+((hh>>>10)%30)/100)*h.r:0;ds(CSP.thorn[hh>>>20&1],h.x+Math.cos(a)*rr,h.y+Math.sin(a)*rr*.8-3,hh>>>21&1);}
      else for(let i=0;i<4;i++){const hh=hash(i*5+hx_,i*11+hy_),a=(hh%628)/100,rr=(.2+((hh>>>10)%50)/100)*h.r,fr=REDUCED?0:(T*1.6+i*.37)%1;ds(SP.bub[fr<.7?0:1],h.x+Math.cos(a)*rr,h.y+Math.sin(a)*rr-fr*3);}
      ctx.globalAlpha=1;}}
  // burning pools
  // burning pools, newest first; once they cover a few screens the older ones keep only their flames
  const pudMax=6+Math.round(34*FXv);let flames=Math.round(16+44*FXv),area=(.4+.8*FXv)*CW*CH;
  const NOFX=FXv<=.01; // the effects slider at zero hides every weapon visual: pools, orbs, shots, rings, lightning, sparks
  if(!NOFX)for(let zi=G.pud.length-1;zi>=Math.max(0,G.pud.length-pudMax);zi--){const z=G.pud[zi];if(Math.abs(z.x-p.x)>hw+z.r||Math.abs(z.y-p.y)>hh_+z.r)continue;
    const al=Math.min(1,z.life),rp=Math.round(z.r*Z),zx=Math.round(z.x),zy=Math.round(z.y);
    if(area>0){area-=4*rp*rp;ctx.globalAlpha=al*(.35+.65*FXv);ctx.drawImage(poolFor(rp,0),Math.round(z.x*Z)-rp,Math.round(z.y*Z)-rp);}
    ctx.globalAlpha=al*fa;
    const n=Math.min(flames,Math.round(clamp(z.r/9|0,3,6)*FXv));flames-=n;for(let i=0;i<n;i++){const h=hash(i*7+zx,i*13+zy),a=(h%628)/100,rr=Math.sqrt(((h>>>10)%100)/100)*(z.r-4);ds(SP.flame[REDUCED?0:((T*9+i*1.7)|0)&3],zx+Math.cos(a)*rr,zy+Math.sin(a)*rr-2);}
    ctx.globalAlpha=1;}
  // pickups
  for(const g of G.pk){if(Math.abs(g.x-p.x)>hw+8||Math.abs(g.y-p.y)>hh_+8)continue;
    if(g.k==='gem'){const q=REDUCED?0:((T*7+g.x*.37+g.y*.11)|0)&15;ds(SP.gem[g.v<4?0:g.v<20?1:2].fr[q<4?q:0],g.x,g.y);}
    else{const s=SP[g.k],b=REDUCED?0:Math.sin(T*4+g.x)*1.5;ds(s.fr?s.fr[REDUCED?0:(((T*8+g.x)|0)>>>0)%s.fr.length]:s,g.x,g.y+b);}}
  // actors, back to front; foes that died since the last frame burst into sparks
  for(const e of ACTP)if(e.dead&&e!==p&&e.fr&&FXv>.05)deathBurst(e,FXv);
  const list=ACTP;ACTP=ACT;ACT=list;list.length=0;
  for(const e of G.en)if(Math.abs(e.x-p.x)<hw+34&&Math.abs(e.y-p.y)<hh_+34)list.push(e);
  list.push(p);list.sort((a,b)=>a.y-b.y);
  const crowd=list.length>350;
  for(const e of list){if((crowd&&e!==p&&e.sc===1)||e.sc<.1)continue;const r=e===p?4.5:e.r,sh=shadowFor(Math.max(4,Math.round(r*2.2*Z))),fy=e===p?7.4:e.d.fy?e.d.fy*e.sc:e.d.spr[0].h*e.sc/2-1;ctx.drawImage(sh,Math.round(e.x*Z-sh.width/2),Math.round((e.y+fy)*Z-sh.height/2));}
  for(const e of list){
    if(e===p){const hs=HEROES[G.hero].spr,mv=p.walk!==lastWalk;let s;
      if(hs.walk)s=mv?hs.walk[(p.walk*1.15|0)%hs.walk.length]:hs.idle[REDUCED?0:(T*3|0)%13===0?3:[0,0,1,1,2,2,1,1][(T*3|0)&7]];else s=hs[(p.walk|0)%hs.length];
      ds(heroS=s,p.x,p.y-1,p.left,heroW=p.inv>0&&!REDUCED&&((T*18|0)&1)===0);continue;}
    if(e.sc<.1)continue;   /* a boss under the ground or between places */
    const s=enemyFrame(e,T),hh=s.h*e.sc/2,oy=(e.d.oy||0)*e.sc;
    if(e.elite||e.boss){const g=e.boss&&(e.rage||e.rg)?GLOW.red:GLOW.gold;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=REDUCED?.8:.75+.2*Math.sin(T*5+e.ph);ctx.drawImage(g,Math.round(e.x*Z-g.width/2),Math.round((e.y-e.air)*Z-g.height/2));ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    ds(s,e.x,e.y-e.air-oy,p.x<e.x,flashOn(e,T,e.st===1&&(e.type==='skit'||e.type==='bloat'||e.boss)?0:FXv<.4||(crowd&&e.sc===1)?9:.05),e.sc);
    if(e.boss&&e.st===1){ctx.fillStyle='rgba(255,106,85,.85)';const d=Math.max(2,Math.round(Z*1.2));for(let q=24;q<170;q+=5)ctx.fillRect(Math.round((e.x+e.dx*q)*Z),Math.round((e.y+e.dy*q)*Z),d,d);}
    if(e.type==='gazer'&&e.st){
      if(e.st===1){ctx.fillStyle='rgba(255,106,85,.9)';const ph=REDUCED?0:(T*24)%4,d=Math.max(1,Math.round(Z*.7));for(let q=8+ph;q<230;q+=4)ctx.fillRect(Math.round((e.x+e.dx*q)*Z),Math.round((e.y+e.dy*q)*Z),d,d);}
      else{const d=Math.round(Z*3.4),d2=Math.max(2,Math.round(Z*1.6));ctx.fillStyle='#e2553e';for(let q=6;q<230;q+=1.5)ctx.fillRect(Math.round((e.x+e.dx*q)*Z)-(d>>1),Math.round((e.y+e.dy*q)*Z)-(d>>1),d,d);
        ctx.fillStyle='#fff3c4';for(let q=6;q<230;q+=1.5)ctx.fillRect(Math.round((e.x+e.dx*q)*Z)-(d2>>1),Math.round((e.y+e.dy*q)*Z)-(d2>>1),d2,d2);}}
    if(e.elite||e.boss){const w=e.boss?30:14;bar(e.x-w/2,e.y-hh-4-oy-(e.boss?e.air:0),w,e.hp/e.mhp,e.boss?'#e2553e':'#f4b740',e.boss?'#ff8a70':'#ffe08a');}
  }
  lastWalk=p.walk;
  poofStep(rdt);poofDraw();
  // player health, and the dash recharge under it
  bar(p.x-7,p.y+10,14,p.hp/p.mhp,p.hp/p.mhp<.3?'#e2553e':'#6fae4c',p.hp/p.mhp<.3?'#ff8a70':'#a4d878');
  if(p.dashCd>0){const x=Math.round((p.x-7)*Z),y=Math.round((p.y+10)*Z)+Math.max(2,Math.round(Z))+2,w=Math.round(14*Z),h=Math.max(1,Math.round(Z*.5));ctx.fillStyle=K;ctx.fillRect(x-1,y-1,w+2,h+2);ctx.fillStyle='#63d6c1';ctx.fillRect(x,y,Math.ceil(w*(1-p.dashCd/p.dashMax)),h);}
  // halo moths
  ctx.globalAlpha=fa;
  if(!NOFX)for(const w of G.wp)if(w.id==='halo'&&w.vis)for(let i=0;i<w.vis;i++){const a=w.ang+i/w.vis*TAU;ds(SP.orb.fr[REDUCED?1:((T*14+i)|0)&3],p.x+Math.cos(a)*w.rad,p.y+Math.sin(a)*w.rad,Math.sin(a)>0);}
  // projectiles
  if(!NOFX)for(const o of G.pr){if(Math.abs(o.x-p.x)>hw+10||Math.abs(o.y-p.y)>hh_+26)continue;
    if(o.k==='bolt')ds(SP.ember.rot[Math.round(Math.atan2(o.vy,o.vx)/TAU*16)&15],o.x,o.y);
    else if(o.k==='fly')ds(SP.fly.fr[REDUCED?0:(T*16|0)&1],o.x,o.y,o.vx<0);
    else if(o.k==='glaive')ds(SP.glaive[REDUCED?0:(T*22|0)&7],o.x,o.y);
    else if(o.k==='flask'){const u=o.t/.5;ds(SP.flask.rot[REDUCED?0:(o.t*18|0)&7],o.x,o.y-Math.sin(u*Math.PI)*18);}}
  ctx.globalAlpha=1;
  if(crowd||G.pr.length>24)ds(heroS,p.x,p.y-1,p.left,heroW);   /* in a thick fight the bearer goes on top of the horde and of his own shots; enemy fire still covers him */
  {const f=REDUCED?0:(T*9|0)&1,eb=SP.ebul.fr[f];for(const b of G.eb)if(Math.abs(b.x-p.x)<hw+6&&Math.abs(b.y-p.y)<hh_+6){const s=b.s;ds(s?s.length?s[f]:s:eb,b.x,b.y);}}
  if(window.LFC)LFC.draw(cx,cy);   /* strikes as they land, fire, bars and numbers: over the actors, under the fog and the dark */
  // effects
  let bolts=0,discs=0;const boltMax=2+Math.round(4*FXv);
  if(!NOFX)for(const f of G.fx){
    if(f.k==='swipe'){const u=1-f.life/.18,c=swipeFor(Math.round(f.r*Z),Math.round(f.a/TAU*32)&31);ctx.globalAlpha=(u<.5?1:1.6-1.2*u)*fa;ctx.drawImage(c,Math.round(p.x*Z)+c._ox,Math.round(p.y*Z)+c._oy);ctx.globalAlpha=1;}
    else if(f.k==='ring'){const u=1-f.life/f.max,rr=f.r*(.35+.65*u);if(Math.abs(f.x-p.x)>hw+rr||Math.abs(f.y-p.y)>hh_+rr)continue;
      if(++discs>9)continue;ctx.fillStyle=f.col;if(!REDUCED&&FXv>.05&&rr<140&&discs<=2){ctx.globalAlpha=.1*(1-u)*FXv;disc(f.x,f.y,rr);}ctx.globalAlpha=(u<.5?1:1.6-1.2*u)*fa;ring(f.x,f.y,rr,rr>12?2:1);ctx.globalAlpha=1;}
    else if(f.k==='bolt'){if(++bolts>boltMax||Math.abs(f.x-p.x)>hw+8)continue;const b=BOLTS[(Math.abs(f.z[0]*1e4)|0)%BOLTS.length];ctx.globalAlpha=(f.life>.07?1:.45)*fa;ctx.drawImage(b,Math.round(f.x*Z-b.width/2),Math.round(f.y*Z)-b.height);ctx.globalAlpha=1;
      ds(SP.spark[clamp((.16-f.life)/.04|0,0,3)],f.x,f.y);}
  }
  if(!NOFX){let lc='';const s1=Math.max(1,Math.round(Z*.6)),s2=Math.max(2,Math.round(Z*1.1));for(const q of G.pt){if(q.col!==lc){lc=q.col;ctx.fillStyle=lc;}const s=q.life>.15?s2:s1;ctx.fillRect(Math.round(q.x*Z),Math.round(q.y*Z),s,s);}}
  vfxStep(rdt);if(!NOFX)vfxDraw();
  // lantern glow, drifting fog
  if(FXv>.05){const g=GLOW.lamp,lx=p.x+(p.left?-7.5:7.5),fl=REDUCED?1:.86+.14*Math.sin(T*9)*Math.sin(T*23.7);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fl*Math.min(1,.4+FXv);ctx.drawImage(g,Math.round(lx*Z-g.width/2),Math.round((p.y-3)*Z-g.height/2));ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
  if(!NOFX)fogDraw(cx,cy,vx1,vy1,T,FXv);
  ctx.setTransform(1,0,0,1,0,0);
  // darkness beyond the lantern
  ctx.drawImage(lightCv,0,0);
  if(p.inv>.3&&state==='play'&&!REDUCED){ctx.fillStyle='rgba(226,85,62,'+(.22*(p.inv-.3)/.2).toFixed(2)+')';ctx.fillRect(0,0,CW,CH);}
  ctx.setTransform(1,0,0,1,-camX,-camY);
  if(FXv>.05)ambient(cx,cy,vx1,vy1,T,FXv);
  for(const n of G.dn)drawNum(n.s,n.x,n.y,n.ci);
  ctx.setTransform(1,0,0,1,0,0);
  // off-screen pointers
  for(const l of G.lm)if(l.kind==='broker'&&l.stock!==0)pointer(l.x-cx,l.y-cy,'#ff5a7a');
  for(const e of G.en)if(e.boss)pointer(e.x-cx,e.y-cy,'#e2553e');
  if(window.LFC)LFC.hud(cx,cy);
  if(state!=='title')minimap();
  if(joy.on){const jx=joy.ox/SCALE,jy=joy.oy/SCALE;ctx.globalAlpha=.5;ctx.fillStyle='#d4e3cf';ring(jx,jy,13,1);ctx.globalAlpha=.85;ctx.fillStyle=K;disc(jx+joy.x*10,jy+joy.y*10,4.6);ctx.fillStyle='#f4b740';disc(jx+joy.x*10,jy+joy.y*10,3.6);ctx.globalAlpha=1;}
}
/* the minimap is repainted ten times a second into its own small canvas and blitted every frame */
function minimap(){
  if(!hudB)hudB=$('hudrow').getBoundingClientRect().bottom|0;
  const mm=clamp(Math.round(Math.min(W,H)*.2),30,46),S=Math.round(mm*Z),pad=Math.max(2,Math.round(Z*1.5)),x0=Math.floor(innerWidth/SCALE*Z)-S-pad-Math.round(3*Z),y0=Math.ceil((hudB||58)/SCALE*Z)+Math.round(3*Z)+pad;
  const now=performance.now();
  if(mmCv.width!==S+2*pad||now-mmT>100){mmT=now;if(mmCv.width!==S+2*pad){mmCv.width=mmCv.height=S+2*pad;}
    const g=mmG,sc=S/(2*B),p=G.p,in_=Math.max(1,Math.round(S*.035)),mx=x=>pad+clamp((x+B)*sc,0,S-1)|0,my=y=>pad+clamp((y+B)*sc,0,S-1)|0,d=Math.max(1,Math.round(Z*.5)),d2=Math.max(2,Math.round(Z)),d3=d2+2;
    g.clearRect(0,0,S+2*pad,S+2*pad);g.fillStyle='#060b0a';g.fillRect(0,0,S+2*pad,S+2*pad);g.fillStyle='#4f7d46';g.fillRect(1,1,S+2*pad-2,S+2*pad-2);g.fillStyle='#8fc070';g.fillRect(1,1,S+2*pad-3,1);g.fillRect(1,1,1,S+2*pad-3);
    g.fillStyle='#060b0a';g.fillRect(pad-1,pad-1,S+2,S+2);g.fillStyle='#0d2530';g.fillRect(pad,pad,S,S);g.fillStyle='#13281e';g.fillRect(pad+in_,pad+in_,S-2*in_,S-2*in_);
    g.fillStyle='rgba(240,96,70,.7)';for(let i=0;i<G.en.length;i+=2){const e=G.en[i];if(Math.abs(e.x)<B&&Math.abs(e.y)<B)g.fillRect(mx(e.x),my(e.y),d,d);}
    for(const l of G.lm){if(!l.seen)continue;const x=mx(l.x),y=my(l.y);g.fillStyle='#060b0a';g.fillRect(x-(d3>>1),y-(d3>>1),d3,d3);g.fillStyle=l.k==='well'?(G.t>=l.ready?'#63d6c1':'#5a6c64'):l.kind==='broker'?'#ff5a7a':'#f4b740';g.fillRect(x-(d2>>1),y-(d2>>1),d2,d2);}
    for(const e of G.en)if(e.boss){const x=mx(e.x),y=my(e.y);g.fillStyle='#060b0a';g.fillRect(x-d2-1,y-d2-1,2*d2+2,2*d2+2);g.fillStyle=(G.t*4|0)&1?'#ff3a2a':'#ffb0a0';g.fillRect(x-d2,y-d2,2*d2,2*d2);}
    if(window.LFC)LFC.minimap(mx,my,g,d2);
    {const x=mx(p.x),y=my(p.y);g.fillStyle='#060b0a';g.fillRect(x-(d3>>1),y-(d3>>1),d3,d3);g.fillStyle='#ffffff';g.fillRect(x-(d2>>1),y-(d2>>1),d2,d2);}
  }
  ctx.drawImage(mmCv,x0-pad,y0-pad);
}
function landmarks(){
  const p=G.p;
  for(const l of G.lm){const d=Math.hypot(l.x-p.x,l.y-p.y);
    if(l.k==='well'){if(d<12&&G.t>=l.ready&&p.hp<p.mhp){p.hp=p.mhp;l.ready=G.t+180;sfx('heart');puff(p.x,p.y,'#63d6c1',12);toast('The well restores you');}}
    else if(d<16){if(l.away&&!(G.t<G.holdT)){l.away=false;openShop(l);return;}}
    else if(d>30)l.away=true;}
}
/* x,y: position on screen in world units (world minus cx,cy). An arrow at the screen edge points at things out of view. */
function pointer(x,y,col){if(x>=0&&x<W&&y>=0&&y<H)return;const px=clamp(x,6,W-6),py=clamp(y,28,H-8),a=Math.atan2(y-H/2,x-W/2),b=REDUCED?0:Math.sin(G.t*6)*1.2;
  ds(ptrFor(col)[Math.round(a/TAU*16)&15],px+Math.cos(a)*b,py+Math.sin(a)*b);}

/* ---------- HUD ---------- */
const hud={};function setT(id,v){if(hud[id]!==v){hud[id]=v;$(id).textContent=v;}}
function drawHud(){
  const p=G.p,s=G.t|0;setT('hlv',''+p.lv);setT('htime',String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0'));setT('hkills',fmt(G.kills));setT('hgold',fmt(Math.floor(G.gold)));
  const w=Math.round(clamp(p.xp/need(p.lv),0,1)*1000)/10+'%';if(hud.xp!==w){hud.xp=w;$('xpfill').style.width=w;}
  setT('hdread',p.dread?'DREAD '+p.dread:'');
  let bh=0,bm=0,bn=0;for(const e of G.en)if(e.boss&&!e.dead){bh+=e.hp;bm+=e.mhp;bn++;}
  const bs=bn&&state!=='over'?Math.round(clamp(bh/bm,0,1)*200)/2+'%':'';if(hud.boss!==bs){hud.boss=bs;$('bossbar').classList.toggle('hidden',!bs);if(bs)$('bossfill').style.width=bs;}
  if(bn)setT('bossname',window.LFC?LFC.bossName(bn):bn>1?'The Bog Maws ('+bn+')':'The Bog Maw');
}
function chip(icon,n){const d=document.createElement('div');d.className='chip';const i=document.createElement('img');i.className='px';i.src=url(icon);i.alt='';const s=document.createElement('span');s.textContent=n;d.append(i,s);return d;}
function buildHud(){const b=$('build');b.textContent='';for(const w of G.wp)b.append(chip(WEAPONS[w.id].icon,w.lv));for(const k in G.pas)b.append(chip(PASSIVES[k].icon,G.pas[k]));hudFit();}
/* the boss bar and the story page stack on top of the chip rows where they share the bottom edge; tell the stylesheet how tall the rows are */
function hudFit(){document.documentElement.style.setProperty('--bh',($('build').offsetHeight||46)+'px');}
addEventListener('resize',hudFit);
let toastT=0;function toast(msg){if(FAST)return;const t=$('toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2200);}

/* ---------- level up ---------- */
let cards=[];
function cardPool(){
  const pool=[],off=META.off||[];
  for(const id in WEAPONS){if(off.includes(id)&&!G.wp.find(w=>w.id===id))continue;const o=G.wp.find(w=>w.id===id);if(o)pool.push({t:'w',id:id,w:3});else if(G.wp.length<6)pool.push({t:'w',id:id,w:G.wp.length<3?4:2,isNew:true});}
  for(const id in PASSIVES){const d=PASSIVES[id];if((d.max&&lv(id)>=d.max)||off.includes(id))continue;pool.push({t:'p',id:id,w:id==='volley'?.6:id==='candle'?.8:2,fixed:!!d.fixed});}
  return pool;
}
function rollCards(n){
  const pool=cardPool(),out=[];
  while(out.length<n&&pool.length){let tot=0;for(const c of pool)tot+=c.w;let r=R()*tot,i=0;for(;i<pool.length-1;i++){r-=pool[i].w;if(r<=0)break;}
    const c=pool.splice(i,1)[0],q=R();c.n=c.isNew||c.fixed?1:q<.001?8:q<.035?5:q<.105?3:q<.325?2:1;out.push(c);}
  return out;
}
function rollStock(l){
  const Kd=MERCH[l.kind],m=G.t/60,out=[];let pool=cardPool();if(Kd.f)pool=pool.filter(Kd.f);
  if(Kd.tonic)out.push({t:'i',id:'tonic',n:1,price:Math.round(15*(1+.25*m))});
  while(out.length<3&&pool.length){let r=R()*100,ri=0;for(;ri<4;ri++){r-=Kd.w[ri];if(r<=0)break;}let n=RN[ri];
    let cands=n>1?pool.filter(c=>!c.isNew&&!c.fixed):pool;if(!cands.length)cands=pool;
    const c=cands[R()*cands.length|0];pool=pool.filter(x=>x!==c);if(c.isNew||c.fixed)n=1;c.n=n;c.price=Math.round(PRICE[n]*Kd.pm*(1+.25*m));out.push(c);}
  return out;
}
let shopLm=null;
function openShop(l){
  if(FAST)return;
  if(!l.stock||(G.t>=l.restock&&!MERCH[l.kind].once)){l.stock=rollStock(l);l.restock=G.t+120;}
  shopLm=l;state='shop';sfx('merchant');for(const k in keys)keys[k]=false;joy.on=false;joy.x=joy.y=0;
  $('shoptitle').textContent=MERCH[l.kind].name;$('shopsub').textContent=MERCH[l.kind].line+' You may buy one thing, then they move on.';
  renderShop();$('merchant').classList.remove('hidden');
}
function renderShop(){const el=$('shopcards');el.textContent='';shopLm.stock.forEach((c,i)=>el.append(cardEl(c,i,'shop')));$('shopgold').textContent=fmt(Math.floor(G.gold));}
function buy(i){
  const c=shopLm&&shopLm.stock[i];if(state!=='shop'||!c||c.sold||G.gold<c.price||shopLm.stock.some(x=>x.sold))return;
  if(c.t==='w'&&!G.wp.find(w=>w.id===c.id)&&G.wp.length>=6)return;
  G.gold-=c.price;c.sold=true;sfx('coin');
  if(c.t==='i'){G.p.hp=Math.min(G.p.mhp,G.p.hp+G.p.mhp*.5);}else applyCard(c);
  {const l=shopLm,i=G.lm.indexOf(l);closeShop();if(i>=0)G.lm.splice(i,1);puff(l.x,l.y,'#f4b740',14);toast('The merchant packs up and leaves');}
}
function closeShop(){if(state!=='shop')return;$('merchant').classList.add('hidden');state='play';lastT=0;}
function applyCard(c){
  if(c.t==='w'){let o=G.wp.find(w=>w.id===c.id);if(!o){o={id:c.id,lv:0,t:0,ang:0};G.wp.push(o);}o.lv+=c.n;}
  else{G.pas[c.id]=lv(c.id)+c.n;}
  recalc();buildHud();
}
function gainStr(a,b){
  const re=/(x?)([+-]?)(\d+(?:\.\d+)?)([kmbtq]?)(%?)/g,na=[...a.matchAll(re)],nb=[...b.matchAll(re)];if(na.length!==nb.length)return'';
  const val=m=>(m[2]==='-'?-1:1)*parseFloat(m[3])*({k:1e3,m:1e6,b:1e9,t:1e12,q:1e15}[m[4]]||1);let i=0;
  const out=b.replace(re,(s,x,sg,n,km,pc)=>{const va=val(na[i]),vb=val(nb[i]);i++;const dl=vb-va,ad=Math.abs(dl);
    if(ad<1e-9)return'\u0000';if(x)return'+'+Math.round((vb/va-1)*100)+'%';
    return(dl<0?'-':'+')+(ad>=1000?fmt(ad):ad%1?ad.toFixed(1):ad)+pc;});
  return out.split(', ').filter(p=>!p.includes('\u0000')).join(', ');
}
function cardEl(c,i,mode){
  const locked=mode==='locked',shop=mode==='shop';
  const b=document.createElement('button');b.type='button';b.className='card r'+c.n+(c.sold?' sold':'');b.id=(shop?'shopcard':'card')+i;
  const isW=c.t==='w',isI=c.t==='i',d=isI?ITEMS[c.id]:isW?WEAPONS[c.id]:PASSIVES[c.id];
  const cur=isI?0:isW?((G.wp.find(w=>w.id===c.id)||{}).lv|0):lv(c.id),done=locked||c.sold,nw=cur+(done?0:c.n),from=done?cur-c.n:cur;
  const top=document.createElement('div');top.className='top';const im=document.createElement('img');im.className='px';im.src=url(d.icon);im.alt='';
  const nm=document.createElement('b');nm.textContent=d.name;top.append(im,nm);
  if(!locked&&!c.sold){const k=document.createElement('kbd');k.textContent=i+1;top.append(k);}
  const tag=document.createElement('div');tag.className='tag';
  tag.textContent=isI?'Supplies':(cur===0&&isW&&!done?'New weapon':(isW?'Weapon':d.cat+' charm')+' level '+from+' to '+nw)+'  ·  '+RAR[c.n]+' +'+c.n;
  const ds_=document.createElement('div');ds_.textContent=d.desc;b.append(top,tag,ds_);
  if(!isI){const st=document.createElement('div');st.className='stat';st.style.whiteSpace='pre-line';
    const show=L=>isW?d.info(d.st(Math.max(1,L))):d.val(L),aft=show(nw);
    if(done)st.textContent=aft;else if(isW&&cur===0)st.textContent='You get: '+aft;
    else{const now=show(cur),g=gainStr(now,aft);st.textContent='Now: '+now+'\nAfter: '+aft+(g?'\nGain: '+g:'');}
    b.append(st);}
  if(shop){const pr=document.createElement('div');pr.className='price';const full=isW&&cur===0&&G.wp.length>=6;
    const taken=!c.sold&&shopLm&&shopLm.stock.some(x=>x.sold);pr.textContent=c.sold?'Sold':taken?'One purchase per stock':full?'No free weapon slot':c.price+' gold';if(isI)pr.style.marginTop='auto';b.append(pr);
    if(c.sold||taken||full||G.gold<c.price)b.disabled=true;else b.addEventListener('click',()=>buy(i));}
  else if(locked)b.disabled=true;else b.addEventListener('click',()=>choose(i));
  return b;
}
function showCards(locked){const el=$('cards');el.textContent='';cards.forEach((c,i)=>el.append(cardEl(c,i,locked?'locked':'pick')));}
function openLevel(){
  state='levelup';cards=rollCards(3);sfx('level');
  $('lutitle').textContent='Level '+(G.p.lv-G.pending+1)+' reached'+(G.pending>1?'  ('+(G.pending-1)+' more waiting)':'');$('lusub').textContent='Pick one. Rarer cards give more levels at once.';
  $('rerollbtn').classList.remove('hidden');$('rerollbtn').textContent='Reroll ('+G.rerolls+' left)';$('rerollbtn').disabled=G.rerolls<=0;
  showCards(false);$('levelup').classList.remove('hidden');
}
function autoPick(){
  for(let k=0;k<4&&G.pending>0;k++){const cs=rollCards(3);let b=cs[0];for(const c of cs)if(c.n>b.n)b=c;applyCard(b);G.pending--;
    if(b.n>=3)toast('Auto-pick: '+RAR[b.n]+' '+(b.t==='w'?WEAPONS[b.id]:PASSIVES[b.id]).name+' +'+b.n);}
  sfx('level');G.fx.push({k:'ring',x:G.p.x,y:G.p.y,r:26,life:.3,max:.3,col:'#63d6c1'});
}
function setAuto(v){META.auto=v;save();for(const id of['autobtn','autobtn2'])$(id).textContent='Auto-pick: '+(v?'on':'off');}
function choose(i){if(state!=='levelup'||!cards[i])return;sfx('card');applyCard(cards[i]);G.pending--;if(G.pending>0)openLevel();else closeLevel();}
function closeLevel(){$('levelup').classList.add('hidden');state='play';lastT=0;G.fx.push({k:'ring',x:G.p.x,y:G.p.y,r:26,life:.3,max:.3,col:'#63d6c1'});}
$('rerollbtn').addEventListener('click',()=>{if(state!=='levelup'||G.rerolls<=0)return;G.rerolls--;G.pending++;G.pending--;cards=rollCards(3);$('rerollbtn').textContent='Reroll ('+G.rerolls+' left)';$('rerollbtn').disabled=G.rerolls<=0;showCards(false);});

/* ---------- screens ---------- */
function dealtList(el){
  el.textContent='';const rows=Object.entries(G.dealt).sort((a,b)=>b[1]-a[1]),mx=rows.length?rows[0][1]:1;
  if(!rows.length){el.textContent='Nothing yet.';return;}
  for(const[k,v]of rows){const a=document.createElement('span');a.textContent=k==='bomb'?'Bomb':(WEAPONS[k]||{name:k}).name;const bar=document.createElement('i');bar.style.width=Math.max(2,v/mx*100)+'%';const c=document.createElement('span');c.textContent=fmt(v);el.append(a,bar,c);}
}
function buildList(el){
  el.textContent='';const row=(n,l,v)=>{const a=document.createElement('span'),b=document.createElement('b'),c=document.createElement('i');a.textContent=n;b.textContent='Lv '+l;c.textContent=v;el.append(a,b,c);};
  for(const w of G.wp){const d=WEAPONS[w.id];row(d.name,w.lv,d.info(d.st(w.lv)));}
  for(const k in G.pas)row(PASSIVES[k].name,G.pas[k],PASSIVES[k].val(G.pas[k]));
  if(window.LFC)LFC.buildList(el);
}
function syncSet(){const f=Math.round(META.fx*100),v=Math.round(META.vol*100);$('fxrange').value=f;$('fxout').textContent=f+'%';$('volrange').value=v;$('volout').textContent=v+'%';}
function pause(){if(state!=='play')return;state='pause';syncSet();buildList($('pblist'));dealtList($('pbuild'));$('pause').classList.remove('hidden');}
function resume(){if(state!=='pause')return;$('pause').classList.add('hidden');state='play';lastT=0;}
/* death: the lantern gutters for a moment, then one chance to carry on (an ad on the portal), then the summary */
function die(){
  if(state!=='play')return;
  if(FAST){gameOver();return;}
  state='dying';G.dieAt=performance.now();G.shake=.5;sfx('bossdie');
  G.fx.push({k:'ring',x:G.p.x,y:G.p.y,r:60,life:.6,max:.6,col:'#f4b740'});puff(G.p.x,G.p.y,'#f4b740',18);
  for(const id of['bossbar','levelup','merchant'])$(id).classList.add('hidden');
  $('dying').classList.remove('hidden');
}
function dying(){
  const a=Math.min(1,(performance.now()-G.dieAt)/1700),r=Math.round(70*(1-a)*(1-a));
  $('dying').style.background='radial-gradient(circle at 50% 50%,rgba(4,8,10,'+(.25*a).toFixed(2)+') '+r+'%,rgba(4,8,10,'+(.55+.45*a).toFixed(2)+') '+(r+14)+'%)';
  if(a<1)return;
  if(G.wind){endDeath();return;}
  state='continue';G.contT=10;$('contnum').textContent='10';$('contmsg').textContent='';$('contyes').disabled=false;
  $('contsub').textContent=HEROES[G.hero].name.split(' ')[0]+' fell at '+(G.t/60|0)+':'+String(G.t%60|0).padStart(2,'0')+', level '+G.p.lv+'. There is one breath of oil left.';
  $('contyes').classList.toggle('ad',!!(window.PLATFORM&&PLATFORM.live));
  $('continue').classList.remove('hidden');
}
function endDeath(){$('continue').classList.add('hidden');$('dying').classList.add('hidden');state='play';gameOver();}
setInterval(()=>{if(state!=='continue'||G.contBusy)return;G.contT-=.25;$('contnum').textContent=Math.max(0,Math.ceil(G.contT));$('contbar').style.width=Math.max(0,G.contT*10)+'%';if(G.contT<=0)endDeath();},250);
function contYes(){
  if(state!=='continue'||G.contBusy)return;const run=G;
  if(window.PLATFORM&&PLATFORM.live){
    G.contBusy=true;$('contyes').disabled=true;$('contmsg').textContent='Loading...';
    PLATFORM.ad('rewarded',{pause(){window.PMUTE=true;},resume(){window.PMUTE=PLATFORM.muted;}}).then(ok=>{
      window.PMUTE=PLATFORM.muted;if(G!==run||state!=='continue')return;run.contBusy=false;
      if(ok)revive();else{$('contmsg').textContent='No ad is available right now.';run.contT=Math.min(run.contT,4);}});
  }else revive();
}
function revive(){
  const p=G.p;G.wind=1;p.hp=Math.round(p.mhp*.5);p.inv=2.5;
  for(const e of G.en){if(e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,q=dx*dx+dy*dy;if(q<150*150){const l=Math.sqrt(q)||1,f=e.boss?220:420;e.kx+=dx/l*f;e.ky+=dy/l*f;}}
  for(const b of G.eb)if(Math.hypot(b.x-p.x,b.y-p.y)<160)b.dead=true;
  G.fx.push({k:'ring',x:p.x,y:p.y,r:150,life:.5,max:.5,col:'#fff3c4'});G.shake=.3;sfx('level');
  $('continue').classList.add('hidden');$('dying').classList.add('hidden');state='play';lastT=0;toast('The flame catches again');
}
function gameOver(){
  if(state==='over')return;state='over';save();
  if(window.LFC)LFC.over();
  const t=G.t|0,b=META.best,isBest=!b||t>b.time;if(isBest)META.best={time:t,kills:G.kills,level:G.p.lv};save();
  if(FAST)return;
  $('oversub').textContent=(isBest?'A new best. ':'')+HEROES[G.hero].name+' held the marsh back for '+(t/60|0)+' min '+(t%60)+' s.';
  const st=$('ostats');st.textContent='';
  for(const[l,v]of[['Time',String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')],['Level',G.p.lv],['Kills',fmt(G.kills)],['Gold found',fmt(G.earned||0)],['Dread',G.p.dread]]){const d=document.createElement('div'),bb=document.createElement('b'),s=document.createElement('span');bb.textContent=v;s.textContent=l;d.append(bb,s);st.append(d);}
  lbSubmit({t:t,lv:G.p.lv,k:G.kills,d:G.p.dread,h:G.hero});
  META.runs.unshift({h:G.hero,t:t,l:G.p.lv,d:G.p.dread});META.runs.length=Math.min(META.runs.length,6);save();
  buildList($('oblist'));dealtList($('odealt'));$('bossbar').classList.add('hidden');$('hud').classList.add('hidden');$('levelup').classList.add('hidden');$('merchant').classList.add('hidden');$('over').classList.remove('hidden');
}
function start(){
  initAudio();if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
  newGame();buildHud();for(const k in hud)delete hud[k];
  for(const id of['title','over','pause','levelup','merchant'])$(id).classList.add('hidden');
  $('hud').classList.remove('hidden');state='play';lastT=0;
  if(G.pending>0)openLevel();
}
function toTitle(){
  save();state='title';newGame();
  for(const id of['over','pause','levelup','merchant','hud','bossbar'])$(id).classList.add('hidden');
  renderTitle();$('title').classList.remove('hidden');
}
function renderTitle(){
  const hs=$('heroes');hs.textContent='';
  HEROES.forEach((h,i)=>{const b=document.createElement('button');b.type='button';b.id='hero'+i;b.className='hero'+(i===META.hero?' sel':'');b.setAttribute('aria-pressed',i===META.hero);
    const im=document.createElement('img');im.className='px';im.src=url(h.spr[0]);im.alt='';const d=document.createElement('div');
    const n=document.createElement('b');n.textContent=h.name+' the '+h.role;const s1=document.createElement('small');s1.textContent='Starts with '+WEAPONS[h.w].name;const s2=document.createElement('small');s2.textContent=h.perk;
    d.append(n,s1,s2);b.append(im,d);b.addEventListener('click',()=>{META.hero=i;save();newGame();renderTitle();});hs.append(b);});
  $('dreadlbl').textContent='Dread '+(META.dread|0);$('dreadfx').textContent=dreadFx(META.dread|0);$('dreadminus').disabled=!(META.dread|0);
  const tg=$('toggles');tg.textContent='';const st=HEROES[META.hero].w;
  META.off=META.off.filter(id=>id!==st&&(WEAPONS[id]||PASSIVES[id])).slice(0,MAXOFF);
  for(const[id,d]of Object.entries(WEAPONS).concat(Object.entries(PASSIVES))){const isOff=META.off.includes(id),bt=document.createElement('button');bt.type='button';bt.id='tog-'+id;bt.className='tog'+(isOff?' off':'');
    bt.setAttribute('aria-pressed',isOff);bt.title=d.desc;bt.disabled=id===st||(!isOff&&META.off.length>=MAXOFF);
    const im=document.createElement('img');im.className='px';im.src=url(d.icon);im.alt='';const sp=document.createElement('span');sp.textContent=d.name;bt.append(im,sp);
    bt.addEventListener('click',()=>{if(isOff)META.off=META.off.filter(x=>x!==id);else if(META.off.length<MAXOFF)META.off.push(id);save();renderTitle();});tg.append(bt);}
  $('offcount').textContent=META.off.length+' of '+MAXOFF+' off';
  $('runs').textContent=META.runs.length?'Recent runs: '+META.runs.map(r=>(HEROES[r.h]||HEROES[0]).name+' '+String(r.t/60|0).padStart(2,'0')+':'+String(r.t%60).padStart(2,'0')+' (level '+r.l+(r.d?', Dread '+r.d:'')+')').join('  ·  '):'';
  const b=META.best;$('best').textContent=b?'Best run: '+String(b.time/60|0).padStart(2,'0')+':'+String(b.time%60).padStart(2,'0')+', level '+b.level+', '+fmt(b.kills)+' kills':'';
}
$('dreadminus').addEventListener('click',()=>{META.dread=Math.max(0,(META.dread|0)-1);save();newGame();renderTitle();});
$('dreadplus').addEventListener('click',()=>{META.dread=(META.dread|0)+1;save();newGame();renderTitle();});
$('leavebtn').addEventListener('click',closeShop);
$('startbtn').addEventListener('click',start);$('againbtn').addEventListener('click',start);$('campbtn').addEventListener('click',toTitle);$('contyes').addEventListener('click',contYes);$('contno').addEventListener('click',()=>{if(state==='continue'&&!G.contBusy)endDeath();});
$('resumebtn').addEventListener('click',resume);$('pausebtn').addEventListener('click',pause);
$('quitbtn').addEventListener('click',()=>{$('pause').classList.add('hidden');gameOver();});
$('fxrange').addEventListener('input',e=>{META.fx=e.target.value/100;save();syncSet();});
$('volrange').addEventListener('input',e=>{META.vol=e.target.value/100;META.muted=false;save();syncSet();sfx('coin');});
$('autobtn').addEventListener('click',()=>{setAuto(!META.auto);if(META.auto&&state==='levelup'){$('levelup').classList.add('hidden');state='play';lastT=0;}});
$('autobtn2').addEventListener('click',()=>setAuto(!META.auto));

/* ---------- input ---------- */
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
const KB={dash:'Space',pause:'KeyP',mute:'KeyM'}; /* settings.js rewrites KM and KB from the player's saved bindings */
addEventListener('keydown',e=>{
  if(KM[e.code]){keys[KM[e.code]]=true;if(state==='play')e.preventDefault();}
  if(e.repeat)return;
  if(e.code===KB.dash){e.preventDefault();dash();}
  if(e.code==='Escape'||e.code===KB.pause){if(state==='play')pause();else if(state==='pause')resume();}
  if(e.code===KB.mute){META.muted=!META.muted;save();}
  if(state==='levelup'){if(e.code==='Digit1'||e.code==='Numpad1')choose(0);else if(e.code==='Digit2'||e.code==='Numpad2')choose(1);else if(e.code==='Digit3'||e.code==='Numpad3')choose(2);else if(e.code==='KeyR')$('rerollbtn').click();}
  else if(state==='shop'){if(e.code==='Digit1')buy(0);else if(e.code==='Digit2')buy(1);else if(e.code==='Digit3')buy(2);else if(e.code==='Escape'||e.code==='Enter'){e.preventDefault();closeShop();}}
});
addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;joy.on=false;joy.x=joy.y=0;if(state==='play')pause();});
let lastDown=0,lastDX=0,lastDY=0;
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;
  if(e.timeStamp-lastDown<320&&Math.hypot(e.clientX-lastDX,e.clientY-lastDY)<40&&G){const wx=Math.round(G.p.x)-(W>>1)+e.clientX/SCALE,wy=Math.round(G.p.y)-(H>>1)+e.clientY/SCALE;dash(wx-G.p.x,wy-G.p.y);lastDown=0;}else{lastDown=e.timeStamp;lastDX=e.clientX;lastDY=e.clientY;}
  joy.on=true;joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.x=joy.y=0;try{cv.setPointerCapture(e.pointerId);}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!joy.on||e.pointerId!==joy.id)return;let dx=(e.clientX-joy.ox)/40,dy=(e.clientY-joy.oy)/40;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}joy.x=dx;joy.y=dy;});
const joyEnd=e=>{if(e.pointerId===joy.id){joy.on=false;joy.x=joy.y=0;}};
cv.addEventListener('pointerup',joyEnd);cv.addEventListener('pointercancel',joyEnd);

/* ---------- main loop ---------- */
let lastT=0;
function frame(t){
  requestAnimationFrame(frame);
  const dt=lastT?Math.min(.05,(t-lastT)/1000):0;lastT=t;
  if(state==='play'&&dt>0){update(dt);}
  else if(state==='dying')dying();
  else if(state==='title'){G.t+=dt;G.p.walk+=dt*4;G.p.x=Math.sin(G.t*.04)*250;}
  draw();if(state!=='title')drawHud();
}
resize();newGame();renderTitle();setAuto(!!META.auto);requestAnimationFrame(frame);

/* test hook: lets a script fast-forward a run */
/* ---- leaderboard ----
   Everything goes through BOARD, so a platform leaderboard can replace the local one later
   by swapping BOARD.submit and BOARD.top. For now it keeps this device's ten best runs,
   and one row per calendar day for the daily run (see daily.js).
   A run is {t:seconds, lv:level, k:kills, d:Dread, h:bearer, at:timestamp, ti:title id, dy:'YYYY-MM-DD' on a daily run, md:[modifier ids]}. */
const lbNum=(v,max)=>{v=Number(v);return v>=0&&v<=max?Math.floor(v):0;};
const lbClock=t=>String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const lbDay=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(s||'');return m?(+m[3])+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m[2]-1]:'';};
const BOARD={
  /* tab 'best': the ten best runs by time. tab 'daily': the best run of each day, newest day first. */
  async top(tab){
    if(tab==='daily'){const d=META.dy&&typeof META.dy==='object'?META.dy:{};return Object.keys(d).sort().reverse().slice(0,30).map(k=>Object.assign({dy:k},d[k]));}
    return(Array.isArray(META.board)?META.board:[]).slice(0,10);},
  /* returns the rank of the run (0 = best). A daily run only competes with the same day: 0 when it is that day's best, 1 otherwise. */
  async submit(run){
    if(run.dy){const d=META.dy&&typeof META.dy==='object'?META.dy:(META.dy={}),o=d[run.dy],n=((o&&o.n)|0)+1,better=!o||run.t>o.t||(run.t===o.t&&run.lv>o.lv);
      if(better)d[run.dy]=run;d[run.dy].n=n;const ks=Object.keys(d).sort();while(ks.length>120)delete d[ks.shift()];save();return better?0:1;}
    const b=Array.isArray(META.board)?META.board:[];b.push(run);b.sort((x,y)=>y.t-x.t||y.lv-x.lv);META.board=b.slice(0,10);save();return META.board.indexOf(run);},
  /* ---------------------------------------------------------------------------------------------
     STUB, not wired to anything: where a portal leaderboard will be fed once one exists.
     PLATFORM (platform.js) has no score call today and the portal's own leaderboard is invite-only,
     so this deliberately does nothing and resolves false. When PLATFORM gains a score method, call it
     here with the run (time survived is the score; send daily runs to a per-day board keyed by run.dy)
     and resolve true when the portal accepted it. BOARD.top can then merge or replace the local rows.
     Nothing else in the game needs to change: lbSubmit() already calls this after every recorded run.
     --------------------------------------------------------------------------------------------- */
  async platformSubmit(run){return false;}
};
let lbTabNow='best';
function lbTab(t){lbTabNow=t==='daily'?'daily':'best';return lbRender();}
async function lbRender(){
  const daily=lbTabNow==='daily',rows=await BOARD.top(lbTabNow),el=$('lb');el.textContent='';el.classList.toggle('daily',daily);
  const cell=(c,v)=>{const sp=document.createElement('span');sp.className=c;sp.textContent=v;el.append(sp);return sp;};
  rows.forEach((r,i)=>{const hi=lbNum(r.h,HEROES.length-1),h=HEROES[hi]||HEROES[0],ti=window.LFF?LFF.titleName(r.ti):'',dr=lbNum(r.d,999);
    cell('r',daily?lbDay(r.dy):(i+1)+'.');
    const n=cell('n','');{const im=document.createElement('img');im.className='px';im.alt='';im.src=url((h.spr0||h.spr)[0]);const b=document.createElement('b');b.textContent=h.name;n.append(im,b);if(ti){const s=document.createElement('i');s.textContent=ti;n.append(s);}n.title=h.name+' the '+h.role+(ti?', '+ti:'');}
    cell('t',lbClock(lbNum(r.t,864000)));cell('x','level '+lbNum(r.lv,1e6));
    const dc=cell('d',dr?'Dread '+dr:'');if(daily&&window.LFD){dc.textContent=LFD.modNames(r.md)+(dr?'  Dread '+dr:'');dc.title=LFD.modText(r.md);}});
  $('lbnote').textContent=daily?(rows.length?'Your best daily run of each day on this device, newest first.':'No daily runs yet. Each day you play is listed here.')
    :rows.length?'Your ten best runs on this device, ranked by time survived.':'No runs yet. Your best runs will be listed here.';
  for(const t of['best','daily']){const b=$('lbtab-'+t);if(b){b.classList.toggle('sel',t===lbTabNow);b.setAttribute('aria-pressed',t===lbTabNow);}}
}
async function lbSubmit(run){
  if(window.__god||run.t<1)return;
  run.ti=(META.cos&&META.cos.t)||'';if(G.dy){run.dy=G.dy.date;run.md=G.dy.mods;}
  const i=await BOARD.submit(Object.assign({at:Date.now()},run));
  $('orank').textContent=run.dy?(i===0?'Your best daily run today.':'Not your best daily run today.'):i<0?'':i===0?'Your best run so far.':'Number '+(i+1)+' of your ten best runs.';
  lbRender();BOARD.platformSubmit(run);
}
lbRender();
window.__lf={get G(){return G;},get state(){return state;},keys:keys,start:start,choose:choose,update:update,fast:v=>{FAST=v;},cards:()=>cards,openShop:openShop,tune:(a,b,c)=>{HA=a;HB=b;if(c!==undefined)WK=c;}};
