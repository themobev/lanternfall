'use strict';
/* feats.js: run goals, and the looks they unlock. Loaded after daily.js.
   A feat is earned during or at the end of a single run; nothing carries over except the record itself and
   cosmetic choices: a lantern light colour, a cloak colour per bearer, and a title shown on the leaderboard.
   No feat, look or title touches any number in a run.
   Saved in META: fe {feat id: time earned}, fp {feat id: best progress}, fs {h5: bearers who reached 5 minutes},
   cos {l: lantern colour, c: {bearer index: cloak id}, t: title id}.
   Per-run tracking lives in G.ff (so every run starts fresh). Earned feats are announced one at a time with the
   game's own toast and listed on the game-over screen.
   Wraps (no edits in game.js): newGame, update, gameOver, hitPlayer, buy, buildWorldArt. */
window.LFF=(function(){
const el=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!==undefined)d.textContent=txt;return d;};
const rec=()=>!window.__god||window.__jr;
const BNAME={maw:'Bog Maw',widow:'Reed Widow',tallow:'Tallow King',heron:'Stilt Heron',bell:'Bell Diver',keeper:'First Bearer'};
const bn=id=>{const b=window.LFC&&LFC.BOSS&&LFC.BOSS[id];return'the '+(b&&b.name||BNAME[id]);};

/* ---------- looks ---------- */
const LAMPS={amber:{n:'Amber',rgb:[255,176,84]},pale:{n:'Candle white',rgb:[255,232,196]},gold:{n:'Beacon gold',rgb:[255,212,84]},
  rose:{n:'Tallow rose',rgb:[255,128,128]},witch:{n:'Marsh green',rgb:[150,232,150]},moth:{n:'Moth blue',rgb:[140,184,255]}};
const CLOAKS={'':{n:'Own colours'},ochre:{n:'Ochre',c:['#b08a2e','#7a5e1c']},plum:{n:'Plum',c:['#7a3a5a','#542640']},night:{n:'Night',c:['#34406a','#222a48']},
  ash:{n:'Ash',c:['#7c8682','#545c59']},bone:{n:'Bone',c:['#c9bd9e','#948a6e']}};
const TITLES={wayfarer:'Wayfarer',reader:'Reader',deep:'Deepwalker',dread:'Dreadwalker',wick:'Single Wick',calm:'Unhurried',thrift:'Thrifty',
  heir:'Heir',unbowed:'Unbowed',keeper:'Lamp Keeper',nightly:'Nightly'};

/* ---------- the feats ----------
   ok(r) is checked a few times a second during a run and once at its end (r.over); pr(r) gives [now, goal] for
   feats that count something, and the best value ever reached is kept for the list. t is the tier: 1 early, 2 a
   real goal, 3 a long one. rw is the look it unlocks, if any. */
