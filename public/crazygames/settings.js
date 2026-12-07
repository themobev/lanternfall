'use strict';
/* settings.js: the Settings screen, reachable from camp and from the pause screen.
   Key rebinding (move, dash, pause, mute), sound and music volume, effects, screen shake and colour assist.
   Saved in META: keys {u,l,d,r,dash,pause,mute: KeyboardEvent.code}, mvol (music, share of the volume),
   noshake, ca (colour assist). fx and vol are the game's own and stay mirrored with the pause sliders.
   game.js reads the bindings from KM (movement) and KB (dash, pause, mute); this file rewrites both.
   Arrow keys always move and Escape always pauses; neither can be bound to anything else.
   Wraps (no edits in game.js): update (screen shake off), renderTitle (re-apply after a portal sync). */
window.LFS=(function(){
const el=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!==undefined)d.textContent=txt;return d;};
const DEF={u:'KeyW',l:'KeyA',d:'KeyS',r:'KeyD',dash:'Space',pause:'KeyP',mute:'KeyM'};
const ACT=[['u','Move up'],['l','Move left'],['d','Move down'],['r','Move right'],['dash','Dash'],['pause','Pause'],['mute','Mute']];
const ANAME={};for(const[a,n]of ACT)ANAME[a]=n;
/* keys the game already uses for something fixed */
function reserved(code){
  if(code==='Escape')return'Esc always pauses.';
  if(/^Arrow/.test(code))return'The arrow keys always move.';
  if(/^(Digit|Numpad)[1-4]$/.test(code))return'1 to 4 pick cards and relics.';
  if(code==='KeyR')return'R rerolls cards.';
  if(code==='Enter'||code==='NumpadEnter')return'Enter closes shops and menus.';
  if(code==='Tab')return'Tab moves between buttons.';
  if(/^(Control|Alt|Meta|OS|Context|F\d)/.test(code)||code==='CapsLock')return'That key is kept for the browser.';
  return'';}

/* ---------- key names as printed on this keyboard ---------- */
let LM=null;
if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{LM=m;if(ui&&!ui.s.classList.contains('hidden'))render();if(window.LFCAMP)LFCAMP.hint();}).catch(()=>{});
const NAMES={Space:'Space',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',Backspace:'Backspace',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',
  ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',Escape:'Esc',Enter:'Enter',Tab:'Tab',Insert:'Insert',Delete:'Delete',Home:'Home',End:'End',PageUp:'Page Up',PageDown:'Page Down',IntlBackslash:'<'};
function label(code){
  if(!code)return'';const v=LM&&LM.get(code);if(v&&v.trim())return v.length===1?v.toUpperCase():v;
  let m=/^Key([A-Z])$/.exec(code);if(m)return m[1];m=/^Digit(\d)$/.exec(code);if(m)return m[1];m=/^Numpad(.+)$/.exec(code);if(m)return'Num '+m[1];
  return NAMES[code]||code;}

/* ---------- saved bindings ---------- */
function keysOk(k){if(!k||typeof k!=='object')return false;const seen={};for(const a in DEF){const c=k[a];if(typeof c!=='string'||!c||reserved(c)||seen[c])return false;seen[c]=1;}return true;}
function bind(){if(!keysOk(META.keys))META.keys=Object.assign({},DEF);return META.keys;}
function apply(){
  const k=bind();for(const c in KM)if(!/^Arrow/.test(c))delete KM[c];
  for(const a of['u','l','d','r'])KM[k[a]]=a;KB.dash=k.dash;KB.pause=k.pause;KB.mute=k.mute;
  for(const a in keys)keys[a]=false;}

/* ---------- colour assist ----------
   Enemy tiers: art.js tints each tier into a colour family (TIER: drowned blue, ember red, violet). With the assist on,
   the families become light blue, bright yellow and dark violet, which differ in lightness and on the blue-yellow axis,
   and the cached tints are dropped so sprites repaint with the same painters.
   Danger markings: the warning reds (and the green poison target) are swapped for one magenta wherever they are
   painted on the play canvas, through a fillStyle remap on that one context. */
const TIER0=TIER.map(t=>t&&t.slice()),TIERCA=[null,[200,188,1.1,1.16],[52,40,1.3,1.24],[276,300,1.05,.68]];
const CA=new Map([['#ff6a55','#f45cff'],['rgba(255,106,85,.85)','rgba(244,92,255,.85)'],['rgba(255,106,85,.9)','rgba(244,92,255,.9)'],['#e2553e','#c94fe6'],['#ff8a70','#f2a6ff'],['#7ac83a','#f45cff'],['#d8ff8a','#fbc8ff']]);
const FS=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'fillStyle');
let caOn=null;
function applyCA(){
  const on=!!META.ca;if(on===caOn)return;const first=caOn===null;caOn=on;
  const src=on?TIERCA:TIER0;for(let i=1;i<TIER.length;i++)if(TIER[i]&&src[i])for(let j=0;j<src[i].length;j++)TIER[i][j]=src[i][j];
  if(!(first&&!on))for(const s of SPRS)if(s.deg){s.z=0;s._url=null;s.hi=null;const c=s.def&&s.def._c;if(c)delete c[s.deg];}
  if(on)Object.defineProperty(ctx,'fillStyle',{configurable:true,get(){return FS.get.call(this);},set(v){FS.set.call(this,CA.get(v)||v);}});
  else if(Object.prototype.hasOwnProperty.call(ctx,'fillStyle'))delete ctx.fillStyle;}

