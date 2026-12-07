/* content.js: boss roster, map objectives, relics, story pages and the journal.
   Loaded after game.js. game.js calls into window.LFC through a handful of one-line hooks (search "LFC" there).
   Per-run state lives in G.c (so every run starts fresh); the journal lives in META.jr and never grants power.
   Two things are wrapped from here instead of hooked: FIRE[*] (Twin Wick) and rollCards (Keeper's Ledger). */
window.LFC=(function(){
'use strict';
const SLOTS=6,SEALS=4;
const el=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!==undefined)d.textContent=txt;return d;};
const clock=t=>String(t/60|0).padStart(2,'0')+':'+String(t%60|0).padStart(2,'0');

/* ---------- definitions ---------- */
const RELICS={
  twin:{name:'Twin Wick',desc:'Every weapon fires a second time a moment later, at 60% damage.'},
  bell:{name:'Drowned Bell',desc:'Every 12th kill tolls. Foes near it lose half the health of the one that fell.'},
  lens:{name:'Splinter Lens',desc:'Crits splinter: 40% of the hit also strikes everything close to the target.'},
  cold:{name:'Cold Lamp',desc:'Areas +25%. Foes inside your glow are slowed by a third.'},
  iron:{name:'Bog Iron Heart',desc:'Damage +1% for every 4 max health above 100, up to +200%.'},
  miser:{name:"Miser's Scale",desc:'Damage +1% for every 10 gold you are carrying, up to +150%.'},
  still:{name:'Still Water',desc:'Stand still for half a second and your damage is x2.2 until you move.'},
  spurs:{name:"Wader's Spurs",desc:'While moving you attack 35% faster. Dash recharges in half the time.'},
  glass:{name:'Glass Lantern',desc:'Damage x2. You take 50% more damage.'},
  flame:{name:'Second Flame',desc:'A killing blow leaves you at 40% health instead and throws foes back. Relights every 2 minutes.'},
  thorn:{name:'Thornback Shell',desc:'Take 20% less damage. When you are hit, foes around you lose 30% of their health.'},
  thread:{name:"Widow's Thread",desc:'Foes below half health move 40% slower and take 35% more damage.'},
  close:{name:'Close Flame',desc:'Damage x2 to foes near you. Damage x0.75 to foes far away.'},
  lone:{name:'Lone Wick',desc:'Damage +35% for each empty weapon slot.'},
  trail:{name:'Ember Trail',desc:'Your dash leaves a burning trail and recharges 40% faster.'},
  ledger:{name:"Keeper's Ledger",desc:'Common cards become Rare: every level-up gives at least 2 levels.'},
};
const RID=Object.keys(RELICS);
const BOSS={
  maw:{name:'Bog Maw',sub:'The old well, grown teeth',mv:['charge','volley','spit','ring','charge','spiral','brood'],rmv:['charge','spit','volley','ring','charge','spiral'],move:3},
  widow:{name:'Reed Widow',sub:'She weaves, and has forgotten what for',mv:['lash','thicket','burrow'],rmv:['burrow','lash','thicket','burrow'],move:4,hp:380,spd:21,dmg:22,r:15},
  tallow:{name:'Tallow King',sub:'He sold every candle but himself',mv:['rain','slide','wheel','rings','slide'],rmv:['slide','wheel','slide','rain','rings'],move:1,hp:520,spd:17,dmg:22,r:16},
  heron:{name:'Stilt Heron',sub:"It hunts by the lantern's glint",mv:['dive','fan','skewer'],move:2,hp:560,spd:36,dmg:24,r:14},
  bell:{name:'Bell Diver',sub:'Still ringing, far below',mv:['toll','sink','cross','undertow'],rmv:['sink','toll','sink','cross','undertow'],move:0,tp:1,hp:720,spd:15,dmg:26,r:17},
  keeper:{name:'First Bearer',sub:'He carried the lantern before you',mv:null,move:0,hp:700,spd:24,dmg:26,r:13,
    ph:[['lash','carry','rings','dive'],['toll','rain','skewer','carry','lash','dive'],['eclipse','carry','wheel','lash','toll','skewer','rain']]},
};
const ROSTER=['maw','widow','tallow','heron','bell'],BID=ROSTER.concat('keeper');
/* oy: how far the painter's origin sits below the middle of its box; fy: where the feet are (both in painter units, see content_art.js) */
const FEET={widow:[2,8.4],tallow:[2,8.6],heron:[1,11.4],bell:[1,8.8],keeper:[1,7.8]},SHOT={widow:CSP.burr,tallow:CSP.wax,bell:CSP.bubble,keeper:CSP.mote};
for(const id of BID){const b=BOSS[id];if(id!=='maw')ET[id]={spr:CSP[id],tiers:[CSP[id],CSP[id],CSP[id],CSP[id]],hp:b.hp,spd:b.spd,dmg:b.dmg,xp:90,r:b.r,from:1e9,w:0,oy:FEET[id][0],fy:FEET[id][1]};}
ET.champ={spr:CSP.champ,tiers:[CSP.champ,CSP.champ,CSP.champ,CSP.champ],hp:40,spd:25,dmg:13,xp:8,r:6,from:1e9,w:0,oy:0,fy:7.4};
const OBJ={
  beacon:{name:'Dead Beacon',col:'#f4b740',hint:'Stand in its ring until it lights. The marsh will try to stop you.',win:'The beacon is lit'},
  shrine:{name:'Hush Shrine',col:'#b79cff',hint:'Touch it to wake a curse. Kill enough before it sleeps again.',win:'The shrine falls silent'},
  lair:{name:'Marked Champion',col:'#ff7a3a',hint:'Something branded waits here. Hunt it down.',win:'The Marked is dead'},
  vault:{name:'Drowned Vault',col:'#7fd6e8',hint:'Stand at the door and pay in gold. Its guards will come.',win:'The vault opens'},
  stone:{name:"Keeper's Stone",col:'#9ab0a4',hint:'Old writing. Walk up to read it.',win:''},
};
const PAGES={
  s1:['Low Mere','Before the water, this was Low Mere. Nine hundred roofs and one lighthouse.'],
  s2:['The Hush','Something under the fen ate light. We called it the Hush. Lamps near it went out and would not relight.'],
  s3:['The dykes','The Keepers broke the dykes to drown it. The town went under with it. They called that a fair trade.'],
  s4:['What it wears','It did not drown. It learned to wear what the water kept: toads, reeds, wax, bells, us.'],
  s5:['One flame','One flame was carried out of the lighthouse before the flood. You are holding it.'],
  s6:['The door','The lantern is not a weapon. It is a key. The lighthouse lamp can still be lit, if the door will open.'],
  o_beacon:['Beacons','The beacons were lit in a chain, lighthouse to hills. Each one you light, the Hush pulls back a little.'],
  o_shrine:['Shrines','The shrines are where people asked the dark for quiet. It answers. Do not ask.'],
  o_lair:['The Marked','The Marked were Keepers once. The brand on them is the lighthouse seal, turned upside down.'],
  o_vault:['Vaults','The vaults held lamp oil against a long night. The Keepers charged for it, even at the end.'],
  b_maw:['The Bog Maw','The Maw was the town well. The Hush filled it, and it grew teeth.'],
  b_widow:['The Reed Widow','The Widow wove the eel traps. She still weaves. She has forgotten what for.'],
  b_tallow:['The Tallow King','He sold candles when the lamps failed. He sold every one. Then he lit himself.'],
  b_heron:['The Stilt Heron','The Heron was no one. A bird that drank the wrong water. It hunts by the glint of your lantern.'],
  b_bell:['The Bell Diver','He went down to ring the flood bell from below. He is still ringing.'],
  b_keeper:['The First Bearer','He carried the lantern out, and went back for the others. The Hush let him keep his shape.'],
};
const PID=Object.keys(PAGES);
const ENDING=['The lamp takes the flame.','Light goes out across the water, beacon to beacon, and the Hush has nowhere left to stand.','Low Mere is still drowned. But it can be seen now.','Someone will have to keep the lamp.'];

MERCH.broker.line='Picked from what the dark swallowed. Mythic, every one.';
/* ---------- journal (records only) ---------- */
function J(){let j=META.jr;if(!j||typeof j!=='object')j=META.jr={};for(const k of['b','r','p'])if(!j[k]||typeof j[k]!=='object')j[k]={};j.deep=+j.deep||0;j.ends=+j.ends||0;return j;}
const rec=()=>!window.__god||window.__jr;
function jBoss(id,i){if(!rec())return;const j=J();if(!Array.isArray(j.b[id]))j.b[id]=[0,0];j.b[id][i]=(+j.b[id][i]||0)+1;}

/* ---------- DOM (built here so index.html stays untouched apart from the script tags) ---------- */
let ui=null;
function buildUI(){
  const t=el('div');t.id='cobj';t.append(el('b'),el('span'),el('div','bar'),el('small'),el('div'));t.children[2].append(el('i'));t.children[4].id='crel';$('hud').append(t);
  const b=el('div');b.id='cbanner';b.append(el('b'),el('span'));
  const pg=el('div');pg.id='cpage';pg.append(el('b'),el('span'));
  const rs=el('div','screen hidden');rs.id='relic';{const pn=el('div','panel');pn.append(el('h2'),el('p','cstory'),el('p','dim'),el('div','cards'));rs.append(pn);}
  const en=el('div','screen hidden');en.id='ending';{const pn=el('div','panel');pn.style.maxWidth='620px';pn.append(el('h2','', 'The lamp is lit'),el('div','cend'),el('p','dim'),el('div','row'));
    const k=el('button','primary','Keep walking');k.type='button';k.id='endgo';const r=el('button','','Rest here');r.type='button';r.id='endrest';pn.lastChild.append(k,r);en.append(pn);
    k.addEventListener('click',endGo);r.addEventListener('click',()=>{if(state!=='ending')return;en.classList.add('hidden');state='play';gameOver();});}
  const jn=el('div','screen hidden');jn.id='journal';{const pn=el('div','panel');pn.append(el('h2','','Journal'),el('p','dim','What you have seen in the marsh. Nothing here makes you stronger.'),el('div','jbody'),el('div','row'));
    const c=el('button','primary','Close');c.type='button';c.id='jclose';c.addEventListener('click',()=>jn.classList.add('hidden'));pn.lastChild.append(c);jn.append(pn);}
  const ov=el('p','lbnote');ov.id='cover';$('oversub').after(ov);
  document.body.append(b,pg,rs,en,jn);
  const jb=el('button','','Journal');jb.type='button';jb.id='journalbtn';jb.addEventListener('click',openJournal);$('startbtn').after(jb);
  ui={t:t,tb:t.children[0],ts:t.children[1],bar:t.children[2],bf:t.children[2].firstChild,tm:t.children[3],rel:t.children[4],b:b,pg:pg,rs:rs,en:en,jn:jn,ov:ov,last:''};
}
let banT=0,pgT=0;
function banner(title,sub,warm){if(FAST)return;ui.b.firstChild.textContent=title;ui.b.lastChild.textContent=sub||'';ui.b.classList.toggle('warm',!!warm);ui.b.classList.add('on');clearTimeout(banT);banT=setTimeout(()=>ui.b.classList.remove('on'),3200);}
function showPage(id){if(FAST)return;const pg=PAGES[id];ui.pg.firstChild.textContent='Page found: '+pg[0];ui.pg.lastChild.textContent=pg[1];ui.pg.classList.add('on');clearTimeout(pgT);pgT=setTimeout(()=>ui.pg.classList.remove('on'),8000);}
function page(id,quiet){const c=G.c;if(c.pages[id])return'';c.pages[id]=1;c.np++;if(rec())J().p[id]=1;if(!quiet)showPage(id);return PAGES[id][1];}
function relChips(){if(FAST)return;const c=G.c;ui.rel.textContent='';for(const id of c.rel){const i=el('img','px');i.width=i.height=20;i.src=url(CRI[id]);i.alt=RELICS[id].name;i.title=RELICS[id].name+': '+RELICS[id].desc;ui.rel.append(i);}}