const G5=(m,h)=>r=>r.h===h&&r.m>=m;
const FEATS=[
  {g:'First steps',id:'first',n:'First light',c:'Finish a run.',t:1,ok:r=>r.over,rw:['title','wayfarer']},
  {g:'First steps',id:'m5',n:'Past the reeds',c:'Survive 5 minutes.',t:1,ok:r=>r.m>=5,pr:r=>[r.m|0,5]},
  {g:'First steps',id:'lv20',n:'Well read',c:'Reach level 20 in one run.',t:1,ok:r=>r.lv>=20,pr:r=>[r.lv,20]},
  {g:'First steps',id:'k1k',n:'Thinning the fen',c:'Defeat 1,000 foes in one run.',t:1,ok:r=>r.k>=1000,pr:r=>[r.k,1000],rw:['lamp','pale']},
  {g:'First steps',id:'shop',n:'Fair trade',c:'Buy something from a merchant.',t:1,ok:r=>r.buy},
  {g:'First steps',id:'well',n:'Clear water',c:'Drink from a healing well.',t:1,ok:r=>r.well},
  {g:'Bearers',id:'wick',n:'Lampwright',c:'Survive 10 minutes as Wick.',t:2,ok:G5(10,0),rw:['cloak','ochre']},
  {g:'Bearers',id:'bryn',n:'Reedcutter',c:'Survive 10 minutes as Bryn.',t:2,ok:G5(10,1),rw:['cloak','plum']},
  {g:'Bearers',id:'oda',n:'Mothkeeper',c:'Survive 10 minutes as Oda.',t:2,ok:G5(10,2),rw:['cloak','night']},
  {g:'Bearers',id:'sel',n:'Stormcaller',c:'Survive 10 minutes as Sel.',t:2,ok:G5(10,3),rw:['cloak','ash']},
  {g:'Bearers',id:'four',n:'Four lanterns',c:'Survive 5 minutes with every bearer.',t:2,ok:()=>bits(META.fs.h5)>=4,pr:()=>[bits(META.fs.h5),4],rw:['cloak','bone']},
  {g:'Bosses',id:'b_maw',n:'Well stopped',c:'Defeat the Bog Maw.',t:1,ok:r=>r.beat.maw},
  {g:'Bosses',id:'b_widow',n:'Unwoven',c:'Defeat the Reed Widow.',t:2,ok:r=>r.beat.widow},
  {g:'Bosses',id:'b_tallow',n:'Snuffed',c:'Defeat the Tallow King.',t:2,ok:r=>r.beat.tallow,rw:['lamp','rose']},
  {g:'Bosses',id:'b_heron',n:'Grounded',c:'Defeat the Stilt Heron.',t:2,ok:r=>r.beat.heron},
  {g:'Bosses',id:'b_bell',n:'Last toll',c:'Defeat the Bell Diver.',t:2,ok:r=>r.beat.bell},
  {g:'Bosses',id:'b_keeper',n:'Relieved',c:'Defeat the First Bearer.',t:3,ok:r=>r.beat.keeper,rw:['title','heir']},
  {g:'Bosses',id:'risen',n:'Twice buried',c:'Defeat a boss that has risen again.',t:3,ok:r=>r.risen,rw:['title','unbowed']},
  {g:'The marsh',id:'beacon',n:'Signal fire',c:'Light a beacon.',t:1,ok:r=>r.first.beacon,rw:['lamp','gold']},
  {g:'The marsh',id:'shrine',n:'Hush now',c:'Quiet a shrine.',t:1,ok:r=>r.first.shrine},
  {g:'The marsh',id:'lair',n:'Brand breaker',c:'Kill a Marked champion.',t:1,ok:r=>r.first.lair},
  {g:'The marsh',id:'vault',n:'Paid in full',c:'Open a drowned vault.',t:1,ok:r=>r.first.vault},
  {g:'The marsh',id:'obj8',n:'Busy night',c:'Complete 8 objectives in one run.',t:2,ok:r=>r.on>=8,pr:r=>[r.on,8]},
  {g:'The marsh',id:'stones',n:'Every stone',c:"Read all six Keeper's stones in one run.",t:2,ok:r=>r.sn>=6,pr:r=>[r.sn,6],rw:['title','reader']},
  {g:'The marsh',id:'relic6',n:'Full pack',c:'Carry six relics at once.',t:2,ok:r=>r.rel>=6,pr:r=>[r.rel,6]},
  {g:'The marsh',id:'seals',n:'Four seals',c:'Break all four seals in one run.',t:3,ok:r=>r.seals>=4,pr:r=>[Math.min(4,r.seals),4]},
  {g:'The marsh',id:'lamp',n:'Keeper of the lamp',c:'Light the lighthouse lamp.',t:3,ok:r=>r.lit,rw:['title','keeper']},
  {g:'Depth',id:'m10',n:'Deep water',c:'Survive 10 minutes.',t:1,ok:r=>r.m>=10,pr:r=>[r.m|0,10]},
  {g:'Depth',id:'m15',n:'Past the wall',c:'Survive 15 minutes.',t:2,ok:r=>r.m>=15,pr:r=>[r.m|0,15],rw:['title','deep']},
  {g:'Depth',id:'m20',n:'Drowned hours',c:'Survive 20 minutes.',t:3,ok:r=>r.m>=20,pr:r=>[r.m|0,20],rw:['lamp','witch']},
  {g:'Depth',id:'lv50',n:'Far gone',c:'Reach level 50 in one run.',t:2,ok:r=>r.lv>=50,pr:r=>[r.lv,50]},
  {g:'Dread',id:'d1',n:'Uneasy',c:'Survive 5 minutes at Dread 1 or more.',t:1,ok:r=>r.dr>=1&&r.m>=5},
  {g:'Dread',id:'d3',n:'Ill at ease',c:'Survive 8 minutes at Dread 3 or more.',t:2,ok:r=>r.dr>=3&&r.m>=8},
  {g:'Dread',id:'d6',n:'Dreadwalker',c:'Survive 10 minutes at Dread 6 or more.',t:3,ok:r=>r.dr>=6&&r.m>=10,rw:['title','dread']},
  {g:'Dread',id:'candle',n:'Three candles',c:'Take three Black Candles in one run.',t:2,ok:r=>r.cand>=3,pr:r=>[r.cand,3]},
  {g:'Oddities',id:'one',n:'One flame',c:'Survive 8 minutes with only your first weapon.',t:2,ok:r=>r.nw===1&&r.m>=8,rw:['title','wick']},
  {g:'Oddities',id:'light',n:'Light hands',c:'Defeat a boss while carrying two weapons or fewer.',t:2,ok:r=>r.light},
  {g:'Oddities',id:'nodash',n:'Steady feet',c:'Survive 8 minutes without dashing.',t:2,ok:r=>!r.dash&&r.m>=8,rw:['title','calm']},
  {g:'Oddities',id:'nobuy',n:'Thrift',c:'Survive 10 minutes without buying anything.',t:2,ok:r=>!r.buy&&r.m>=10,rw:['title','thrift']},
  {g:'Oddities',id:'clean',n:'Untouched',c:'Reach 3:00 without being hit.',t:3,ok:r=>!r.hit&&r.m>=3,rw:['lamp','moth']},
  {g:'Daily',id:'daily',n:'Daily bread',c:'Finish a daily run.',t:1,ok:r=>r.over&&r.daily},
  {g:'Daily',id:'str3',n:'Three nights running',c:'Play the daily run three days in a row.',t:2,ok:()=>stk()>=3,pr:()=>[Math.min(3,stk()),3]},
  {g:'Daily',id:'str7',n:'A week of nights',c:'Play the daily run seven days in a row.',t:3,ok:()=>stk()>=7,pr:()=>[Math.min(7,stk()),7],rw:['title','nightly']},
];
const FID={};for(const f of FEATS)FID[f.id]=f;
const bits=n=>{n=n|0;let c=0;while(n){c+=n&1;n>>=1;}return c;};
const stk=()=>Math.max(window.LFD?LFD.streak():0,0);

