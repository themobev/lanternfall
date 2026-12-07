'use strict';
/* Signature abilities: one per bearer, used with E, right click or the on-screen button.
   Each grows a rank every 5 levels (rank = level / 5, rounded down), with caps so late levels
   keep helping without running away. Per-run state lives in G.ab. */
const ABIL=(()=>{
  const cap=(v,m)=>Math.min(m,v);
  const DEF=[
    {name:'Overflame',cd:24,
      v(r){return{dur:cap(5+.25*r,10),mul:cap(1.3+.06*r,2.5)};},
      text(v){return'For '+v.dur.toFixed(1)+' s your weapons fire twice as fast and hit '+Math.round((v.mul-1)*100)+'% harder.';},
      use(a,v,p){a.act=v.dur;a.mul=v.mul;G.fx.push({k:'ring',x:p.x,y:p.y,r:60,life:.4,max:.4,col:'#f4b740'});puff(p.x,p.y,'#f4b740',16);recalc();}},
    {name:'Reap',cd:18,
      v(r){return{rad:cap(70+4*r,150),cut:cap(.3+.025*r,.8),big:cap(.03+.0045*r,.12),heal:cap(.05+.01*r,.3)};},
      text(v){return'One great sweep: foes within reach lose '+Math.round(v.cut*100)+'% of their health (elites and bosses '+(v.big*100).toFixed(1)+'%), and you heal '+Math.round(v.heal*100)+'%.';},
      use(a,v,p){let n=0;const k=p.might*p.rot;for(let i=0;i<4;i++)G.fx.push({k:'swipe',a:p.face+i*Math.PI/2,r:Math.min(v.rad,90),life:.18});
        G.fx.push({k:'ring',x:p.x,y:p.y,r:v.rad,life:.35,max:.35,col:'#a8e07a'});
        gridQ(p.x,p.y,v.rad,e=>{if(Math.hypot(e.x-p.x,e.y-p.y)>v.rad+e.r)return;n++;hurt(e,e.mhp*(e.boss||e.elite?v.big:v.cut)/k,'Reap',90);});
        if(n)p.hp=Math.min(p.mhp,p.hp+p.mhp*v.heal);G.shake=.3;}},
    {name:'Moth Veil',cd:22,
      v(r){return{dur:cap(2+.15*r,5),mul:cap(1.2+.04*r,2)};},
      text(v){return'For '+v.dur.toFixed(1)+' s nothing can hurt you, you move 50% faster and deal '+Math.round((v.mul-1)*100)+'% more damage. Foes nearby are thrown back.';},
      use(a,v,p){a.act=v.dur;a.mul=v.mul;p.inv=Math.max(p.inv,v.dur);G.fx.push({k:'ring',x:p.x,y:p.y,r:70,life:.4,max:.4,col:'#c9b8ff'});puff(p.x,p.y,'#efe8ff',18);
        gridQ(p.x,p.y,70,e=>{if(e.boss)return;const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;e.kx+=dx/l*260;e.ky+=dy/l*260;});recalc();}},
    {name:'Tempest',cd:20,
      v(r){return{n:cap(8+2*r,48),mul:cap(2+.1*r,4)};},
      text(v){return v.n+' lightning strikes fall on foes in view, each hitting '+v.mul.toFixed(1)+' times as hard as your Storm Call.';},
      use(a,v,p){a.q=v.n;a.qt=0;a.gap=2.5/v.n;a.mul=v.mul;G.shake=.2;}}
  ];
  const rank=()=>G.p.lv/5|0;
  let btn=null,fill=null,lab=null,lastTxt='',hintT=0;
  function ui(){
    if(btn)return;const css=document.createElement('style');css.textContent=`
#abil{position:fixed;right:12px;bottom:12px;z-index:4;width:92px;padding:6px 4px 4px;font-size:15px;line-height:1.05;text-align:center;overflow:hidden}
#abil b{display:block;font-family:var(--display);font-weight:500;font-size:15px} #abil kbd{font-family:var(--body);font-size:15px;color:var(--dim)}
#abil i{position:absolute;left:0;bottom:0;width:100%;height:0;background:rgba(6,11,10,.72);pointer-events:none}
#abil.ready{border-color:var(--amber);color:var(--amber)} #abil.on{border-color:var(--glow);color:var(--glow)}
@media(max-height:560px){#abil{width:76px;font-size:13px;right:8px;bottom:8px}#abil b{font-size:13px}}`;document.head.append(css);
    btn=document.createElement('button');btn.type='button';btn.id='abil';btn.className='hidden';lab=document.createElement('b');const k=document.createElement('kbd');k.textContent='E';fill=document.createElement('i');btn.append(lab,k,fill);
    btn.addEventListener('click',()=>use());document.body.append(btn);
  }
  function use(){
    if(state!=='play'||!G||!G.ab)return;const a=G.ab,d=DEF[G.hero]||DEF[0];if(a.cd>0)return;
    a.cd=d.cd;d.use(a,d.v(rank()),G.p);sfx('boss');toast(d.name);
  }
  return{
    DEF:DEF,use:use,rank:rank,
    describe(h,r){const d=DEF[h]||DEF[0];return d.name+': '+d.text(d.v(r))+' Recharges in '+d.cd+' s.';},
    /* called at the end of recalc(): time-limited boosts */
    recalc(p){const a=G.ab;if(!a||a.act<=0)return;
      if(G.hero===0){p.might*=a.mul;p.cdMul*=.5;}
      else if(G.hero===2){p.might*=a.mul;p.spd*=1.5;}},
    update(dt){
      ui();if(!G.ab)G.ab={cd:0,act:0,mul:1,q:0,qt:0,gap:.1,rk:rank(),told:false};
      const a=G.ab,p=G.p,d=DEF[G.hero]||DEF[0];
      if(a.cd>0)a.cd-=dt;
      if(a.act>0){a.act-=dt;if(G.hero===0&&!FAST&&R()<.6&&G.pt.length<300)G.pt.push({x:p.x+rnd(-5,5),y:p.y,vx:rnd(-15,15),vy:rnd(-60,-25),life:rnd(.2,.4),col:'#f4b740'});
        if(G.hero===2&&!FAST&&R()<.6&&G.pt.length<300)G.pt.push({x:p.x+rnd(-9,9),y:p.y+rnd(-9,6),vx:rnd(-30,30),vy:rnd(-30,10),life:rnd(.2,.5),col:'#efe8ff'});
        if(a.act<=0){a.act=0;recalc();}}
      if(a.q>0){a.qt-=dt;while(a.q>0&&a.qt<=0){a.qt+=a.gap;a.q--;
          const w=G.wp.find(x=>x.id==='storm'),s=WEAPONS.storm.st(w?w.lv:1),c=[];for(const e of G.en)if(!e.dead&&Math.abs(e.x-p.x)<W/2&&Math.abs(e.y-p.y)<H/2)c.push(e);if(!c.length)break;
          const t=c[R()*c.length|0],x=t.x,y=t.y,z=[],rad=s.rad*p.area*1.2;for(let j=0;j<24;j++)z.push(rnd(-3,3));
          G.fx.push({k:'bolt',x:x,y:y,z:z,life:.16});G.fx.push({k:'ring',x:x,y:y,r:rad,life:.18,max:.18,col:'#7fd6e8'});gridQ(x,y,rad,e=>hurt(e,s.dmg*a.mul,'Tempest',0));sfx('zap');}}
      const r=rank();if(r>a.rk){a.rk=r;toast(d.name+' grows stronger (rank '+r+')');}
      if(!a.told&&G.t>8&&a.cd<=0&&!FAST){a.told=true;toast('Press E for '+d.name);}
      // button
      if(FAST)return;btn.classList.remove('hidden');const txt=d.name;if(txt!==lastTxt){lastTxt=txt;lab.textContent=txt;}
      btn.classList.toggle('ready',a.cd<=0&&a.act<=0);btn.classList.toggle('on',a.act>0||a.q>0);fill.style.height=Math.max(0,Math.min(100,a.cd/d.cd*100)).toFixed(0)+'%';
      btn.title=ABIL.describe(G.hero,r);
    },
    hide(){if(btn)btn.classList.add('hidden');}
  };
})();
window.ABIL=ABIL;
/* camp screen: say what the chosen bearer's ability does at the start and how it grows */
(()=>{const host=document.getElementById('heroes');if(!host)return;const d=document.createElement('p');d.className='dim';d.id='abdesc';d.style.margin='8px 0 0';host.after(d);
  const show=()=>{d.textContent='E: '+ABIL.describe(META.hero,0)+' It grows every 5 levels.';};show();host.addEventListener('click',()=>setTimeout(show,0));})();
addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!(e.target&&e.target.tagName==='INPUT'))ABIL.use();});
addEventListener('contextmenu',e=>{if(state==='play'){e.preventDefault();ABIL.use();}});
setInterval(()=>{if(typeof state!=='undefined'&&(state==='title'||state==='over'))ABIL.hide();},300);