/* ---------- per-run state ---------- */
function spot(c,rmin,rmax,awayP){let x=0,y=0;const p=G.p;
  for(let t=0;t<240;t++){if(rmax){const a=R()*TAU,r=rnd(rmin,rmax);x=Math.cos(a)*r;y=Math.sin(a)*r;}else{x=rnd(-B+140,B-140);y=rnd(-B+140,B-140);if(Math.hypot(x,y)<rmin)continue;}
    if(Math.abs(x)>B-140||Math.abs(y)>B-140)continue;if(awayP&&Math.hypot(p.x-x,p.y-y)<awayP)continue;
    let ok=!(c.lh&&Math.hypot(c.lh.x-x,c.lh.y-y)<190);if(ok)for(const l of G.lm)if(Math.hypot(l.x-x,l.y-y)<120){ok=false;break;}
    if(ok)for(const o of c.ob)if(Math.hypot(o.x-x,o.y-y)<(t<160?210:120)){ok=false;break;}
    if(ok)for(const o of c.dn)if(Math.hypot(o.x-x,o.y-y)<70){ok=false;break;}
    if(ok)break;}
  return[x,y];}
function addOb(k,rmin,rmax,awayP){const c=G.c,[x,y]=spot(c,rmin,rmax,awayP);const o={k:k,x:x,y:y,hx:x,hy:y,st:0,t:0,pr:0,need:1,acc:0,ch:0,out:0,mid:0,e:null,q:0,k0:0,cost:0,dead:false};c.ob.push(o);return o;}
function newGame(){
  if(!ui)buildUI();
  const c=G.c={ob:[],dn:[],tl:[],rel:[],has:{},nr:0,bl:[],seals:0,pages:{},np:0,echo:[],tr:[],born:[],rs:[],rq:[],dm:1,rd:0,kc:0,bellT:0,flameT:0,inv2:0,inT:0,inL:0,bf:[],dl:[],pvx:0,pvy:0,
    lx:0,ly:0,stillT:0,cdBase:G.p.cdMul,tx:0,ty:0,curse:null,lh:null,sn:0,on:0,cn:0,vn:0,bk:0,endQ:0,ended:0,trkT:0,act:null,first:{},nextOb:0};
  const[lx,ly]=spot(c,560);c.lh={x:lx,y:ly,open:false,used:false,lit:false};
  addOb('beacon',300,430);addOb('shrine',330,520);addOb('lair',380,600);addOb('vault',420,700);
  addOb('beacon',500);addOb('shrine',500);addOb('lair',500);addOb('vault',500);
  for(let i=0;i<6;i++)addOb('stone',i<2?260:420,i<2?520:0);
  ui.rs.classList.add('hidden');ui.en.classList.add('hidden');
  ui.b.classList.remove('on');ui.pg.classList.remove('on');ui.last='';ui.rel.textContent='';ui.tm.textContent='';
}

/* ---------- relic effects ---------- */
function rdmg(e,d){if(e.dead||!(d>0))return;if(!(d<1e300))d=1e300;if(e.boss&&d>e.mhp*.25)d=e.mhp*.25;d=Math.max(1,Math.round(d));e.hp-=d;e.flash=.1;G.c.rd+=d;if(e.hp<=0)kill(e);}
let cbD=0,cbE=null,cbDt=0;
function lensCb(x){if(x!==cbE)rdmg(x,cbD);}
/* relic damage that is a share of a foe's health stops at 8 of your own best hits on bosses and elites, so it never outgrows the build */
function capHit(){const p=G.p;return 8*bestDmg()*p.might*p.rot*G.c.dm;}
function tollCb(x){rdmg(x,x.boss||x.elite?Math.min(cbD*.2,capHit()):cbD);}
function trailCb(x){rdmg(x,cbD);}
function coldCb(e){if(e.boss)return;const p=G.p,dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1,s=e.spd*.33*cbDt;e.x+=dx/d*s;e.y+=dy/d*s;}
function thornCb(e){const p=G.p;rdmg(e,e.boss||e.elite?Math.min(.03*e.mhp,capHit()):.3*e.mhp);if(!e.boss&&!e.dead){const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;e.kx+=dx/l*160;e.ky+=dy/l*160;}}
function bestDmg(){let b=0;for(const w of G.wp){const d=WEAPONS[w.id].st(w.lv).dmg;if(d>b)b=d;}return b;}
function hurtHook(e,d,ci,src){
  const c=G.c;if(!c||!c.nr)return d;const h=c.has;d*=c.dm;
  if(h.twin&&src==='halo')d*=1.6;
  if(h.close){const p=G.p,dx=e.x-p.x,dy=e.y-p.y,q=dx*dx+dy*dy;if(q<2704)d*=2;else if(q>16900)d*=.75;}
  if(h.thread&&e.hp<e.mhp*.5){d*=1.35;if(!e.ws&&!e.boss){e.ws=1;e.spd*=.6;}}
  if(h.lens&&ci&&!c.inL){c.inL=1;cbD=d*.4;cbE=e;gridQ(e.x,e.y,20,lensCb);c.inL=0;}
  return d;
}
function hitHook(d){
  const c=G.c,p=G.p;if(!c||!c.nr||d<=0)return d;const h=c.has;
  if(h.glass)d=Math.round(d*1.5);
  if(h.thorn){d=Math.max(1,Math.round(d*.8));gridQ(p.x,p.y,46,thornCb);G.fx.push({k:'ring',x:p.x,y:p.y,r:46,life:.25,max:.25,col:'#6fae4c'});}
  if(h.flame&&d>=p.hp&&G.t>=c.flameT){c.flameT=G.t+120;p.hp=Math.max(p.hp,Math.round(p.mhp*.4));c.inv2=2;
    for(const e of G.en){if(e.boss||e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,q=dx*dx+dy*dy;if(q<14400){const l=Math.sqrt(q)||1;e.kx+=dx/l*380;e.ky+=dy/l*380;}}
    G.fx.push({k:'ring',x:p.x,y:p.y,r:120,life:.4,max:.4,col:'#ff7aa8'});toast('The second flame catches');return 0;}
  return d;
}
function dashHook(p){const c=G.c;if(!c||!c.nr)return;let m=1;if(c.has.spurs)m*=.5;if(c.has.trail){m*=.6;c.tx=p.x-99;c.ty=p.y;}p.dashCd*=m;p.dashMax*=m;}
function recalcHook(p){const c=G.c;if(!c)return;if(c.has.cold)p.area*=1.25;c.cdBase=p.cdMul;}
function addRelic(id){const c=G.c;if(c.has[id])return;c.rel.push(id);c.has[id]=1;c.nr++;if(rec())J().r[id]=1;recalc();relChips();}
/* Twin Wick: every volley is queued to fire once more */
const FIRE0={};
for(const k in FIRE){const f=FIRE[k];FIRE0[k]=f;FIRE[k]=function(w,s,p){const r=f(w,s,p),c=G.c;if(r&&c&&c.has.twin&&c.echo.length<16)c.echo.push({w:w,t:.2,dead:false});return r;};}
/* Keeper's Ledger: commons become rare */
{const rc=rollCards;rollCards=function(n){const o=rc(n);if(G&&G.c&&G.c.has.ledger)for(const k of o)if(k.n===1&&!k.isNew&&!k.fixed)k.n=2;return o;};}

/* ---------- telegraphed attacks ---------- */
const shot=(e,a,v,d,life)=>G.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:3,dmg:d,life:life||6,dead:false,s:e.bid==='heron'?CSP.feather[Math.round(a/TAU*16)&15]:SHOT[e.bid]});
const tLine=(x,y,a,len,w,dur,dmg,delay)=>G.c.tl.push({k:0,x:x,y:y,dx:Math.cos(a),dy:Math.sin(a),len:len,w:w,dur:dur,dmg:dmg,t:-(delay||0),done:0,dead:false});
const tCirc=(x,y,r,dur,dmg,delay)=>G.c.tl.push({k:1,x:x,y:y,r:r,dur:dur,dmg:dmg,t:-(delay||0),done:0,dead:false});
const tWave=(x,y,v,max,dmg,ga,gw)=>G.c.tl.push({k:2,x:x,y:y,r:4,v:v,max:max,dmg:dmg,ga:ga,gw:gw,t:0,done:0,dead:false});
const tWheel=(e,arms,len,w,warm,dur,dmg)=>G.c.tl.push({k:3,e:e,x:e.x,y:e.y,arms:arms,len:len,w:w,a:R()*TAU,warm:warm,dur:dur,dmg:dmg,t:0,done:0,dead:false});
const tSafe=(x,y,r,dur,dmg)=>G.c.tl.push({k:4,x:x,y:y,r:r,dur:dur,dmg:dmg,t:0,done:0,dead:false});
const tPull=(e,dur)=>G.c.tl.push({k:5,e:e,x:e.x,y:e.y,dur:dur,t:0,done:0,dead:false});
function teles(dt){
  const c=G.c,p=G.p;
  for(const o of c.tl){o.t+=dt;if(o.t<0)continue;
    if(o.k===0){if(!o.done&&o.t>=o.dur&&!(o.dmg>0)){o.dead=true;continue;}if(!o.done&&o.t>=o.dur){o.done=1;const px=p.x-o.x,py=p.y-o.y,al=px*o.dx+py*o.dy,pe=Math.abs(px*o.dy-py*o.dx);if(al>-o.w&&al<o.len&&pe<o.w+p.r)hitPlayer(o.dmg);}if(o.t>o.dur+.22)o.dead=true;}
    else if(o.k===1){if(!o.done&&o.t>=o.dur){o.done=1;if(o.dmg>0&&Math.hypot(p.x-o.x,p.y-o.y)<o.r+p.r)hitPlayer(o.dmg);}if(o.t>o.dur+.22)o.dead=true;}
    else if(o.k===2){o.r+=o.v*dt;if(!o.done){const dx=p.x-o.x,dy=p.y-o.y,d=Math.hypot(dx,dy);if(Math.abs(d-o.r)<3+p.r){let da=Math.atan2(dy,dx)-o.ga;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)>o.gw){o.done=1;if(p.inv<=0)hitPlayer(o.dmg);}}}if(o.r>o.max)o.dead=true;}
    else if(o.k===3){if(o.e.dead){o.dead=true;continue;}o.x=o.e.x;o.y=o.e.y;o.a+=o.w*dt;
      if(o.t>=o.warm&&p.inv<=0){const px=p.x-o.x,py=p.y-o.y;for(let i=0;i<o.arms;i++){const a=o.a+i*TAU/o.arms,dx=Math.cos(a),dy=Math.sin(a),al=px*dx+py*dy;if(al>o.e.r&&al<o.len&&Math.abs(px*dy-py*dx)<3+p.r){hitPlayer(o.dmg);break;}}}
      if(o.t>o.warm+o.dur)o.dead=true;}
    else if(o.k===4){if(!o.done&&o.t>=o.dur){o.done=1;if(Math.hypot(p.x-o.x,p.y-o.y)>o.r)hitPlayer(o.dmg);}if(o.t>o.dur+.3)o.dead=true;}
    else{if(o.e.dead||o.t>o.dur)o.dead=true;else{o.x=o.e.x;o.y=o.e.y;}}
  }
  for(const f of c.bf){f.t+=dt;if(f.t>f.life)f.dead=true;else if(f.t>.15&&Math.hypot(p.x-f.x,p.y-f.y)<f.r+p.r)hitPlayer(f.dmg);}
  for(const d of c.dl){d.t-=dt;if(d.e.dead)d.dead=true;else if(d.t<=0){d.dead=true;shot({x:d.x,y:d.y,bid:'keeper'},d.a,62,d.d,4);}}
}
function drawTeles(){
  const c=G.c,p=G.p,vw=cViewW()+340,vh=cViewH()+340,RED='#ff6a55',t=G.t;
  for(const o of c.tl){if(o.t<0||Math.abs(o.x-p.x)>vw||Math.abs(o.y-p.y)>vh)continue;
    if(o.k===0){if(o.done)cBeam(o.x,o.y,o.dx,o.dy,0,o.len,o.w*2,'#fff3c4',.9,o.w);else{const u=o.t/o.dur;cBeam(o.x,o.y,o.dx,o.dy,8,o.len,2,RED,.35+.6*u,6);if(u>.5)cBeam(o.x,o.y,o.dx,o.dy,8,o.len*((u-.5)*2),Math.max(2,o.w),RED,.5,o.w+2);}}
    else if(o.k===1){if(o.done)cDisc(o.x,o.y,o.r,'#fff3c4',.6);else{const u=o.t/o.dur;if(o.dmg>0)cDisc(o.x,o.y,o.r*u,RED,.22);cRing(o.x,o.y,o.r,RED,.5+.5*u,10,t*.5);}}
    else if(o.k===2){cArc(o.x,o.y,o.r,'#7fd6e8',.9,o.ga,o.gw);cArc(o.x,o.y,Math.max(1,o.r-3),'#ffffff',.5,o.ga,o.gw);}
    else if(o.k===3){const hot=o.t>=o.warm;for(let i=0;i<o.arms;i++){const a=o.a+i*TAU/o.arms,dx=Math.cos(a),dy=Math.sin(a);if(hot){cBeam(o.x,o.y,dx,dy,o.e.r,o.len,5,'#e2553e',.9,4);cBeam(o.x,o.y,dx,dy,o.e.r,o.len,2,'#fff3c4',1,4);}else cBeam(o.x,o.y,dx,dy,o.e.r,o.len,2,RED,.3+.6*o.t/o.warm,7);}}
    else if(o.k===4){const u=Math.min(1,o.t/o.dur);if(o.done)cDisc(o.x,o.y,o.r,'#ffffff',.5);else{cDisc(o.x,o.y,o.r,'#fff3c4',.12+.1*u);cRing(o.x,o.y,o.r,'#fff3c4',1,0,0);cRing(o.x,o.y,o.r+2+(1-u)*60,RED,.4+.5*u,24,t*.3);cNum(''+Math.ceil(o.dur-o.t),o.x,o.y-3,1);}}
    else{const u=(o.t*1.2)%1;cRing(o.x,o.y,150*(1-u)+20,'#7fd6e8',.5*u,18,t*.2);cRing(o.x,o.y,150*(1-(u+.5)%1)+20,'#7fd6e8',.3,18,-t*.2);}
  }
}