/* ---------- saved data ---------- */
function M(){
  if(!META.fe||typeof META.fe!=='object')META.fe={};if(!META.fp||typeof META.fp!=='object')META.fp={};
  if(!META.fs||typeof META.fs!=='object')META.fs={};META.fs.h5=META.fs.h5|0;
  if(!META.cos||typeof META.cos!=='object')META.cos={};const c=META.cos;if(!LAMPS[c.l])c.l='amber';if(!c.c||typeof c.c!=='object')c.c={};if(typeof c.t!=='string')c.t='';
  return META;}
const earned=id=>!!(M().fe[id]);
const unlocked=(k,id)=>{if(k==='lamp'&&id==='amber')return true;if(k==='cloak'&&!id)return true;return FEATS.some(f=>f.rw&&f.rw[0]===k&&f.rw[1]===id&&earned(f.id));};
const rewardOf=(k,id)=>FEATS.find(f=>f.rw&&f.rw[0]===k&&f.rw[1]===id);

/* ---------- looks applied ---------- */
const cloakCache={};
function applyCloaks(){const c=M().cos.c;
  HEROES.forEach((h,i)=>{if(!h.spr0)h.spr0=h.spr;let id=c[i]||'';if(!CLOAKS[id]||!unlocked('cloak',id))id='';
    if(!id){h.spr=h.spr0;return;}const key=i+':'+id;
    if(!cloakCache[key]){const d=h.spr0[0].def,cc=CLOAKS[id].c;cloakCache[key]=heroSpr(cc[0],cc[1],d._k|0,Object.assign({},d,{c:cc[0],K:cc[1]}));}
    h.spr=cloakCache[key];});}
