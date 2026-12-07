'use strict';
/* camp.js: the layout of the camp (title) screen. Loaded after daily.js, feats.js and settings.js.
   It only moves the existing elements around (every id game.js and content.js rely on stays the same) and adds:
   the Daily run button, Feats and Settings buttons, and tabs for the right-hand column
   (Leaderboard with Best and Daily lists, Today for the daily run, Leave behind for the weapon and charm toggles).
   The start row sits at the bottom of the panel and stays in view, so Play and Daily run never need scrolling. */
window.LFCAMP=(function(){
const el=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!==undefined)d.textContent=txt;return d;};
const btn=(id,txt,cls)=>{const b=el('button',cls||'',txt);b.type='button';b.id=id;return b;};
const panel=$('title').querySelector('.panel'),cols=panel.querySelector('.cols'),left=cols.children[0],right=cols.children[1];
panel.classList.add('camp');

/* header: the name and one line under it */
const head=el('div','ctop');head.append(panel.querySelector('h1'),panel.querySelector('h1+p')||el('p'));panel.insertBefore(head,panel.firstChild);

/* the start row: out of the left column, to the bottom of the panel */
const sr=left.querySelector('.startrow');panel.append(sr);
const hintP=left.querySelector('p.dim');if(hintP)hintP.classList.add('chint');
const best=$('best');
const daily=btn('dailybtn','','daily');{const t=el('span','dtop');t.append(el('b','','Daily run'),el('i'));daily.append(t,el('small'));}daily.addEventListener('click',()=>{if(window.LFD)LFD.start();});
$('startbtn').after(daily);
const more=el('div','cmore');const fb=btn('featsbtn','Feats'),sb=btn('setbtn','Settings');
fb.addEventListener('click',()=>LFF.open());sb.addEventListener('click',()=>LFS.open());
const jb=$('journalbtn');if(jb)more.append(jb);more.append(fb,sb);sr.append(more);

/* right column: three tabs */
const tabs=el('div','ctabs');tabs.setAttribute('role','tablist');
const T=[['lb','Leaderboard'],['day','Today'],['off','Leave behind']],pane={};
for(const[k,n]of T){const b=btn('tab-'+k,n);b.setAttribute('role','tab');b.addEventListener('click',()=>tab(k));tabs.append(b);pane[k]=el('div','cpane');pane[k].id='pane-'+k;}
const kids=[...right.children],LB=$('lb'),LBN=$('lbnote'),RUNS=$('runs');right.textContent='';right.append(tabs,pane.lb,pane.day,pane.off);if(hintP)right.append(hintP);
/* Leave behind: its heading, the toggles and the note under them */
for(const n of kids){if(n.id==='lb'||n.id==='lbnote'||n.id==='runs'||(n.tagName==='H3'&&!n.querySelector('#offcount')))continue;pane.off.append(n);}
/* Leaderboard: Best and Daily lists, the note, the best run and the recent runs */
const lt=el('div','lbtabs');for(const[k,n]of[['best','Best runs'],['daily','Daily runs']]){const b=btn('lbtab-'+k,n);b.addEventListener('click',()=>lbTab(k));lt.append(b);}
pane.lb.append(lt,LB,LBN,best,RUNS);
let cur='lb';
function tab(k){cur=k;for(const[x]of T){const on=x===k;pane[x].classList.toggle('hidden',!on);const b=$('tab-'+x);b.classList.toggle('sel',on);b.setAttribute('aria-selected',on);}if(k==='day')today();}

/* ---------- the daily run: button and Today tab ---------- */
const clock=t=>String(t/60|0).padStart(2,'0')+':'+String(t%60|0).padStart(2,'0');
function today(){
  if(!window.LFD)return;const day=LFD.today(),d=LFD.setup(day),h=HEROES[d.hero],b=LFD.best(day),s=LFD.streak();
  daily.lastChild.textContent=h.name+'  ·  '+LFD.modNames(d.mods);
  daily.querySelector('.dtop i').textContent=[b?'best '+clock(b.t):'',s?s+(s===1?' day':' days')+' in a row':''].filter(Boolean).join(', ');daily.title='Today: '+h.name+' the '+h.role+'\n'+LFD.modText(d.mods);
  const p=pane.day;p.textContent='';
  p.append(el('p','dim','The daily run for '+LFD.dayName(day)+'. Everyone gets the same bearer, map and modifiers today. A new one starts at midnight UTC.'));
  const who=el('div','dhero');const im=el('img','px');im.alt='';im.src=url(h.spr[0]);const tx=el('div');tx.append(el('b','',h.name+' the '+h.role),el('small','','Dread 0. Nothing is left behind.'));who.append(im,tx);p.append(who);
  const ml=el('div','dmods');for(const id of d.mods){const m=LFD.MODS[id],r=el('div');r.append(el('b','',m.n),el('span','',m.d));ml.append(r);}p.append(ml);
  const top=(META.dys&&META.dys.top)|0;
  p.append(el('p','drec',(b?'Your best today: '+clock(b.t)+', level '+b.lv+'.':'Not played yet today.')+'  '+(s?s+(s===1?' day':' days')+' in a row'+(top>s?' (longest '+top+').':'.'):top?'No days in a row right now (longest '+top+').':'')));
}
function hint(){
  const p=panel.querySelector('.chint');if(!p||!window.LFS)return;const k=LFS.keys(),L=LFS.label;
  p.textContent='Move with '+[k.u,k.l,k.d,k.r].map(L).join(' ')+' or the arrow keys, or drag on a touch screen. '+L(k.dash)+' or a double click dashes. Esc or '+L(k.pause)+' pauses. '+L(k.mute)+' mutes. Merchants and healing wells show on the minimap once you have found them.';}
{const rt=renderTitle;renderTitle=function(){const r=rt.apply(this,arguments);today();hint();return r;};}
tab('lb');today();hint();lbRender();
return{tab:tab,today:today,hint:hint,get tabNow(){return cur;}};
})();