/* ---------- bosses ----------
   Every boss repositions on its own terms, telegraphs everything that can hurt, chains its moves, and has a short
   window after its signature move where it stands still (st 59, drawn as a pale ring at its feet). Enraged, the list
   of moves changes rather than only the numbers. When two bosses are up they take turns starting their attacks. */
const cad=e=>Math.max(.55,1-.1*e.emp)*(e.rg?.75:1)*(e.soft?1.25:1);   /* soft: the first boss of a player's first two runs rests longer */
function end(e,rest){e.st=0;e.tm=rest*cad(e);}
function winded(e,t){e.st=59;e.tm=t;e.air=0;e.sc=3;}
/* where the player will be in t seconds if they keep going (c.pvx/pvy is a smoothed velocity, see update()) */
function lead(t){const c=G.c,p=G.p;return[clamp(p.x+c.pvx*t,-B+30,B-30),clamp(p.y+c.pvy*t,-B+30,B-30)];}
/* how far a dash from x,y along dx,dy can go before the arena edge stops it */
function wallLen(x,y,dx,dy,len){const m=B-12;let L=len;if(dx>1e-6)L=Math.min(L,(m-x)/dx);else if(dx<-1e-6)L=Math.min(L,(-m-x)/dx);if(dy>1e-6)L=Math.min(L,(m-y)/dy);else if(dy<-1e-6)L=Math.min(L,(-m-y)/dy);return Math.max(0,L);}
function ringShots(e,n,v,d){const a0=R()*TAU;for(let i=0;i<n;i++)shot(e,a0+i/n*TAU,v,d);}
function gapRing(e,bd){const p=G.p,ga=Math.atan2(p.y-e.y,p.x-e.x)+rnd(-.5,.5);for(let i=0;i<22;i++){const a=i/22*TAU;let da=a-ga;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<.44)continue;shot(e,a,50,bd*.4,7);}}
function lash(e,bd,tx,ty){const p=G.p,a0=Math.atan2((ty===undefined?p.y:ty)-e.y,(tx===undefined?p.x:tx)-e.x),n=e.ln;for(let i=0;i<n;i++)tLine(e.x,e.y,a0+(i-(n-1)/2)*.3,270,5,.85,bd*.9);}
function dive(e,bd){const p=G.p,dx=p.x-e.x,dy=p.y-e.y,l=Math.hypot(dx,dy)||1,m=Math.min(l,180);e.sx=e.x;e.sy=e.y;e.tx=e.x+dx/l*m;e.ty=e.y+dy/l*m;tCirc(e.tx,e.ty,30,.8,bd);e.st=30;e.tm=.8;}
function skewer(e,bd){const p=G.p,a=Math.atan2(p.y-e.y,p.x-e.x);e.dx=Math.cos(a);e.dy=Math.sin(a);tLine(e.x,e.y,a,330,7,.6,bd);e.st=32;e.tm=.6;}
/* Bog Maw: a charge down a marked lane (it hurts by touch, so the lane is exactly its body width); stuck in the mud afterwards */
const MAWV=250;
function charge(e,wind,tx,ty){const p=G.p,a=Math.atan2((ty===undefined?p.y:ty)-e.y,(tx===undefined?p.x:tx)-e.x);e.dx=Math.cos(a);e.dy=Math.sin(a);
  e.len=wallLen(e.x,e.y,e.dx,e.dy,MAWV*.7);tLine(e.x,e.y,a,e.len,e.r,wind,0);e.st=60;e.tm=wind;}
/* Tallow King: melts and slides to the far side of you, leaving burning wax along the way */
function slide(e){const p=G.p,a0=Math.atan2(e.y-p.y,e.x-p.x)+Math.PI+rnd(-.9,.9),r=rnd(110,140);
  const tx=clamp(p.x+Math.cos(a0)*r,-B+30,B-30),ty=clamp(p.y+Math.sin(a0)*r,-B+30,B-30),dx=tx-e.x,dy=ty-e.y,l=Math.hypot(dx,dy)||1;
  e.dx=dx/l;e.dy=dy/l;e.len=wallLen(e.x,e.y,e.dx,e.dy,l);tLine(e.x,e.y,Math.atan2(dy,dx),e.len,8,.75,0);e.st=51;e.tm=.75;e.air=.01;}
/* Bell Diver: sinks, and surfaces where you are heading, ringing as he comes up */
function sink(e,bd){const q=lead(.7),p=G.p,a=R()*TAU;let x=q[0]+Math.cos(a)*18,y=q[1]+Math.sin(a)*18;if(Math.hypot(x-p.x,y-p.y)>150){x=p.x;y=p.y;}
  e.tx=x;e.ty=y;tCirc(x,y,28,1.05,bd*.8);e.st=43;e.tm=1.05;e.air=.01;}