function lampRgb(){const l=M().cos.l;return(unlocked('lamp',l)?LAMPS[l]:LAMPS.amber).rgb;}
function applyLamp(){if(typeof GLOW==='undefined'||!GLOW.lamp)return;const rgb=lampRgb();if(GLOW.lamp._rgb===rgb)return;GLOW.lamp=glowCv(Math.round(58*Z),rgb,46,1.5);GLOW.lamp._rgb=rgb;}
{const rt=renderTitle;renderTitle=function(){M();applyCloaks();applyLamp();return rt.apply(this,arguments);};}
{const bw=buildWorldArt;buildWorldArt=function(){bw.apply(this,arguments);applyLamp();};}
/* leaderboard rows keep the title they were set with */
const titleName=id=>TITLES[id]||'';

/* ---------- per-run tracking ---------- */
{const ng=newGame;newGame=function(){ng.apply(this,arguments);G.ff={ct:0,beat:{},bs:new Set(),risen:0,light:0,buy:0,hit:0,well:0,over:0,nw:[]};};}
{const hp=hitPlayer;hitPlayer=function(d){const p=G&&G.p,h0=p?p.hp:0,r=hp.apply(this,arguments);if(p&&G.ff&&p.hp<h0)G.ff.hit=1;return r;};}
{const by=buy;buy=function(i){const g0=G?G.gold:0,r=by.apply(this,arguments);if(G&&G.ff&&G.gold<g0)G.ff.buy=1;return r;};}
function scan(){const f=G.ff;
  for(const e of G.en)if(e.boss&&!e.dead)f.bs.add(e);
  for(const e of f.bs)if(e.dead){f.bs.delete(e);if(e.hp<=0){f.beat[e.bid||e.type]=1;if(e.emp>0)f.risen=1;if(G.wp.length<=2)f.light=1;}}
  if(!f.well)for(const l of G.lm)if(l.k==='well'&&l.ready>0){f.well=1;break;}}
function snap(){const p=G.p,c=G.c||{},f=G.ff;
  return{m:G.t/60,lv:p.lv,k:G.kills,h:G.hero,dr:p.dread|0,nw:G.wp.length,on:c.on|0,first:c.first||{},sn:c.sn|0,rel:Array.isArray(c.rel)?c.rel.length:0,seals:c.seals|0,
    lit:!!(c.ended||(c.lh&&c.lh.lit)),beat:f.beat,risen:f.risen,light:f.light,buy:f.buy,dash:p.dashMax!==undefined,hit:f.hit,well:f.well,cand:G.pas.candle|0,daily:!!G.dy,over:f.over};}