/* ---------- screen shake off: the camera reads G.shake only when drawing ---------- */
{const up=update;update=function(){const r=up.apply(this,arguments);if(META.noshake&&G)G.shake=0;return r;};}
{const rt=renderTitle;renderTitle=function(){apply();applyCA();return rt.apply(this,arguments);};}

/* ---------- the Settings screen ---------- */
let ui=null,wait=null;
function build(){
  const s=el('div','screen hidden');s.id='settings';const pn=el('div','panel');
  pn.append(el('h2','','Settings'),el('div','sbody'),el('div','row'));
  const c=el('button','primary','Done');c.type='button';c.id='setclose';c.addEventListener('click',close);pn.lastChild.append(c);s.append(pn);document.body.append(s);
  ui={s:s,body:pn.children[1],msg:null};
  /* while this screen is open it takes every key first, so nothing reaches the paused game underneath */
  addEventListener('keydown',e=>{if(s.classList.contains('hidden'))return;
    if(e.code==='Tab')return;e.stopImmediatePropagation();
    if(wait){e.preventDefault();if(e.repeat)return;const a=wait;wait=null;
      if(e.code==='Escape'){say('');render();return;}
      const why=reserved(e.code);if(why){say(label(e.code)+' cannot be used. '+why);render();return;}
      const k=bind();for(const b in k)if(b!==a&&k[b]===e.code){say(label(e.code)+' is already used for '+ANAME[b]+'. Choose another key.');render();return;}
      k[a]=e.code;save();apply();say(ANAME[a]+' is now '+label(e.code)+'.');render();return;}
    if(e.code==='Escape'){e.preventDefault();close();}
  },true);
  addEventListener('keyup',e=>{if(!s.classList.contains('hidden'))e.stopImmediatePropagation();},true);
}
let msgT='';function say(t){msgT=t;if(ui&&ui.msg)ui.msg.textContent=t;}
function slider(id,name,val,fn){const l=el('label','',name);l.htmlFor=id;const r=el('input');r.type='range';r.min=0;r.max=100;r.step=5;r.id=id;r.value=Math.round(val*100);const o=el('output','',Math.round(val*100)+'%');
  r.addEventListener('input',()=>{o.textContent=r.value+'%';fn(r.value/100);});return[l,r,o];}
function toggle(id,name,on,desc,fn){const r=el('div','stog');const b=el('button','',on?'On':'Off');b.type='button';b.id=id;b.setAttribute('aria-pressed',on);b.classList.toggle('sel',on);
  b.addEventListener('click',()=>{fn(!on);render();});const t=el('div');t.append(el('b','',name),el('small','',desc));r.append(t,b);return r;}
function render(){
  if(!ui)build();const body=ui.body;body.textContent='';const k=bind();
  const cols=el('div','scols');body.append(cols);
  const left=el('div');cols.append(left);left.append(el('h3','','Controls'));
  const g=el('div','skeys');
  for(const[a,n]of ACT){const lb=el('span','',n),b=el('button','skey',wait===a?'Press a key':label(k[a]));b.type='button';b.id='key-'+a;b.classList.toggle('sel',wait===a);
    b.addEventListener('click',()=>{wait=a;say('Press a key for '+n+'. Esc cancels.');render();});g.append(lb,b);}
  left.append(g);ui.msg=el('p','smsg',msgT);left.append(ui.msg);
  left.append(el('p','dim snote','The arrow keys always move and Esc always pauses. A double click or double tap also dashes.'));
  const rs=el('button','','Reset keys');rs.type='button';rs.id='keyreset';rs.addEventListener('click',()=>{META.keys=Object.assign({},DEF);wait=null;save();apply();say('Keys are back to the defaults.');render();});left.append(rs);
  const right=el('div');cols.append(right);right.append(el('h3','','Sound and screen'));
  const st=el('div','set');
  st.append(...slider('svol','Volume',META.vol,v=>{META.vol=v;META.muted=false;save();if(typeof syncSet==='function')syncSet();sfx('coin');}));
  st.append(...slider('smus','Music',typeof META.mvol==='number'?META.mvol:1,v=>{META.mvol=v;save();}));
  st.append(...slider('sfx','Effects',META.fx,v=>{META.fx=v;save();if(typeof syncSet==='function')syncSet();}));
  right.append(st);
  right.append(toggle('setshake','Screen shake',!META.noshake,'The view jolts on big hits and bombs.',v=>{META.noshake=!v;save();}));
  right.append(toggle('setca','Colour assist',!!META.ca,'Warnings turn magenta and enemy tiers become light blue, yellow and dark violet, so nothing depends on telling red from green.',v=>{META.ca=v;save();applyCA();}));
}
function open(){wait=null;say('');render();ui.s.classList.remove('hidden');ui.s.scrollTop=0;}
function close(){wait=null;if(ui)ui.s.classList.add('hidden');if(typeof syncSet==='function')syncSet();if(window.LFCAMP)LFCAMP.hint();}
/* a way in from the pause screen */
{const b=el('button','','Settings');b.type='button';b.id='pausesetbtn';b.addEventListener('click',open);$('quitbtn').before(b);}

apply();applyCA();
return{open:open,close:close,label:label,keys:bind,DEF:DEF,reserved:reserved,applyCA:applyCA};
})();