/* First Bearer: carries the lantern straight through you; the light it leaves behind bursts sideways */
function carry(e,bd){const p=G.p,a=Math.atan2(p.y-e.y,p.x-e.x);e.dx=Math.cos(a);e.dy=Math.sin(a);e.len=wallLen(e.x,e.y,e.dx,e.dy,300);tLine(e.x,e.y,a,e.len,7,.7,bd);e.sx=e.x;e.sy=e.y;e.st=70;e.tm=.7;}
function startMove(e,mv,bd){
  const p=G.p,rg=e.rg,em=Math.min(3,e.emp);e.rest=1.5;
  if(mv==='lash'){e.st=10;e.vl=rg?2:1;e.ln=3+(rg?2:0)+Math.min(2,em)+(e.bid==='keeper'?2:0);e.tm=0;}
  else if(mv==='thicket'){const g0=R()*10|0;for(let i=0;i<10;i++){if((i-g0+10)%10<3)continue;const a=i/10*TAU;G.hz.push({x:p.x+Math.cos(a)*50,y:p.y+Math.sin(a)*50,sx:e.x,sy:e.y,r:14,t:0,fly:1,life:3.2,dmg:bd*.8,dead:false,kd:1});}e.st=10;e.vl=1;e.ln=3;e.tm=1.3;}
  else if(mv==='burrow'){e.st=11;e.tm=1.5;e.air=.01;e.sc=.01;e.vl=rg?2:1;}
  else if(mv==='rain'){const n=7+2*em+(rg?3:0),q=lead(1.1);for(let i=0;i<n;i++){const a=R()*TAU,r=i?rnd(20,90):0,cx=i&1?p.x:q[0],cy=i&1?p.y:q[1];tCirc(cx+Math.cos(a)*r,cy+Math.sin(a)*r,17,1.1,bd*.8,i*.1);}e.st=50;e.tm=1.3;e.rest=1.6;}
  else if(mv==='wheel'){tWheel(e,rg?4:3,230,(R()<.5?1:-1)*(rg?.6:.5),1.2,3.6,bd*.8);e.st=50;e.tm=4.8;e.rest=1.2;}
  else if(mv==='rings'){e.st=21;e.vl=(rg?3:2)+(em>1?1:0);e.sT=0;}
  else if(mv==='dive'){e.vl=rg?3:1;dive(e,bd);}
  else if(mv==='fan'){e.st=31;e.vl=3+(rg?1:0)+(em>1?1:0);e.sT=0;}
  else if(mv==='skewer'){e.vl=rg?3:2;skewer(e,bd);}
  else if(mv==='toll'){e.st=40;e.vl=(rg?4:3)+(em>1?1:0);e.sT=.7;e.ga=Math.atan2(p.y-e.y,p.x-e.x)+rnd(-.4,.4);e.gd=R()<.5?1:-1;tCirc(e.x,e.y,e.r+10,.7,0);}
  else if(mv==='undertow'){e.st=41;e.tm=3;e.sT=0;e.sa=R()*TAU;tPull(e,3);}
  else if(mv==='cross'){const q=rg?lead(.8):[p.x,p.y],x=q[0],y=q[1];tLine(x-300,y,0,600,8,1,bd*.9);tLine(x,y-300,Math.PI/2,600,8,1,bd*.9);if(rg||em){tLine(p.x-212,p.y-212,Math.PI/4,600,8,1,bd*.9,.7);tLine(p.x+212,p.y-212,Math.PI*.75,600,8,1,bd*.9,.7);}e.st=50;e.tm=rg||em?1.9:1.2;}
  else if(mv==='eclipse'){const a=R()*TAU,d=rnd(55,85);tSafe(clamp(p.x+Math.cos(a)*d,-B+50,B-50),clamp(p.y+Math.sin(a)*d,-B+50,B-50),40,3.2,bd*1.6);e.st=50;e.tm=3.4;e.rest=1;toast('Stand in the light');}
  /* Bog Maw */
  else if(mv==='charge'){e.vl=rg?3:1;charge(e,.9);}
  else if(mv==='volley'){e.st=64;e.vl=rg?4:3;e.sT=.2;}
  else if(mv==='spit'){const q=lead(1),a=Math.atan2(q[1]-p.y,q[0]-p.x),mvd=Math.hypot(q[0]-p.x,q[1]-p.y)>12,n=rg?6:4;
    for(let i=0;i<n;i++){let x,y;if(!i){x=p.x;y=p.y;}else if(mvd){x=p.x+Math.cos(a)*(i*34);y=p.y+Math.sin(a)*(i*34);}else{const b=(i-1)/(n-1)*TAU;x=p.x+Math.cos(b)*45;y=p.y+Math.sin(b)*45;}
      G.hz.push({x:clamp(x,-B+8,B-8),y:clamp(y,-B+8,B-8),sx:e.x,sy:e.y,r:20,t:0,fly:1+i*.08,life:4,dmg:bd*.5,dead:false});}e.st=50;e.tm=1;e.rest=1.6;}
  else if(mv==='ring'){const n=12+2*Math.min(8,G.bosses-1),a0=R()*TAU;for(let i=0;i<n;i++)shot(e,a0+i/n*TAU,55,bd*.4);if(rg)e.ra=a0+Math.PI/n;e.st=rg?65:50;e.tm=rg?.55:.6;e.rest=1.8;}
  else if(mv==='spiral'){e.st=63;e.tm=2.4;e.sT=0;e.sa=R()*TAU;}
  else if(mv==='brood'){if(G.en.length<680)for(let i=0;i<5;i++)mkEnemy(pickType(),e.x+rnd(-30,30),e.y+rnd(-30,30));e.flash=.2;e.st=50;e.tm=.4;e.rest=2;}
  /* Tallow King */
  else if(mv==='slide'){e.vl=rg?2:1;slide(e);}
  /* Bell Diver */
  else if(mv==='sink'){e.vl=rg?3:1;sink(e,bd);}
  /* First Bearer */
  else if(mv==='carry'){e.vl=e.fz>=2?2:1;carry(e,bd);}
}
/* how each one moves between attacks. 0: walks at you. 1: keeps its range. 2: circles you (the Heron). 3: the Maw prowls
   sideways at mid range, turning now and then. 4: the Widow stalks the spot you are walking to, and sidesteps. */