const Q=[];
function check(){
  if(!G||!G.ff||!rec())return;scan();const r=snap(),m=M();let any=false;
  if(r.m>=5&&!(m.fs.h5&(1<<r.h))){m.fs.h5|=1<<r.h;any=true;}
  for(const f of FEATS){
    if(f.pr){const v=f.pr(r)[0];if(v>(m.fp[f.id]|0)){m.fp[f.id]=v;any=true;}}
    if(m.fe[f.id])continue;let ok=false;try{ok=!!f.ok(r);}catch(e){}
    if(ok){m.fe[f.id]=Date.now();G.ff.nw.push(f.id);any=true;if(!r.over)Q.push(f.id);}}
  if(any){save();if(G.ff.nw.length)applyCloaks();}
}
{const up=update;update=function(dt){up.apply(this,arguments);if(state!=='play'||!G||!G.ff)return;G.ff.ct+=dt;if(G.ff.ct>=.25){G.ff.ct=0;check();}};}
{const go=gameOver;gameOver=function(){
  if(state==='over')return go.apply(this,arguments);
  go.apply(this,arguments);if(!G||!G.ff)return;
  G.ff.over=1;check();Q.length=0;
  if(FAST)return;let o=$('ofeats');if(!o){o=el('p','lbnote');o.id='ofeats';$('orank').after(o);}
  const n=G.ff.nw;o.textContent=n.length?(n.length===1?'1 new feat: ':n.length+' new feats: ')+n.map(id=>FID[id].n).join(', ')+'.':'';o.classList.toggle('hidden',!n.length);
};}
/* earned feats are announced one at a time, never over another message */
let lastT=0;
setInterval(()=>{if(!Q.length||FAST)return;if(state!=='play'){if(state==='title')Q.length=0;return;}
  const t=$('toast'),now=performance.now();if(t.classList.contains('on')||now-lastT<3200)return;lastT=now;toast('Feat: '+FID[Q.shift()].n);},300);

/* ---------- the Feats panel ---------- */
let ui=null;
function build(){
  const s=el('div','screen hidden');s.id='feats';const pn=el('div','panel');
  pn.append(el('h2','','Feats'),el('p','dim','Goals for a single run. They unlock looks and titles only: every run still starts from nothing.'),el('div','fbody'),el('div','row'));
  const c=el('button','primary','Close');c.type='button';c.id='featsclose';c.addEventListener('click',close);pn.lastChild.append(c);s.append(pn);document.body.append(s);
  addEventListener('keydown',e=>{if(e.code==='Escape'&&!s.classList.contains('hidden')){s.classList.add('hidden');}});
  ui={s:s,body:pn.children[2]};
}
function close(){if(ui)ui.s.classList.add('hidden');}
function swatch(k,id,label,sel,on,paint){
  const b=el('button','fsw'+(sel?' sel':''));b.type='button';b.setAttribute('aria-pressed',sel);b.disabled=!on;paint(b);b.append(el('span','',label));
  const f=rewardOf(k,id);b.title=on?label:'Locked. Earn "'+(f?f.n:'')+'": '+(f?f.c:'');return b;}