function idleMove(e,dt,dist,ux,uy,mode){
  if(mode===1){if(dist<85){e.x-=ux*e.spd*dt;e.y-=uy*e.spd*dt;return 0;}if(dist>150)return e.spd;e.x+=-uy*e.dir*e.spd*.6*dt;e.y+=ux*e.dir*e.spd*.6*dt;return 0;}
  if(mode===2){const rad=dist>125?1:dist<85?-1:0;e.x+=(ux*rad*.8-uy*e.dir)*e.spd*dt;e.y+=(uy*rad*.8+ux*e.dir)*e.spd*dt;return 0;}
  if(mode===3){if((e.tt=(e.tt||0)-dt)<=0){e.tt=rnd(1.6,2.8);e.dir=-e.dir;}const rad=dist>130?1:dist<80?-.6:.15,s=e.spd*(e.rg?1.5:1.25);e.x+=(ux*rad-uy*e.dir*.9)*s*dt;e.y+=(uy*rad+ux*e.dir*.9)*s*dt;return 0;}
  if(mode===4){const q=lead(1.1),dx=q[0]-e.x,dy=q[1]-e.y,l=Math.hypot(dx,dy)||1,s=e.spd*(e.rg?1.5:1.25);
    if((e.tt=(e.tt||0)-dt)<=0){e.tt=rnd(2,3);e.hop=.3;e.dir=-e.dir;}
    if(e.hop>0){e.hop-=dt;e.x+=-dy/l*e.dir*s*3.2*dt;e.y+=dx/l*e.dir*s*3.2*dt;}
    if(dist>55){e.x+=dx/l*s*dt;e.y+=dy/l*s*dt;}return 0;}
  return e.spd*(e.rg?1.25:1);
}
function busyOther(e){for(const o of G.c.bl)if(o!==e&&!o.dead&&o.st&&o.st!==59)return true;return false;}
function bossAI(e,dt,dist,ux,uy,bd){
  const cfg=BOSS[e.bid],p=G.p;let mode=cfg.move,list=cfg.mv;
  if(cfg.ph){const ph=e.hp<e.mhp*.33?2:e.hp<e.mhp*.66?1:0;if(ph>e.fz){e.fz=ph;e.q=0;e.flash=.3;e.rg=ph===2?1:0;gapRing(e,bd);sfx('boss');banner(ph===1?'He lifts the dead lantern':'The Hush speaks through him','',1);}list=cfg.ph[e.fz];mode=e.fz===1?2:0;}
  else if(!e.rg&&e.hp<e.mhp*.5){e.rg=1;e.flash=.3;e.q=0;toast(e.nm+' is enraged');sfx('boss');}
  if(e.rg&&cfg.rmv)list=cfg.rmv;
  e.tm-=dt;const s=e.st;
  if(!s){
    if(cfg.tp&&dist>250){const a=R()*TAU;e.tx=clamp(p.x+Math.cos(a)*95,-B+20,B-20);e.ty=clamp(p.y+Math.sin(a)*95,-B+20,B-20);tCirc(e.tx,e.ty,24,.9,bd*.7);e.st=42;e.tm=.9;e.air=.01;e.sc=.01;return 0;}
    if(dist>280)return Math.max(95,e.spd*3);   /* never fights from out of sight: it closes the distance first */
    if(e.tm<=0){if(busyOther(e))e.tm=.25;else{startMove(e,list[e.q++%list.length],bd);return 0;}}
    return idleMove(e,dt,dist,ux,uy,mode);}
  if(s===10){if(e.tm<=0){if(e.vl>0){e.vl--;if(e.vl&&e.bid==='widow'){const q=lead(.6);lash(e,bd,q[0],q[1]);}else lash(e,bd);e.tm=.95;}else end(e,1.5);}return 0;}
  if(s===11){const q=e.bid==='widow'?lead(.5):[p.x,p.y],dx=q[0]-e.x,dy=q[1]-e.y,l=Math.hypot(dx,dy);
    if(e.tm<=0||l<6){e.st=12;e.tm=.75;tCirc(e.x,e.y,36,.75,bd);return 0;}e.x+=dx/l*Math.min(l,115*dt);e.y+=dy/l*Math.min(l,115*dt);return 0;}
  if(s===12){if(e.tm<=0){e.air=0;e.sc=3;if(e.rg)ringShots(e,10,60,bd*.35);
    if(e.bid==='widow'){if(--e.vl>0){e.st=11;e.tm=1.1;e.air=.01;e.sc=.01;}else if(e.rg){e.st=10;e.vl=1;e.ln=3+Math.min(2,e.emp);e.tm=.35;}else winded(e,1.1);}else end(e,1.2);}return 0;}
  if(s===21){e.sT-=dt;if(e.sT<=0){if(e.vl>0){e.vl--;e.sT=.8;gapRing(e,bd);}else end(e,1.5);}return idleMove(e,dt,dist,ux,uy,mode)*.3;}
  if(s===30){const u=clamp(1-e.tm/.8,0,1);e.x=e.sx+(e.tx-e.sx)*u;e.y=e.sy+(e.ty-e.sy)*u;e.air=Math.sin(u*Math.PI)*40+.01;
    if(e.tm<=0){e.air=0;ringShots(e,10,60,bd*.35);G.fx.push({k:'ring',x:e.x,y:e.y,r:30,life:.25,max:.25,col:'#fff3c4'});if(--e.vl>0)dive(e,bd);else end(e,1.3);}return 0;}
  if(s===31){e.sT-=dt;if(e.sT<=0){if(e.vl>0){e.vl--;e.sT=.32;const a0=Math.atan2(uy,ux);for(let i=-2;i<=2;i++)shot(e,a0+i*.15,105,bd*.4,4);}else end(e,1.2);}return idleMove(e,dt,dist,ux,uy,mode);}
  if(s===32){if(e.tm<=0){e.st=33;e.tm=.55;}return 0;}
  if(s===33){e.x+=e.dx*560*dt;e.y+=e.dy*560*dt;if(e.tm<=0){if(--e.vl>0)skewer(e,bd);else end(e,1.4);}return 0;}
  if(s===40){e.sT-=dt;if(e.sT<=0){if(e.vl>0){e.vl--;e.sT=1.3;tWave(e.x,e.y,50,240,bd*.8,e.ga,.7);e.ga+=e.gd*.6;e.flash=.15;sfx('boss');}else end(e,1.4);}return 0;}
  if(s===41){p.x=clamp(p.x-ux*34*dt,-B+6,B-6);p.y=clamp(p.y-uy*34*dt,-B+6,B-6);e.sa+=dt*2.6;e.sT-=dt;if(e.sT<=0){e.sT=.14;shot(e,e.sa,52,bd*.35);shot(e,e.sa+Math.PI,52,bd*.35);}if(e.tm<=0)end(e,1.5);return 0;}
  if(s===42){if(e.tm<=0){e.x=e.tx;e.y=e.ty;e.air=0;e.sc=3;end(e,.8);}return 0;}
  /* Bell Diver: under water (43), then up with a toll whose gap is just to one side of you: step into it or dash through */
  if(s===43){e.sc=Math.max(.01,e.sc-dt*8);if(e.tm<=0){e.x=e.tx;e.y=e.ty;e.air=0;e.sc=3;e.flash=.2;sfx('boss');const a=Math.atan2(p.y-e.y,p.x-e.x);tWave(e.x,e.y,55,200,bd*.8,a+(R()<.5?1:-1)*rnd(.35,.85),.75);
    if(--e.vl>0){e.st=44;e.tm=.55;}else winded(e,1.2);}return 0;}
  if(s===44){if(e.tm<=0)sink(e,bd);return 0;}
  /* Tallow King: 51 melts down while the lane shows, 52 slides it, dropping wax fire every few paces */
  if(s===51){e.sc=Math.max(1.6,e.sc-dt*3);if(e.tm<=0){e.st=52;e.tm=e.len/210;e.lx=e.x;e.ly=e.y;}return 0;}
  if(s===52){e.x+=e.dx*210*dt;e.y+=e.dy*210*dt;if(Math.hypot(e.x-e.lx,e.y-e.ly)>11){e.lx=e.x;e.ly=e.y;if(G.c.bf.length<90)G.c.bf.push({x:e.x,y:e.y,r:8,t:0,life:e.rg?5:4,dmg:bd*.5,dead:false});}
    if(e.tm<=0){e.sc=3;e.air=0;if(--e.vl>0)slide(e);else if(e.rg){startMove(e,R()<.5?'rings':'rain',bd);}else winded(e,1.1);}return 0;}
  /* Bog Maw: 60 aims (the lane shows), 61 charges down it, then the next charge or stuck in the mud */
  if(s===60){e.flash=.05;if(e.tm<=0){e.st=61;e.tm=e.len/MAWV;}return 0;}
  if(s===61){e.x+=e.dx*MAWV*dt;e.y+=e.dy*MAWV*dt;if(e.tm<=0){if(--e.vl>0){const q=lead(.45);charge(e,.6,q[0],q[1]);}else if(e.rg){const n=10,a0=R()*TAU;for(let i=0;i<n;i++)shot(e,a0+i/n*TAU,60,bd*.4);winded(e,.9);}else winded(e,1.3);}return 0;}
  if(s===63){e.sa+=dt*4.5;e.sT-=dt;if(e.sT<=0){e.sT=.09;shot(e,e.sa,60,bd*.4);shot(e,e.sa+Math.PI,60,bd*.4);}if(e.tm<=0)end(e,1.5);return idleMove(e,dt,dist,ux,uy,mode)*.3;}
  if(s===64){e.sT-=dt;if(e.sT<=0){e.sT=.35;e.vl--;const a0=Math.atan2(uy,ux);for(let i=-3;i<=3;i++)shot(e,a0+i*.16,85,bd*.4);if(e.vl<=0)end(e,1.8);}idleMove(e,dt,dist,ux,uy,mode);return 0;}
  if(s===65){if(e.tm<=0){const n=12+2*Math.min(8,G.bosses-1);for(let i=0;i<n;i++)shot(e,e.ra+i/n*TAU,55,bd*.4);e.st=50;e.tm=.4;}return 0;}
  /* First Bearer: 70 shows the lane, 71 carries the lantern down it; the motes it drops burst out sideways */
  if(s===70){if(e.tm<=0){e.st=71;e.tm=e.len/520;}return 0;}
  if(s===71){e.x+=e.dx*520*dt;e.y+=e.dy*520*dt;if(e.tm<=0){const L=e.len,n=Math.max(2,L/30|0);for(let i=1;i<=n;i++){const x=e.sx+e.dx*L*i/n,y=e.sy+e.dy*L*i/n;for(const sg of[-1,1])G.c.dl.push({x:x,y:y,a:Math.atan2(e.dx*sg,-e.dy*sg),t:.45+i*.03,d:bd*.35,e:e});}
    if(--e.vl>0)carry(e,bd);else winded(e,.9);}return 0;}
  if(s===59){if(e.tm<=0)end(e,.45);return 0;}
  if(e.tm<=0)end(e,e.rest*(e.pace||1));return 0;
}
function champAI(e,dt,dist,ux,uy,bd){e.tm-=dt;if(e.tm<=0){const p=G.p;e.tm=3.2;if(dist<200){tCirc(p.x,p.y,24,.8,bd*.8);if(e.hp<e.mhp*.5)ringShots(e,10,55,bd*.3);}}return e.spd;}
function ai(e,dt,dist,ux,uy,dm){const sp=e.cai==='champ'?champAI(e,dt,dist,ux,uy,e.dmg*dm):bossAI(e,dt,dist,ux,uy,e.dmg*dm);
  if(e.x<-B+10)e.x=-B+10;else if(e.x>B-10)e.x=B-10;if(e.y<-B+10)e.y=-B+10;else if(e.y>B-10)e.y=B-10;return sp;}
function spawnBoss(id,emp,x,y){
  if(x===undefined){const q=ringPos();x=q[0];y=q[1];}
  const e=mkEnemy(id,x,y,{boss:true});e.bid=id;e.emp=emp;e.nm='The '+(emp?'Risen ':'')+BOSS[id].name;e.rg=0;
  if(id!=='maw'){e.fr=emp&&CSP[id].risen?CSP[id].risen:CSP[id];if(!FAST)cWarm(e.fr,3);}
  e.cai=id;e.q=id==='keeper'||id==='maw'?0:R()*3|0;e.st=0;e.tm=1.6;e.fz=0;e.rest=1.5;e.ln=3;e.gd=1;e.ga=0;
  G.c.bl.push(e);jBoss(id,0);return e;
}
function boss(){
  const c=G.c;if(!c)return false;const i=G.bosses;let a,b=null;
  if(i<5)a=spawnBoss(ROSTER[i],0);
  else{const emp=1+((i-5)/5|0);a=spawnBoss(ROSTER[i%5],emp);if(i%5===0)spawnBoss('maw',emp);if(i>=6)b=spawnBoss(ROSTER[(i+2)%5],emp-1);}
  G.bosses++;sfx('boss');
  banner(b?a.nm+' and '+b.nm.replace('The ','the '):a.nm,b?'They rise together':i<5?BOSS[a.bid].sub:'It has come back stronger');return true;
}
function bossName(n){const l=G.c.bl;if(!l.length)return'';if(l.length===1)return l[0].nm;if(l.length===2&&l[0].nm!==l[1].nm)return l[0].nm+' and '+l[1].nm.replace('The ','the ');return l[0].nm+' and '+(l.length-1)+' more';}

/* ---------- kills ---------- */
function onKill(e){
  const c=G.c;if(!c)return;
  if(c.has.bell&&!e.boss&&!e.elite&&++c.kc>=12&&!c.inT&&G.t>=c.bellT){c.kc=0;c.bellT=G.t+.6;c.inT=1;cbD=e.mhp*.5;G.fx.push({k:'ring',x:e.x,y:e.y,r:80,life:.3,max:.3,col:'#7fd6e8'});gridQ(e.x,e.y,80,tollCb);c.inT=0;}
  if(e.boss&&e.bid){const i=c.bl.indexOf(e);if(i>=0)c.bl.splice(i,1);c.bk++;c.seals++;jBoss(e.bid,1);
    if(page('b_'+e.bid,1))c.pq='b_'+e.bid;   /* the page shows once the kill has played out; a boss leaves a Bone Broker (game.js), no relic choice */
    if(e.bid==='keeper'){c.endQ=1;c.lh.lit=true;if(rec())J().ends++;}
    else if(c.seals===SEALS&&!c.lh.used){c.lh.open=true;banner('The lighthouse door is open','Carry the lantern to it',1);}
  }
  else if(e.ob&&!e.ob.dead){e.ob.x=e.x;e.ob.y=e.y;c.cn++;complete(e.ob);}
}

/* ---------- objectives ---------- */
const rateNow=m=>Math.min(110,(1.6+m*2.2+.06*m*m)*1.1*Math.pow(1.08,G.p.dread||0));
function complete(o){
  const c=G.c,m=G.t/60,d=OBJ[o.k];o.dead=true;c.on++;if(c.act===o)c.act=null;
  c.dn.push({k:o.k,x:o.hx,y:o.hy});if(c.dn.length>24)c.dn.shift();   /* what is left standing afterwards (drawn only) */
  G.fx.push({k:'ring',x:o.x,y:o.y,r:60,life:.5,max:.5,col:d.col});sfx('objective');G.shake=.2;
  const cv=3*(1+.25*m);for(let i=0;i<6;i++)drop('coin',o.x+rnd(-14,14),o.y+rnd(-14,14),cv);
  G.p.xp+=need(G.p.lv)*.75;   /* time spent here is not time spent levelling, so pay most of a level */
  c.nextOb=Math.max(c.nextOb,G.t)+50;c.rs.push({k:o.k,t:c.nextOb,dead:false});
  const tx=c.first[o.k]?'':page('o_'+o.k,1);c.first[o.k]=1;
  c.rq.push({n:o.k==='vault'?4:3,why:d.win,tx:tx,pid:'o_'+o.k});
}
function uncurse(){const c=G.c;if(!c.curse)return;c.curse=null;for(const e of G.en)if(e.cz){e.cz=0;e.spd/=1.25;e.dmg/=1.4;}}
function surge(o,dt,k){const m=G.t/60,cap=Math.min(680,(70+m*30)*1.5);o.acc+=dt*rateNow(m)*k;while(o.acc>=1){o.acc-=1;if(G.en.length<cap){const q=ringPos();mkEnemy(pickType(),q[0],q[1]);}}}
function objectives(dt){
  const c=G.c,p=G.p,m=G.t/60,calm=G.t<75; // nothing dangerous wakes in the first 75 seconds, so a new player cannot blunder into a fight they cannot win
  for(const o of c.ob){
    const d=Math.hypot(o.x-p.x,o.y-p.y),k=o.k;
    if(k==='beacon'){
      if(!o.st){if(d<44&&!calm){o.st=1;o.need=Math.min(50,25+m+1.5*c.on)/3;o.pr=0;o.mid=0;o.out=0;c.act=o;toast('Hold the beacon');sfx('boss');}}
      else{if(d<44){o.pr+=dt;o.out=0;}else{o.pr=Math.max(0,o.pr-dt*.5);o.out+=dt;if(o.out>10&&o.pr<=0){o.st=0;if(c.act===o)c.act=null;toast('The beacon goes cold');continue;}}
        surge(o,dt,.5);
        if(!o.mid&&o.pr>=o.need*.5){o.mid=1;const q=ringPos();mkEnemy(pickType(),q[0],q[1],{elite:true});}
        if(o.pr>=o.need){for(const e of G.en)if(!e.dead&&!e.boss&&!e.elite&&Math.abs(e.x-o.x)<150&&Math.abs(e.y-o.y)<150)kill(e);complete(o);}}}
    else if(k==='shrine'){
      if(o.st===0){if(d<14&&!c.curse&&!calm){o.st=1;o.t=35;o.k0=G.kills;o.q=Math.round(clamp(rateNow(m)*35*Math.min(.5,.3+.015*c.on),20,600));c.curse=o;c.act=o;toast('The shrine wakes. Kill '+o.q+' before it sleeps');sfx('boss');}}
      else if(o.st===1){o.t-=dt;surge(o,dt,.4);
        for(const e of G.en)if(!e.cz&&!e.boss){e.cz=1;e.spd*=1.25;e.dmg*=1.4;e.hp*=1.3;e.mhp*=1.3;}
        if(G.kills-o.k0>=o.q){uncurse();complete(o);}
        else if(o.t<=0){uncurse();o.st=2;o.t=45;if(c.act===o)c.act=null;toast('The shrine goes quiet. It will wake again');}}
      else{o.t-=dt;if(o.t<=0)o.st=0;}}
    else if(k==='lair'){
      if(!o.st){if(d<140&&!calm){o.st=1;c.act=o;const e=mkEnemy('champ',o.x,o.y,{elite:true}),f=1.5+.5*Math.min(9,c.cn);e.hp*=f;e.mhp=e.hp;e.cai='champ';e.ob=o;e.nm='Marked Champion';o.e=e;
          const n=Math.min(12,3+m|0);for(let i=0;i<n;i++)mkEnemy(pickType(),o.x+rnd(-40,40),o.y+rnd(-40,40));toast('A Marked champion wakes');sfx('boss');}}
      else if(o.e&&!o.e.dead){o.x=o.e.x;o.y=o.e.y;}
      else{o.st=0;o.e=null;o.x=o.hx;o.y=o.hy;if(c.act===o)c.act=null;}}   /* the champion vanished without dying: reset the lair */
    else if(k==='vault'){o.cost=Math.round(35*(1+.3*m)*(1+.4*c.vn));
      if(d<16){if(G.gold>=o.cost){o.ch+=dt;if(o.ch>=1.2){G.gold-=o.cost;c.vn++;sfx('coin');const n=2+Math.min(4,c.vn-1);for(let i=0;i<n;i++){const a=i/n*TAU;mkEnemy(pickType(),o.x+Math.cos(a)*95,o.y+Math.sin(a)*95,{elite:true});}toast('The vault opens. Its guards wake');complete(o);}}else o.ch=0;}
      else o.ch=0;}
    else if(d<12){o.dead=true;c.sn++;page('s'+c.sn);G.rerolls++;sfx('pick');puff(o.x,o.y,'#63d6c1',10);}
  }
  const lh=c.lh;if(lh.open&&!lh.used&&Math.hypot(lh.x-p.x,lh.y-p.y)<24){lh.used=true;const e=spawnBoss('keeper',0,lh.x,clamp(lh.y-70,-B+20,B-20));sfx('boss');banner(e.nm,BOSS.keeper.sub);}
  for(const r of c.rs)if(!r.dead&&G.t>=r.t){r.dead=true;addOb(r.k,0,0,260);}
}

/* ---------- rewards ---------- */
let choices=[],rwd=null;
function rollReward(n){
  const c=G.c,out=[];
  if(c.rel.length<SLOTS){const pool=RID.filter(id=>!c.has[id]);while(out.length<n&&pool.length)out.push({t:'r',id:pool.splice(R()*pool.length|0,1)[0]});}
  if(!out.length){const pool=cardPool().filter(k=>!k.isNew&&!k.fixed);while(out.length<3&&pool.length){const k=pool.splice(R()*pool.length|0,1)[0];k.n=5;out.push({t:'o',card:k});}}
  return out;
}
function openReward(){
  const c=G.c;rwd=c.rq.shift();choices=rollReward(rwd.n);
  if(!choices.length){G.p.hp=G.p.mhp;return;}
  if(FAST){const f=window.__lfRelic;let i=f?f(choices.map(x=>x.t==='r'?x.id:'oil:'+x.card.id),G)|0:0;if(!choices[i])i=0;take(i);return;}
  state='relic';for(const k in keys)keys[k]=false;joy.on=false;joy.x=joy.y=0;sfx('objective');
  const pn=ui.rs.firstChild,oil=choices[0].t==='o';
  pn.children[0].textContent=rwd.why;pn.children[1].textContent=rwd.tx||'';pn.children[1].classList.toggle('hidden',!rwd.tx);
  pn.children[2].textContent=oil?'Your hands are full. Take lantern oil instead: five levels at once.':'Choose a relic. It lasts for this run only. You can carry '+SLOTS+' ('+c.rel.length+' so far).';
  const cs=pn.children[3];cs.textContent='';cs.style.gridTemplateColumns=choices.length>3?'repeat(auto-fit,minmax(170px,1fr))':'';
  choices.forEach((x,i)=>{const b=el('button','card '+(oil?'r3':'relic'));b.type='button';b.id='relic'+i;const top=el('div','top'),im=el('img','px');im.alt='';
    let d,ic,tag;if(oil){d=x.card.t==='w'?WEAPONS[x.card.id]:PASSIVES[x.card.id];ic=d.icon;tag='Lantern oil  ·  +5 levels';}else{d=RELICS[x.id];ic=CRI[x.id];tag='Relic';}
    im.src=url(ic);top.append(im,el('b','',d.name),el('kbd','',i+1));b.append(top,el('div','tag',tag),el('div','',d.desc));b.addEventListener('click',()=>pick(i));cs.append(b);});
  ui.rs.classList.remove('hidden');
}
function take(i){const x=choices[i];if(x.t==='r')addRelic(x.id);else applyCard(x.card);choices=[];}
function pick(i){if(state!=='relic'||!choices[i])return;take(i);sfx('relic');ui.rs.classList.add('hidden');state='play';lastT=0;G.fx.push({k:'ring',x:G.p.x,y:G.p.y,r:30,life:.3,max:.3,col:'#f4b740'});}
function openEnding(){
  const c=G.c;c.endQ=0;c.ended=1;if(rec())save();
  if(FAST)return;
  state='ending';for(const k in keys)keys[k]=false;joy.on=false;joy.x=joy.y=0;
  const pn=ui.en.firstChild,body=pn.children[1];body.textContent='';for(const l of ENDING)body.append(el('p','',l));
  pn.children[2].textContent=HEROES[G.hero].name+' reached the lamp in '+clock(G.t)+'. The marsh does not end. You can keep walking, and see how deep it goes.';
  ui.en.classList.remove('hidden');
}
function endGo(){if(state!=='ending')return;ui.en.classList.add('hidden');state='play';lastT=0;}
addEventListener('keydown',e=>{if(e.repeat)return;
  if(state==='relic'){const m=/^(?:Digit|Numpad)([1-4])$/.exec(e.code);if(m)pick(m[1]-1);}
  else if(state==='ending'&&e.code==='Enter')endGo();
  else if(e.code==='Escape'&&ui)ui.jn.classList.add('hidden');});