function looks(body){
  const m=M(),cos=m.cos,hi=META.hero|0,h=HEROES[hi];
  body.append(el('h3','','Your look'));const box=el('div','flooks');body.append(box);
  let row=el('div','frow');row.append(el('b','','Lantern'));
  for(const id in LAMPS){const L=LAMPS[id];row.append(swatch('lamp',id,L.n,cos.l===id,unlocked('lamp',id),b=>{const i=el('i');i.style.background='rgb('+L.rgb.join(',')+')';b.prepend(i);}));
    row.lastChild.addEventListener('click',()=>{cos.l=id;save();applyLamp();render();});}
  box.append(row);
  row=el('div','frow');row.append(el('b','',h.name+"'s cloak"));
  for(const id in CLOAKS){const C=CLOAKS[id];row.append(swatch('cloak',id,C.n,(cos.c[hi]||'')===id,unlocked('cloak',id),b=>{const i=el('i');i.style.background=C.c?C.c[0]:h.spr0?h.spr0[0].def.c:'#888';b.prepend(i);}));
    row.lastChild.addEventListener('click',()=>{if(id)cos.c[hi]=id;else delete cos.c[hi];save();applyCloaks();render();if(typeof renderTitle==='function'&&state==='title')renderTitle();});}
  box.append(row);
  row=el('div','frow');row.append(el('b','','Title'));
  row.append(swatch('title','','None',!cos.t,true,()=>{}));row.lastChild.addEventListener('click',()=>{cos.t='';save();render();});
  for(const id in TITLES){const on=unlocked('title',id);row.append(swatch('title',id,TITLES[id],cos.t===id,on,()=>{}));row.lastChild.addEventListener('click',()=>{cos.t=id;save();render();});}
  box.append(row);
  body.append(el('p','dim fnote','Your title is shown beside your runs on the leaderboard.'));
}
function rwText(f){if(!f.rw)return'';const[k,id]=f.rw;return k==='lamp'?'Lantern light: '+LAMPS[id].n:k==='cloak'?'Cloak: '+CLOAKS[id].n:'Title: '+TITLES[id];}
function render(){
  if(!ui)build();const m=M(),body=ui.body,top=ui.s.scrollTop;body.textContent='';
  const n=FEATS.filter(f=>m.fe[f.id]).length;
  const st=el('div','stats');for(const[l,v]of[['Feats earned',n+' / '+FEATS.length],['Lantern lights',Object.keys(LAMPS).filter(id=>unlocked('lamp',id)).length+' / '+Object.keys(LAMPS).length],['Cloaks',Object.keys(CLOAKS).filter(id=>unlocked('cloak',id)).length+' / '+Object.keys(CLOAKS).length],['Titles',Object.keys(TITLES).filter(id=>unlocked('title',id)).length+' / '+Object.keys(TITLES).length]]){const d=el('div');d.append(el('b','',v),el('span','',l));st.append(d);}
  body.append(st);looks(body);
  let g='',list=null;
  for(const f of FEATS){
    if(f.g!==g){g=f.g;const have=FEATS.filter(x=>x.g===g&&m.fe[x.id]).length,tot=FEATS.filter(x=>x.g===g).length;body.append(el('h3','',g+'  '+have+' / '+tot));list=el('div','jlist flist');body.append(list);}
    const on=!!m.fe[f.id],row=el('div','frow2'+(on?' got':' unk'));row.id='feat-'+f.id;
    const hd=el('div','fhd');hd.append(el('b','',f.n),el('span','ft',['','I','II','III'][f.t]));row.append(hd,el('small','',f.c));
    let sub='';if(on)sub='Earned '+new Date(m.fe[f.id]).toLocaleDateString();else if(f.pr){const v=Math.min(m.fp[f.id]|0,f.pr(snapZero())[1]);sub='Best so far '+v+' / '+f.pr(snapZero())[1];}
    const rw=rwText(f);if(sub||rw){const s=el('small','fsub');s.textContent=[sub,rw].filter(Boolean).join('  ·  ');row.append(s);}
    list.append(row);}
  ui.s.scrollTop=top;
}
/* a blank run, only so pr() can report its goal */
const snapZero=()=>({m:0,lv:0,k:0,h:0,dr:0,nw:0,on:0,first:{},sn:0,rel:0,seals:0,lit:false,beat:{},risen:0,light:0,buy:0,dash:false,hit:0,well:0,cand:0,daily:false,over:0});
function open(){render();ui.s.classList.remove('hidden');ui.s.scrollTop=0;}
function count(){const m=M();return FEATS.filter(f=>m.fe[f.id]).length;}

M();applyCloaks();applyLamp();
if(typeof renderTitle==='function'&&state==='title')renderTitle();
if(typeof lbRender==='function')lbRender();
return{FEATS:FEATS,LAMPS:LAMPS,CLOAKS:CLOAKS,TITLES:TITLES,open:open,close:close,count:count,earned:earned,unlocked:unlocked,titleName:titleName,check:check,applyCloaks:applyCloaks,applyLamp:applyLamp,queue:Q};
})();