/* ---------- per-frame ---------- */
const DIRS=['east','south-east','south','south-west','west','north-west','north','north-east'];
function tracker(){
  const c=G.c,p=G.p;let o=c.act&&!c.act.dead?c.act:null,title='',txt='',f=-1;
  if(o){const d=OBJ[o.k];title=d.name;
    if(o.k==='beacon'){txt=Math.hypot(o.x-p.x,o.y-p.y)<44?'Hold the ring: '+Math.ceil(o.need-o.pr)+' s':'Get back in the ring';f=o.pr/o.need;}
    else if(o.k==='shrine'){txt='Kills '+Math.min(o.q,G.kills-o.k0)+' / '+o.q+'   ·   '+Math.ceil(o.t)+' s left';f=(G.kills-o.k0)/o.q;}
    else{txt='Hunt it down';f=o.e?o.e.hp/o.e.mhp:1;}}
  else if(c.lh.open&&!c.lh.used){title='The Lighthouse';txt='The door is open. '+where(c.lh);}
  else{let bd=1e9;for(const q of c.ob){if(q.k==='stone'||q.st===2)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;o=q;}}
    if(o){const d=OBJ[o.k];title=d.name;txt=o.k==='vault'&&bd<70?(G.gold>=o.cost?'Stand at the door: '+o.cost+' gold':'Needs '+o.cost+' gold'):bd<70?d.hint:where(o);}}
  const s=title+'|'+txt+'|'+(f<0?'':Math.round(f*50))+'|'+c.seals;
  if(s===ui.last)return;ui.last=s;ui.tb.textContent=title;ui.ts.textContent=txt;ui.bar.classList.toggle('hidden',f<0);if(f>=0)ui.bf.style.width=Math.round(clamp(f,0,1)*100)+'%';
  const n=Math.min(c.seals,SEALS),note=c.lh.lit?'lamp lit':c.seals>=SEALS?'door open':'';ui.tm.title='Seals '+n+' / '+SEALS;
  if(ui.tm.childElementCount!==SEALS+1){ui.tm.textContent='';for(let i=0;i<SEALS;i++){const im=el('img','px');im.alt='';ui.tm.append(im);}ui.tm.append(el('span'));}
  for(let i=0;i<SEALS;i++){const im=ui.tm.children[i],u=url(CSP.seal[i<n?0:1]);if(im.dataset.u!==(i<n?'1':'0')){im.dataset.u=i<n?'1':'0';im.src=u;}}
  ui.tm.lastChild.textContent=note||'Seals '+n+' / '+SEALS;
}
function where(o){const p=G.p,dx=o.x-p.x,dy=o.y-p.y;return Math.round(Math.hypot(dx,dy)/10)*10+' paces '+DIRS[Math.round(Math.atan2(dy,dx)/(Math.PI/4))&7];}
function update(dt){
  const c=G.c,p=G.p,h=c.has;
  const mv=p.x!==c.lx||p.y!==c.ly;if(dt>0){const k=Math.min(1,dt*5);c.pvx+=((p.x-c.lx)/dt-c.pvx)*k;c.pvy+=((p.y-c.ly)/dt-c.pvy)*k;}c.lx=p.x;c.ly=p.y;c.stillT=mv?0:c.stillT+dt;
  if(c.nr){let dm=1;if(h.glass)dm*=2;if(h.lone)dm*=1+.35*Math.max(0,6-G.wp.length);if(h.iron)dm*=1+clamp((p.mhp-100)/400,0,2);if(h.miser)dm*=1+Math.min(1.5,G.gold/1000);if(h.still&&c.stillT>=.5)dm*=2.2;c.dm=dm;
    if(h.spurs)p.cdMul=mv?c.cdBase/1.35:c.cdBase;
    if(h.cold){cbDt=dt;gridQ(p.x,p.y,60*p.area,coldCb);}
    if(c.inv2>0){c.inv2-=dt;if(p.inv<.2)p.inv=.2;}
    if(c.echo.length){for(const q of c.echo){q.t-=dt;if(q.t<=0){q.dead=true;if(G.wp.indexOf(q.w)>=0){const s=WEAPONS[q.w.id].st(q.w.lv);s.dmg*=.6;FIRE0[q.w.id](q.w,s,p);}}}comp(c.echo);}
    if(h.trail){if(p.dashT>0&&Math.hypot(p.x-c.tx,p.y-c.ty)>11){c.tx=p.x;c.ty=p.y;if(c.tr.length<18)c.tr.push({x:p.x,y:p.y,life:3,tick:0,dead:false});}
      if(c.tr.length){cbD=bestDmg()*2*p.might*p.rot*dm;for(const q of c.tr){q.life-=dt;q.tick-=dt;if(q.life<=0)q.dead=true;else if(q.tick<=0){q.tick=.35;gridQ(q.x,q.y,15,trailCb);}}comp(c.tr);}}
  }
  objectives(dt);teles(dt);
  comp(c.ob);comp(c.tl);comp(c.rs);comp(c.bf);comp(c.dl);
  if(state!=='play')return;
  if(!FAST&&(c.trkT-=dt)<=0){c.trkT=.2;tracker();}
  if(G.t<G.holdT)return;   /* nothing pops up until a boss's death has played out */
  if(c.pq){showPage(c.pq);c.pq=0;}
  if(c.endQ)openEnding();else if(c.rq.length)openReward();
}
function comp(a){let j=0;for(let i=0;i<a.length;i++)if(!a[i].dead)a[j++]=a[i];a.length=j;}

/* ---------- drawing (world units, through the helpers at the end of content_art.js) ----------
   Three passes, called from draw() in game.js: ground() under the actors (structures, warnings, things lying on the
   ground), draw() over them (strikes as they land, fire, bars, numbers), hud() in screen space (edge pointers). */
const RED='#ff6a55',PALE='#fff3c4';
function frame(e,T){
  let fr=e.fr;const id=e.bid||e.type,s=e.st;
  if(id==='maw'){const c=fr.cyc||4;let i=((T*(fr.fps||5)+e.ph*3)|0)%c;if(s===60)i=c;else if(s===61||s===63||s===64)i=c+1;return fr[i];}
  if(id==='keeper')fr=e.fz>=2?fr.rage:e.fz===1?fr.mid:fr;else if(e.rg&&fr.rage)fr=fr.rage;
  let i=((T*(fr.fps||5)+e.ph*3)|0)&3;
  if(id==='widow'){if(s===10)i=4;}
  else if(id==='tallow'){if(s===50||s===21||s===51||s===52)i=4;}
  else if(id==='heron'){if(s===30)i=4;else if(s===32)i=5;else if(s===33)i=6;else if(s===31)i=7;}
  else if(id==='bell'){if(s===40)i=4;else if(s===41||s===42||s===43||s===50)i=5;}
  else if(id==='keeper'){if(s&&s!==30&&s!==33)i=4;}
  else if(id==='champ'){if(e.tm>2.4)i=4;}
  return fr[i];
}
function telesGround(t){
  const c=G.c,fxv=META.fx;
  for(const o of c.tl){if(o.t<0)continue;const k=o.k;
    if(k===0){if(o.done)continue;const u=o.t/o.dur;cBand(o.x,o.y,o.dx,o.dy,-o.w,o.len,o.w,RED,.1+.1*u);cBand(o.x,o.y,o.dx,o.dy,-o.w,-o.w+(o.len+o.w)*u,o.w,RED,.22);
      cDash(o.x,o.y,o.dx,o.dy,0,o.len,1,RED,.5+.5*u,8,t*40);}
    else if(k===1){if(o.done||!cSee(o.x,o.y,o.r+2))continue;const u=o.t/o.dur;if(o.dmg>0){cDisc(o.x,o.y,o.r,RED,.1);cDisc(o.x,o.y,o.r*u,RED,.22);}cRing(o.x,o.y,o.r,RED,.55+.45*u,10,t*.5,1.6);}
    else if(k===3){if(o.t>=o.warm)continue;const u=o.t/o.warm;for(let i=0;i<o.arms;i++){const a=o.a+i*TAU/o.arms,dx=Math.cos(a),dy=Math.sin(a);cBand(o.x,o.y,dx,dy,o.e.r,o.len,3,RED,.1+.14*u);cDash(o.x,o.y,dx,dy,o.e.r,o.len,1,RED,.45+.5*u,7,t*30);}}
    else if(k===4){if(o.done)continue;const u=Math.min(1,o.t/o.dur);cDisc(o.x,o.y,o.r,PALE,.16+.1*u);cRing(o.x,o.y,o.r,PALE,1,0,0,1.6);cRing(o.x,o.y,o.r+3+(1-u)*60,RED,.45+.5*u,24,t*.3,1.6);
      if(fxv>.3)cGlow(GLOW.lamp,o.x,o.y,.5);}
    else if(k===5){const u=REDUCED?.5:(o.t*1.2)%1;cRing(o.x,o.y,150*(1-u)+20,'#7fd6e8',.3+.5*u,18,t*.2,1.6);cRing(o.x,o.y,150*(1-(u+.5)%1)+20,'#7fd6e8',.3+.5*((u+.5)%1),18,-t*.2,1.6);}
  }
}
function telesTop(t){
  const c=G.c,fl=REDUCED?0:(t*9|0);
  for(const o of c.tl){if(o.t<0)continue;const k=o.k;
    if(k===0){if(!o.done)continue;const f=Math.max(0,1-(o.t-o.dur)/.22);cBand(o.x,o.y,o.dx,o.dy,-o.w,o.len,o.w,PALE,.85*f);cBand(o.x,o.y,o.dx,o.dy,-o.w,o.len,o.w*.4,'#ffffff',f);}
    else if(k===1){if(o.done){const f=Math.max(0,1-(o.t-o.dur)/.22);cDisc(o.x,o.y,o.r,PALE,.6*f);cRing(o.x,o.y,o.r,'#ffffff',f,0,0,1.6);}}
    else if(k===2){cArc(o.x,o.y,o.r,'#7fd6e8',.95,o.ga,o.gw,2.6);cArc(o.x,o.y,o.r+.6,'#eaffff',.9,o.ga,o.gw,1);}
    else if(k===3){if(o.t<o.warm)continue;const f=Math.min(1,(o.warm+o.dur-o.t)*3);
      for(let i=0;i<o.arms;i++){const a=o.a+i*TAU/o.arms,dx=Math.cos(a),dy=Math.sin(a);cBand(o.x,o.y,dx,dy,o.e.r,o.len,3,'#e2553e',.5*f);cBand(o.x,o.y,dx,dy,o.e.r,o.len,1.1,PALE,.9*f);
        ctx.globalAlpha=f;for(let q=o.e.r+4,n=i;q<o.len;q+=9,n++){const x=o.x+dx*q,y=o.y+dy*q;if(cSee(x,y,6))ds(SP.flame[(fl+n*3)&3],x,y-3);}ctx.globalAlpha=1;}}
    else if(k===4){if(o.done)cDisc(o.x,o.y,o.r,'#ffffff',.5*Math.max(0,1-(o.t-o.dur)/.3));else cNum(''+Math.ceil(o.dur-o.t),o.x,o.y-3,1);}
  }
}
const OBY={beacon:-10,shrine:-8,lair:-8,vault:-6,stone:-4},OBW={beacon:16,shrine:16,lair:18,vault:26,stone:10};
function ground(cx,cy){
  const c=G.c;if(!c)return;cView(cx,cy);const p=G.p,t=G.t,ft=REDUCED?0:t,fxv=META.fx;
  for(const o of c.dn){if(!cSee(o.x,o.y,40))continue;const k=o.k;cShadow(o.x,o.y+4,OBW[k]);
    if(k==='beacon'){cSpr(CSP.beacon[1+(((ft*8+o.x)|0)&3)],o.x,o.y+OBY.beacon);}
    else cSpr(k==='shrine'?CSP.shrine[3]:k==='lair'?CSP.lair[2]:CSP.vault[1],o.x,o.y+OBY[k]);}
  for(const o of c.ob){if(!cSee(o.x,o.y,60))continue;const k=o.k;
    if(k==='lair'){if(!o.st){cShadow(o.x,o.y+4,OBW.lair);cSpr(CSP.lair[(ft*1.5+o.x|0)&1],o.x,o.y+OBY.lair);}else if(o.e&&!o.e.dead)cRing(o.e.x,o.e.y+4,o.e.r+5,'#ff7a3a',.85,8,t*.3,1.4);continue;}
    cShadow(o.x,o.y+4,OBW[k]);
    if(k==='beacon'){const on=o.st&&o.pr>0;cRing(o.x,o.y,44,'#f4b740',o.st?.9:.45,18,t*.05,1.4);cSpr(CSP.beacon[on?1+((ft*8|0)&3):0],o.x,o.y+OBY.beacon);}
    else if(k==='shrine'){if(o.st===1){cRing(o.x,o.y,17+(REDUCED?0:Math.sin(t*6)*2),'#b79cff',.85,0,0,1.4);}cSpr(CSP.shrine[o.st===1?1+((ft*3|0)&1):0],o.x,o.y+OBY.shrine,false,1,o.st===2?.5:1);}
    else if(k==='vault'){cRing(o.x,o.y,16,'#7fd6e8',o.ch>0?.9:.35,10,t*.1,1.2);cSpr(CSP.vault[0],o.x,o.y+OBY.vault);}
    else cSpr(CSP.stone[(ft*1.2+o.x|0)&1],o.x,o.y+OBY.stone);}
  const lh=c.lh;if(cSee(lh.x,lh.y,70)){cShadow(lh.x,lh.y+4,38);if(lh.open&&!lh.used)cRing(lh.x,lh.y,24,PALE,.9,12,t*.2,1.4);cSpr(CSP.light[lh.lit?2+((ft*4|0)&1):lh.open?1:0],lh.x,lh.y-26);}
  for(const q of c.tr)if(cSee(q.x,q.y,8))cSpr(SP.flame[((ft*7+q.x)|0)&3],q.x,q.y-2,false,1,Math.min(1,q.life));
  telesGround(t);
  for(const f of c.bf)if(cSee(f.x,f.y,12)){const al=Math.min(1,(f.life-f.t)*1.5);cDisc(f.x,f.y,f.r,'#e2553e',.2*al);cSpr(SP.flame[((ft*8+f.x)|0)&3],f.x-2,f.y-2,false,1,al);cSpr(SP.flame[((ft*8+f.y+2)|0)&3],f.x+2.5,f.y,false,1,al);}
  for(const e of c.bl){if(e.st===59&&cSee(e.x,e.y,40)){const fy=e.d.fy?e.d.fy*e.sc:e.d.spr[0].h*e.sc/2-1;cRing(e.x,e.y+fy*.7,e.r+2,PALE,.55+.3*Math.sin(t*10),6,t*.6,1.4);}
    if(e.bid==='bell'&&e.st===43&&cSee(e.x,e.y,40)){cRing(e.x,e.y+8,10+(1-e.sc/3)*22,'#7fd6e8',.7,10,t*.3,1.4);}}
  for(const e of c.bl)if((e.st===11||e.st===12)&&cSee(e.x,e.y,20)){cShadow(e.x,e.y+3,22);cSpr(CSP.mound[(ft*8|0)&1],e.x,e.y);}
  if(c.has.still&&c.stillT>=.5)cRing(p.x,p.y+6,9,'#63d6c1',.75,6,t*.4,1.2);
}
function draw(cx,cy){
  const c=G.c;if(!c)return;const t=G.t,fxv=META.fx;
  telesTop(t);
  for(const d of c.dl)if(cSee(d.x,d.y,8)){cSpr(CSP.mote[(t*8|0)&1],d.x,d.y);const L=6+(1-Math.min(1,d.t/.45))*8;cDash(d.x,d.y,Math.cos(d.a),Math.sin(d.a),3,L,1,RED,.75,3,0);}
  for(const o of c.ob){if(!cSee(o.x,o.y,60))continue;const k=o.k;
    if(k==='beacon'){if(o.st){bar(o.x-12,o.y+7,24,o.pr/o.need,'#f4b740','#ffe08a');if(o.pr>0&&fxv>.05)cGlow(GLOW.gold,o.x,o.y-18,.5);}}
    else if(k==='vault'){const s=''+o.cost,w=s.length*FW/Z;cSpr(SP.coin.fr[0],o.x-w/2-3,o.y-20);cNum(s,o.x+3,o.y-23,G.gold>=o.cost?1:2);if(o.ch>0)bar(o.x-10,o.y+6,20,o.ch/1.2,'#7fd6e8','#c8f4ff');}}
  if(fxv>.05){for(const o of c.dn)if(o.k==='beacon'&&cSee(o.x,o.y,40))cGlow(GLOW.gold,o.x,o.y-18,.5);
    const lh=c.lh;if(lh.lit&&cSee(lh.x,lh.y,120)){const a=REDUCED?.6:t*.5,lx=lh.x,ly=lh.y-47;cGlow(GLOW.lamp,lx,ly,.9);
      if(fxv>.3){ctx.globalCompositeOperation='lighter';for(const s of[0,Math.PI]){const b=a+s,x1=lx+Math.cos(b-.16)*170,y1=ly+Math.sin(b-.16)*60,x2=lx+Math.cos(b+.16)*170,y2=ly+Math.sin(b+.16)*60;cQuad(lx,ly-1,x1,y1,x2,y2,lx,ly+1,'#ffd890',.06*fxv);}ctx.globalCompositeOperation='source-over';}}}
}
function hud(cx,cy){
  const c=G.c;if(!c)return;const lh=c.lh;
  if(c.act&&!c.act.dead)pointer(c.act.x-cx,c.act.y-cy,OBJ[c.act.k].col);
  if(lh.open&&!lh.used)pointer(lh.x-cx,lh.y-cy,'#ffffff');
}
/* g is the minimap's own canvas; mx,my turn world positions into its pixels; d is the size of one marker */
function minimap(mx,my,g,d){
  const c=G.c;if(!c)return;const h=d>>1,s=Math.max(1,d-1);
  for(const o of c.ob){if(o.st===2)continue;const x=mx(o.x),y=my(o.y);if(o.k==='stone'){g.fillStyle=OBJ.stone.col;g.fillRect(x-(s>>1),y-(s>>1),s,s);continue;}
    g.fillStyle='#060b0a';g.fillRect(x-h-1,y-h-1,d+2,d+2);g.fillStyle=OBJ[o.k].col;g.fillRect(x-h,y-h,d,d);}
  const lh=c.lh,x=mx(lh.x),y=my(lh.y);g.fillStyle='#060b0a';g.fillRect(x-h-1,y-d-1,d+2,2*d+2);g.fillStyle=lh.lit||(lh.open&&((G.t*3|0)&1))?'#ffffff':lh.open?'#f4b740':'#7c8a88';g.fillRect(x-h,y-d,d,2*d);
}

/* ---------- lists, game over, journal ---------- */
function buildList(elm){
  const c=G.c;if(!c)return;
  for(const id of c.rel){elm.append(el('span','',RELICS[id].name),el('b','','Relic'),el('i','',RELICS[id].desc));}
  if(c.rd>0)elm.append(el('span','','Relic damage'),el('b','',''),el('i','',fmt(c.rd)));
}
function over(){
  const c=G.c;if(!c)return;uncurse();
  if(rec()){const j=J();j.deep=Math.max(j.deep,G.t/60|0);}
  if(FAST)return;
  for(const s of[ui.rs,ui.en])s.classList.add('hidden');ui.b.classList.remove('on');ui.pg.classList.remove('on');
  ui.ov.textContent='Bosses beaten '+c.bk+'  ·  Objectives '+c.on+'  ·  Relics '+c.rel.length+'  ·  Pages '+c.np+'  ·  Seals '+Math.min(c.seals,SEALS)+' / '+SEALS+(c.ended?'  ·  The lamp is lit':'');
  $('over').querySelector('h2').textContent=c.ended?'The lamp stays lit':'The lantern goes dark';
}
function openJournal(){
  const j=J(),body=ui.jn.querySelector('.jbody');body.textContent='';
  const sec=(t,n)=>{body.append(el('h3','',t+(n?'  '+n:'')));const d=el('div','jlist');body.append(d);return d;};
  const st=el('div','stats');for(const[l,v]of[['Deepest minute',j.deep|0],['Lamps lit',j.ends|0],['Relics found',RID.filter(id=>j.r[id]).length+' / '+RID.length],['Pages read',PID.filter(id=>j.p[id]).length+' / '+PID.length]]){const d=el('div');d.append(el('b','',v),el('span','',l));st.append(d);}
  body.append(st);
  SP.maw[0].iconZ=4;let d=sec('Bosses');d.className='jlist jboss';
  for(const id of BID){const r=Array.isArray(j.b[id])?j.b[id]:[0,0],met=+r[0]||0,won=+r[1]||0,row=el('div','jrow'+(met?'':' unk'));const im=el('img','px');im.alt='';im.src=url((id==='maw'?SP.maw:CSP[id])[0]);
    const tx=el('div');tx.append(el('b','',met?'The '+BOSS[id].name:'???'),el('small','',met?BOSS[id].sub+'.  Met '+met+', beaten '+won+'.':'Not yet met. Go deeper.'));row.append(im,tx);d.append(row);}
  d=sec('Relics');
  for(const id of RID){const has=!!j.r[id],row=el('div','jrow'+(has?'':' unk'));const im=el('img','px');im.alt='';im.src=url(CRI[id]);const tx=el('div');tx.append(el('b','',has?RELICS[id].name:'???'),el('small','',has?RELICS[id].desc:'Not yet found.'));row.append(im,tx);d.append(row);}
  d=sec('Pages');d.className='jpages';
  PID.forEach((id,i)=>{const has=!!j.p[id],row=el('p',has?'':'dim');row.append(el('b','',(i+1)+'. '+(has?PAGES[id][0]:'???')+'  '),document.createTextNode(has?PAGES[id][1]:'Not yet found.'));d.append(row);});
  ui.jn.classList.remove('hidden');ui.jn.scrollTop=0;
}

return{newGame:newGame,update:update,ground:ground,draw:draw,hud:hud,frame:frame,minimap:minimap,ai:ai,boss:boss,bossName:bossName,onKill:onKill,hurt:hurtHook,hit:hitHook,dash:dashHook,recalc:recalcHook,buildList:buildList,over:over,
  pick:pick,endGo:endGo,choices:()=>choices,addRelic:addRelic,spawnBoss:spawnBoss,openJournal:openJournal,RELICS:RELICS,BOSS:BOSS,OBJ:OBJ,PAGES:PAGES,SLOTS:SLOTS,SEALS:SEALS};
})();
/* game.js ran newGame() before this file loaded; give that first state its content too */
if(G&&!G.c)LFC.newGame();
