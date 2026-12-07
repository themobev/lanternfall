'use strict';
/* ====================================================================================
   LANTERNFALL ART  -  everything on screen is painted by code in this file.

   DENSITY.  Gameplay lives in world units (1 unit = 1 pixel of the old art). The canvas
   holds Z art pixels per world unit (Z is 2, 2.5, 3 or 3.5, picked in resize() so one art
   pixel is a whole number of screen pixels). W and H stay the view size in WORLD units,
   SCALE stays screen pixels per world unit; gameplay code keeps using them unchanged.
   All sprites are painted at Z (and again, sharper, at Z*sc for elites and bosses), so
   nothing is ever stretched.

   ADDING A SPRITE
   1. Quick placeholder, old style:  SP.thing = spr(["..kk..",".kaak."], {a:'#f4b740'});
      One character = one world unit ('k' = outline colour, '.' = empty). It is drawn at
      the right world size but looks blocky. Fine for a first pass.
   2. Proper sprite:  SP.thing = psp(w, h, paint, palette)        (w, h in world units)
        function paint(P, c, f){ ... }   P = painter, c = palette ramps, f = frame number
        palette = {b:'#7a6650', e:'#ff5a4a'}  each colour becomes a 5-tone ramp c.b[0..4]
        (0 darkest, 2 the colour itself, 4 lightest). Coordinates are world units with
        (0,0) at the sprite centre, y down; the sprite should face RIGHT.
        P.e(cx,cy,rx,ry,ramp[,tone])        shaded ellipse (flat if a tone is given)
        P.r(x0,y0,x1,y1,ramp[,tone,radius]) shaded box
        P.l(x0,y0,x1,y1,width,ramp[,tone,endWidth])  limb / thick line with round ends
        P.p([x,y, x,y, ...],ramp,tone)      flat polygon
        P.dot(x,y,w,h,ramp,tone)            small crisp block (eyes, teeth, glints)
        P.part(()=>{...})                   group that gets its own dark outline
        P.clip(()=>{...})                   paint only on top of what the group already has
        P.halo([r,g,b],[a1,a2,...])         soft glow rings around the finished sprite
   3. Animated enemy:  SP.thing = anim(w, h, paint, palette, cycleFrames, extraFrames)
      gives an array of frames; draw() loops the first `cycleFrames` and uses the extra
      ones (index cycleFrames, cycleFrames+1 ...) for special states, see enemyFrame() in
      game.js. Then add it to ET like any other enemy: {spr:SP.thing, ...}. The four
      difficulty tints are made automatically by hueSpr().
   4. Drawing in draw():  ds(sprite, worldX, worldY, faceLeft, whiteFlash, scale).
      For plain shapes use wrect(x,y,w,h) (world units) or ring()/disc(); never fillRect
      with world numbers directly, the canvas is in art pixels (world * Z).
   Icons for the DOM come from url(sprite); a sprite may carry a nicer `.icon` sprite. Icons are 20 px tiles
   (2 px per unit) and the CSS shows them at 20 px or 40 px, so keep icon sprites at 10 x 10 units or less.
   Bosses, objective structures, relic and charm icons live in content_art.js (same painter API, loaded right after this
   file); content.js draws them and its telegraphs through the c* helpers at the end of that file, in three passes that
   draw() in game.js calls: LFC.ground (under the actors), LFC.draw (over them) and LFC.hud (screen space).
   An enemy type may carry oy (its painter's origin sits that many units below the middle of its box) and fy (where its
   feet are, for the shadow); a painter that needs head-room shifts itself with P.oy+=n. Scale 2 is the elite size and
   gets a gold rim automatically (bakeHi). Tier tints are colour families, see TIER.
   Sprites no longer have .im / .wh canvases; always draw through ds(). Sprites are painted on first use (and
   pre-painted in idle time by warm()), then kept as small canvases, one per facing and flash state.
   ==================================================================================== */
const $=id=>document.getElementById(id);
const R=Math.random,TAU=Math.PI*2;
const rnd=(a,b)=>a+R()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>{n=Math.round(n);if(!(n>=1e4))return''+n;let i=-1;while(n>=1000&&i<4){n/=1000;i++;}return(n>=100?''+Math.round(n):n>=10?n.toFixed(1):n.toFixed(2))+'kmbtq'[i];};
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- canvas ---------- */
const cv=$("game");let ctx=cv.getContext("2d",{alpha:false});
let W=480,H=270,SCALE=3,Z=2,CW=960,CH=540,lightCv=null,hudB=0,lowQ=false,slowF=0,baseDt=.0167;
function resize(){
  const w=innerWidth||800,h=innerHeight||600;
  SCALE=Math.max(2,Math.round(Math.min(w,h)/250));
  W=Math.ceil(w/SCALE);H=Math.ceil(h/SCALE);
  let z=3;for(const c of[3.5,3,2.5,2])if(Number.isInteger(SCALE/c)){z=c;break;}
  if(lowQ&&z>=3)z/=2;if(window.__z)z=window.__z;
  CW=Math.ceil(W*z);CH=Math.ceil(H*z);
  hudB=0;cv.width=CW;cv.height=CH;cv.style.width=CW*SCALE/z+'px';cv.style.height=CH*SCALE/z+'px';
  ctx.imageSmoothingEnabled=false;
  if(z!==Z||!TILES.length){Z=z;buildWorldArt();warmI=0;warmT=setTimeout(warm,60);}
  buildScreen();
}
addEventListener('resize',resize);

/* ---------- colour ---------- */
const K='#0a0f0e';
const pk=(r,g,b,a)=>(((a===undefined?255:a)<<24)|(b<<16)|(g<<8)|r)>>>0;
function h2r(h){h=h.replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255];}
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return[h,s,l];}
function hsl2rgb(h,s,l){h=(((h%360)+360)%360)/360;const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
  return[Math.round(f(h+1/3)*255),Math.round(f(h)*255),Math.round(f(h-1/3)*255)];}
const hueTo=(h,target,amt)=>h+clamp(((target-h+540)%360)-180,-amt,amt);
/* five tones from one colour: shadows lean cool, highlights lean warm */
/* deg is a tier (1-3) for the tougher enemy tints. Each tier pulls every hue into its own colour family, so a tier reads at
   a glance: 1 drowned blue, 2 ember red, 3 the Hush's violet. A sprite that already lives in that family takes the tier's
   second colour instead (teal, amber, plum), so no enemy keeps its old look and no two tiers meet in the same purple.
   The tints are kept duller and a little darker than the base enemies on purpose: a screen full of tier-3 foes must stay
   a calm backdrop, and nothing in a crowd may come near the pink of an enemy bullet. */
const TIER=[null,[206,170,.8,.92],[10,38,.82,.86],[256,296,.7,.8]];
const hdist=(a,b)=>Math.abs((((a-b)%360)+540)%360-180);
function ramp(hex,deg,alt){let[r,g,b]=h2r(hex),[h,s,l]=rgb2hsl(r,g,b);
  if(deg){const t=TIER[deg],c=t[alt?1:0];h=c+((((h-c)%360+540)%360)-180)*.2;s=s>.06?Math.min(.78,s*t[2]+.04):s;l*=t[3];[r,g,b]=hsl2rgb(h,s,l);}
  const m=(hh,ss,ll)=>{const c=hsl2rgb(hh,clamp(ss,0,1),clamp(ll,0,1));return pk(c[0],c[1],c[2]);};
  return[m(hueTo(h,250,24),s*1.05,l*.4),m(hueTo(h,250,12),s*1.02,l*.68),pk(r,g,b),m(hueTo(h,55,9),s*.95,l+(1-l)*.3),m(hueTo(h,55,16),s*.85,l+(1-l)*.62)];}
function tierAlt(hex,deg){const c=h2r(hex),q=rgb2hsl(c[0],c[1],c[2]);return q[1]>.12&&hdist(q[0],TIER[deg][0])<42;}
function mkPal(def,deg){const o={},keep=def._keep||'';let alt=false;if(deg)for(const k in def)if(k[0]!=='_'&&!keep.includes(k)){alt=tierAlt(def[k],deg);break;}
  for(const k in def)if(k[0]!=='_')o[k]=ramp(def[k],deg&&!keep.includes(k)?deg:0,alt);return o;}
const OL=pk(11,15,20),WR=[0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff],KR=[OL,OL,OL,OL,OL];

/* ---------- painter: shapes in world units, rasterised at any density ---------- */
function Pix(w,h,s){this.w=w;this.h=h;this.s=s;this.pw=Math.max(1,Math.round(w*s));this.ph=Math.max(1,Math.round(h*s));this.b=new Uint32Array(this.pw*this.ph);this.ox=w/2;this.oy=h/2;this.cl=null;}
const PP=Pix.prototype;
const shd=(u,v,nz)=>{const I=-u*.42-v*.62+nz*.3-.05;return I>.62?4:I>.28?3:I>-.22?2:I>-.52?1:0;};
PP.e=function(cx,cy,rx,ry,m,t){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,ox=this.ox+.5/s,oy=this.oy+.5/s,
    i0=Math.max(0,Math.floor((cx-rx+this.ox)*s)),i1=Math.min(pw-1,Math.ceil((cx+rx+this.ox)*s)),j0=Math.max(0,Math.floor((cy-ry+this.oy)*s)),j1=Math.min(this.ph-1,Math.ceil((cy+ry+this.oy)*s)),fl=m===0?0:t!==undefined?m[t]:-1;
  for(let j=j0;j<=j1;j++){const v=(j/s-oy+1/s-cy)/ry;for(let i=i0;i<=i1;i++){const u=(i/s-ox+1/s-cx)/rx,d=u*u+v*v;if(d>=1)continue;const k=j*pw+i;if(cl&&!cl[k])continue;b[k]=fl>=0?fl:m[shd(u,v,Math.sqrt(1-d))];}}};
PP.r=function(x0,y0,x1,y1,m,t,rad){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,rr=rad||0,cx=(x0+x1)/2,cy=(y0+y1)/2,hx=(x1-x0)/2,hy=(y1-y0)/2,
    i0=Math.max(0,Math.round((x0+this.ox)*s)),i1=Math.min(pw,Math.round((x1+this.ox)*s)),j0=Math.max(0,Math.round((y0+this.oy)*s)),j1=Math.min(this.ph,Math.round((y1+this.oy)*s)),fl=m===0?0:t!==undefined?m[t]:-1;
  for(let j=j0;j<j1;j++){const y=(j+.5)/s-this.oy;for(let i=i0;i<i1;i++){const x=(i+.5)/s-this.ox;
    if(rr){const qx=Math.abs(x-cx)-(hx-rr),qy=Math.abs(y-cy)-(hy-rr);if(qx>0&&qy>0&&qx*qx+qy*qy>rr*rr)continue;}
    const k=j*pw+i;if(cl&&!cl[k])continue;if(fl>=0){b[k]=fl;continue;}const I=-(x-cx)/hx*.32-(y-cy)/hy*.6;b[k]=m[I>.42?3:I>-.3?2:1];}}};
PP.l=function(x0,y0,x1,y1,w0,m,t,w1){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,r0=w0/2,r1=(w1===undefined?w0:w1)/2,rm=Math.max(r0,r1),dx=x1-x0,dy=y1-y0,L2=dx*dx+dy*dy||1e-6,
    i0=Math.max(0,Math.floor((Math.min(x0,x1)-rm+this.ox)*s)),i1=Math.min(pw-1,Math.ceil((Math.max(x0,x1)+rm+this.ox)*s)),j0=Math.max(0,Math.floor((Math.min(y0,y1)-rm+this.oy)*s)),j1=Math.min(this.ph-1,Math.ceil((Math.max(y0,y1)+rm+this.oy)*s)),fl=m===0?0:t!==undefined?m[t]:-1;
  for(let j=j0;j<=j1;j++){const y=(j+.5)/s-this.oy;for(let i=i0;i<=i1;i++){const x=(i+.5)/s-this.ox,q=clamp(((x-x0)*dx+(y-y0)*dy)/L2,0,1),r=r0+(r1-r0)*q,u=(x-x0-dx*q)/r,v=(y-y0-dy*q)/r,d=u*u+v*v;
    if(d>=1)continue;const k=j*pw+i;if(cl&&!cl[k])continue;b[k]=fl>=0?fl:m[shd(u,v,Math.sqrt(1-d))];}}};
PP.p=function(pts,m,t){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,n=pts.length>>1;let xa=1e9,xb=-1e9,ya=1e9,yb=-1e9;
  for(let i=0;i<n;i++){xa=Math.min(xa,pts[2*i]);xb=Math.max(xb,pts[2*i]);ya=Math.min(ya,pts[2*i+1]);yb=Math.max(yb,pts[2*i+1]);}
  const i0=Math.max(0,Math.floor((xa+this.ox)*s)),i1=Math.min(pw-1,Math.ceil((xb+this.ox)*s)),j0=Math.max(0,Math.floor((ya+this.oy)*s)),j1=Math.min(this.ph-1,Math.ceil((yb+this.oy)*s)),col=m===0?0:m[t===undefined?2:t];
  for(let j=j0;j<=j1;j++){const y=(j+.5)/s-this.oy;for(let i=i0;i<=i1;i++){const x=(i+.5)/s-this.ox;let ins=false;
    for(let a=0,c=n-1;a<n;c=a++){const ax=pts[2*a],ay=pts[2*a+1],bx=pts[2*c],by=pts[2*c+1];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)ins=!ins;}
    if(!ins)continue;const k=j*pw+i;if(cl&&!cl[k])continue;b[k]=col;}}};
/* free-form: fn(x,y) returns a packed colour, or 0 to leave the pixel alone */
PP.fn=function(x0,y0,x1,y1,fn){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,i0=Math.max(0,Math.floor((x0+this.ox)*s)),i1=Math.min(pw-1,Math.ceil((x1+this.ox)*s)),j0=Math.max(0,Math.floor((y0+this.oy)*s)),j1=Math.min(this.ph-1,Math.ceil((y1+this.oy)*s));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=fn((i+.5)/s-this.ox,(j+.5)/s-this.oy);if(!c)continue;const k=j*pw+i;if(cl&&!cl[k])continue;b[k]=c;}};
PP.dot=function(x,y,wu,hu,m,t){const s=this.s,pw=this.pw,b=this.b,cl=this.cl,wp=Math.max(1,Math.round(wu*s)),hp=Math.max(1,Math.round(hu*s)),i0=Math.round((x+this.ox)*s-wp/2),j0=Math.round((y+this.oy)*s-hp/2),col=m===0?0:m[t===undefined?2:t];
  for(let j=Math.max(0,j0);j<Math.min(this.ph,j0+hp);j++)for(let i=Math.max(0,i0);i<Math.min(pw,i0+wp);i++){const k=j*pw+i;if(cl&&!cl[k])continue;b[k]=col;}};
PP.ol=function(col,diag){const pw=this.pw,ph=this.ph,b=this.b,o=new Uint8Array(pw*ph);if(col===undefined)col=OL;
  for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const k=j*pw+i;if(b[k])continue;
    if((i>0&&b[k-1])||(i<pw-1&&b[k+1])||(j>0&&b[k-pw])||(j<ph-1&&b[k+pw])||(diag&&((i>0&&j>0&&b[k-pw-1])||(i<pw-1&&j>0&&b[k-pw+1])||(i>0&&j<ph-1&&b[k+pw-1])||(i<pw-1&&j<ph-1&&b[k+pw+1]))))o[k]=1;}
  for(let k=0;k<o.length;k++)if(o[k])b[k]=col;};
PP.part=function(fn,oc){const main=this.b,lay=this.b=new Uint32Array(main.length),pc=this.cl;this.cl=null;fn();
  if(oc!==0){this.ol(oc);if(this.thick)this.ol(oc);}
  this.b=main;this.cl=pc;for(let k=0;k<lay.length;k++)if(lay[k])main[k]=lay[k];};
PP.clip=function(fn){const pc=this.cl;this.cl=this.b.slice();fn();this.cl=pc;};
PP.halo=function(rgb,al){const pw=this.pw,ph=this.ph,b=this.b;let fr=new Uint8Array(pw*ph);for(let k=0;k<fr.length;k++)fr[k]=b[k]?1:0;
  const n=Math.max(1,Math.round(al.length*this.s/2));
  for(let q=0;q<n;q++){const nx=fr.slice(),a=al[Math.min(al.length-1,q*al.length/n|0)],col=pk(rgb[0],rgb[1],rgb[2],a);
    for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){const k=j*pw+i;if(fr[k])continue;if((i>0&&fr[k-1])||(i<pw-1&&fr[k+1])||(j>0&&fr[k-pw])||(j<ph-1&&fr[k+pw])){nx[k]=1;b[k]=col;}}fr=nx;}};
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

/* a flame with its base at x,y: h tall, w half-wide; co outer ramp, ci inner ramp */
function cFlame(P,x,y,h,w,ph,co,ci){P.fn(x-w-1,y-h,x+w+1,y+.2,(X,Y)=>{const t=(Y-(y-h))/h;if(t<0||t>1)return 0;
  const wd=w*(t>.68?Math.sqrt(Math.max(0,1-((t-.68)/.32)*((t-.68)/.32))):Math.pow(t/.68,1.3)),xx=Math.abs(X-x-Math.sin(ph+t*3)*w*.35*(1-t));
  return xx>wd?0:xx<wd*.35&&t>.55?ci[4]:xx<wd*.68&&t>.3?ci[2]:co[2];});}
/* a chain of round segments along a quadratic curve (necks, hoses, tails) */
function cCurve(P,x0,y0,x1,y1,x2,y2,w0,w1,m,t,n){n=n||8;let px=x0,py=y0;for(let i=1;i<=n;i++){const u=i/n,v=1-u,x=v*v*x0+2*v*u*x1+u*u*x2,y=v*v*y0+2*v*u*y1+u*u*y2;
  P.l(px,py,x,y,w0+(w1-w0)*(i-1)/n,m,t,w0+(w1-w0)*u);px=x;py=y;}}


/* ---------- sprite registry ----------
   A sprite is painted the first time it is drawn at the current density and kept as up to four small canvases
   (facing right / left, normal / white flash). Whole-canvas blits of small images are the fastest path there is. */
const SPRS=[];
function psp(w,h,paint,def,f,deg){const s={w:w,h:h,paint:paint,def:def||{},deg:deg||0,f:f||0,z:0,px:null,c:null,pw:0,ph:0,hi:null,icon:null,_url:null};SPRS.push(s);return s;}
function anim(w,h,paint,def,n,extra){const a=[];for(let i=0;i<n+(extra||0);i++)a.push(psp(w,h,paint,def,i));a.cyc=n;return a;}
function getPal(s){const d=s.def,c=d._c||(Object.defineProperty(d,'_c',{value:{},enumerable:false}),d._c);return c[s.deg]||(c[s.deg]=mkPal(d,s.deg));}
function rend(s,scale,thick){const P=new Pix(s.w,s.h,scale);P.thick=!!thick;s.paint(P,s.rows?null:getPal(s),s.f,s);return P;}
/* old-style string-grid sprites still work: one character is one world unit */
function legacyPaint(P,_,f,s){const cache={},rows=s.rows,pal=s.lpal,sc=P.s;
  for(let j=0;j<P.ph;j++){const r=rows[Math.min(rows.length-1,j/sc|0)];for(let i=0;i<P.pw;i++){const ch=r[i/sc|0];if(!ch||ch==='.')continue;let c=cache[ch];
    if(c===undefined){const hx=ch==='k'?K:pal[ch];c=cache[ch]=hx?ramp(hx,ch==='k'?0:s.deg)[2]:0;}if(c)P.b[j*P.pw+i]=c;}}}
function spr(rows,pal){const w=Math.max(...rows.map(r=>r.length)),s=psp(w,rows.length,legacyPaint,null);s.rows=rows;s.lpal=pal||{};return s;}
function hueSpr(s,deg){if(!deg)return s;const t=psp(s.w,s.h,s.paint,s.def,s.f,deg);t.rows=s.rows;t.lpal=s.lpal;return t;}
function cvFrom(buf,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer),w,h),0,0);return c;}
function bake(s,scale,thick){const P=rend(s,scale||Z,thick);s.px=P.b;s.pw=P.pw;s.ph=P.ph;s.z=Z;s.c=[null,null,null,null];s.hi=null;}
function variant(s,i){const pw=s.pw,ph=s.ph,b=s.px;let o=b;
  if(i){o=new Uint32Array(pw*ph);for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){let v=b[y*pw+x];if(!v)continue;if(i&2){if((v>>>24)<200)v=0;else if(v!==OL){const r=v&255,g=v>>8&255,bl=v>>16&255;v=pk(r+(255-r)*.8|0,g+(255-g)*.8|0,bl+(255-bl)*.8|0);}}o[y*pw+(i&1?pw-1-x:x)]=v;}}
  return s.c[i]=cvFrom(o,pw,ph);}
/* elites and bosses: the same painter run at Z*sc, so big foes are sharp instead of stretched */
/* scale 2 is the elite size: those also get a gold rim so they stand out in a crowd (the box grows a unit each way to hold it) */
const RIM=[pk(255,214,90),pk(214,130,30)];
function bakeHi(s,sc){const h={w:s.w,h:s.h,paint:s.paint,def:s.def,deg:s.deg,f:s.f,rows:s.rows,lpal:s.lpal};
  if(sc===2&&!s.noRim){h.w+=2;h.h+=2;bake(h,Z*sc,true);const P=new Pix(1,1,1);P.pw=h.pw;P.ph=h.ph;P.b=h.px;for(let k=Math.max(1,Math.round(Z*.7));k>0;k--)P.ol(RIM[0]);P.ol(RIM[1]);h.w=(s.w+2)*sc;h.h=(s.h+2)*sc;}
  else{bake(h,Z*sc,sc>=2);h.w=s.w*sc;h.h=s.h*sc;}
  (s.hi||(s.hi={}))[sc]=h;return h;}
/* paint every sprite a few milliseconds at a time while the page is idle, so nothing has to be painted mid-fight */
let warmI=0,warmT=0;
function warm(){clearTimeout(warmT);const t0=performance.now();
  while(warmI<SPRS.length&&performance.now()-t0<4){const s=SPRS[warmI++];if(s.z!==Z)bake(s);if(s.paint===pMaw&&!(s.hi&&s.hi[3]))bakeHi(s,3);}
  if(warmI<SPRS.length)warmT=setTimeout(warm,30);}
function ds(s,x,y,left,white,sc){
  if(!s)return;if(s.z!==Z)bake(s);
  if(sc&&sc!==1)s=(s.hi&&s.hi[sc])||bakeHi(s,sc);
  const i=(left?1:0)|(white?2:0);
  ctx.drawImage(s.c[i]||variant(s,i),Math.round(x*Z-s.pw/2),Math.round(y*Z-s.ph/2));
}
/* DOM icons: fixed 2 px per unit on a 20 px tile (bigger sprites keep their own size), so CSS can show them 1:1 or 2:1 */
function url(s){s=s.icon||s;if(s._url)return s._url;const P=rend(s,s.iconZ||2),c=document.createElement('canvas');c.width=Math.max(20,P.pw);c.height=Math.max(20,P.ph);
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(P.b.buffer),P.pw,P.ph),(c.width-P.pw)>>1,(c.height-P.ph)>>1);return s._url=c.toDataURL();}

/* crisp pixel shapes in world units: no anti-aliased arcs, one path per shape, two spans per row */
function wrect(x,y,w,h){ctx.fillRect(Math.round(x*Z),Math.round(y*Z),Math.max(1,Math.round(w*Z)),Math.max(1,Math.round(h*Z)));}
function ring(x,y,r,t,dash,ph){
  x=Math.round(x*Z);y=Math.round(y*Z);r=Math.round(r*Z);if(r<1)return;t=Math.max(1,Math.round((t||1)*Z*.6));
  ctx.beginPath();
  if(dash){let dx=r,dy=0,err=1-r;const o=t>>1;
    while(dx>=dy){for(let k=0;k<8;k++){const px=k&1?dy:dx,py=k&1?dx:dy,qx=k&2?-px:px,qy=k&4?-py:py;const a=(Math.atan2(qy,qx)/TAU+1+ph)*dash;if(a-Math.floor(a)>.5)continue;ctx.rect(x+qx-o,y+qy-o,t,t);}
      dy++;if(err<0)err+=2*dy+1;else{dx--;err+=2*(dy-dx)+1;}}
  }else{const ri=r-t,r2=r*r+r,i2=ri*ri+ri;
    for(let dy=-r;dy<=r;dy++){const wo=Math.sqrt(r2-dy*dy)|0,d2=i2-dy*dy;if(ri<=0||d2<0)ctx.rect(x-wo,y+dy,2*wo+1,1);else{const wi=Math.sqrt(d2)|0;if(wo>wi){ctx.rect(x-wo,y+dy,wo-wi,1);ctx.rect(x+wi+1,y+dy,wo-wi,1);}}}}
  ctx.fill();
}
function disc(x,y,r){
  x=Math.round(x*Z);y=Math.round(y*Z);r=Math.round(r*Z);if(r<1)return;ctx.beginPath();const r2=r*r+r;
  for(let dy=-r;dy<=r;dy++){const w=Math.sqrt(r2-dy*dy)|0;ctx.rect(x-w,y+dy,2*w+1,1);}
  ctx.fill();
}

/* ---------- painters: characters ---------- */
/* hero frames: 0-3 idle (3 is a blink), 4-9 walk cycle. Sprite faces right; lantern hangs in front. The box is 20 x 20
   with the feet where they were on the old 20 x 18 box, so draw heroes one unit higher than their position.
   def._k picks the bearer: 0 Wick (lampwright's brimmed hat, scarf), 1 Bryn (straw hat, sickle on the back), 2 Oda (moth
   antennae, ruff, eye-spots on the cape), 3 Sel (bent storm hat, forked rod), 9 the First Bearer (boss: frames 0-3 walk, 4 lantern raised). */
function pHero(P,c,f,s){
  const kd=s.def._k|0,kp=kd===9,cast=kp&&f===4,walk=kp?f<4:f>=4,a=walk?(kp?f/4:(f-4)/6)*TAU:0,sn=Math.sin(a),b=walk?-Math.abs(sn)*.8:(f===1||f===2?.4:0),
    lf=sn*2,la=walk?Math.max(0,Math.cos(a))*1.2:0,lb=walk?Math.max(0,-Math.cos(a))*1.2:0,sw=walk?Math.sin(a-.9)*.7:(f===2?.3:f===3?.15:0),rg=s.def._rg,lt=s.def._ph||rg;
  P.oy+=1;
  if(kd===1)P.part(()=>{P.l(-2.6,3.4+b,-5,-3.4+b,.8,c.w);cCurve(P,-5,-3.2+b,-9,-4.6+b,-6.4,-8.8+b,1.5,.3,c.s,3,6);P.clip(()=>cCurve(P,-5.2,-3.6+b,-8.6,-4.8+b,-6.4,-8.6+b,.5,.2,c.s,4,6));});
  P.part(()=>{if(kp){P.p([-2.4,-1.4+b,-6-sw,4.6,-6.4-sw,8.4,-4.8-sw,6.6,-3.8-sw,8.6,-2.6-sw*.5,6.6,-1.4,8.2,.6,6.4,2,0+b],c.K,1);P.clip(()=>{P.p([-2.4,-1.4+b,-5-sw,5,-3.6-sw,6.4,-1,1+b],c.K,2);});}
    else{P.p([-2.4,-1.4+b,-5-sw,5.2,-4.4-sw,6.8,-1.6-sw*.5,6.2,.6,6.4,2,0+b],c.K,1);P.clip(()=>{P.p([-2.4,-1.4+b,-4.2-sw,5,-3-sw,6.2,-1,1+b],c.K,2);
      if(kd===2){P.e(-3.5-sw*.8,3.6,1.15,1.15,c.m,3);P.e(-3.5-sw*.8,3.6,.5,.5,c.K,0);P.dot(-2.2-sw*.5,5.4,.6,.6,c.m,2);}});}});
  if(kd===0)P.part(()=>{P.l(-1.6,-.4+b,-5.4-sw*1.6,.4+b+sw,1.3,c.l,2,.7);P.l(-1.8,.2+b,-4.4-sw,2.4+b,1.1,c.l,1,.5);});
  P.part(()=>{P.l(-1.1,3.6+b*.4,-1.1-lf,7.1-lb,1.9,c.b,1);P.dot(-.7-lf,7.5-lb,2.6,1.1,c.b,0);});
  P.part(()=>{P.l(1.1,3.6+b*.4,1.1+lf,7.1-la,1.9,c.b);P.dot(1.5+lf,7.5-la,2.6,1.1,c.b,1);});
  P.part(()=>{P.e(0,1.5+b,3.3,3.7,c.c);P.clip(()=>{P.r(-4,3.1+b,4,4,c.b,1);P.dot(.6,3.55+b,.9,.9,c.l,3);P.p([-3.4,-1+b,-1.2,5.4+b,-3.6,5.4+b],c.K,1);
    if(kd===0){P.r(-1.6,3.9+b,.2,5.4+b,c.h,2,.3);}if(kd===3)P.p([.4,-.4+b,-.6,1.4+b,.3,1.4+b,-.3,2.9+b,1.5,.9+b,.6,.9+b,1.2,-.4+b],c.l,3);});});
  /* lantern on its pole (the Bearer lifts it to cast) */
  const py=cast?-3:0,lx=sw*.5;
  P.part(()=>{P.l(5.4,3.4+b,6.2,-6.4+b+py,.8,c.w);P.l(6.2,-6.4+b+py,7.8,-6.6+b+py,.8,c.w);if(kd===3){P.l(6.2,-6.4+b,5.2,-8.4+b,.7,c.w,3,.3);P.l(6.2,-6.4+b,7.2,-8.6+b,.7,c.w,3,.3);}});
  P.part(()=>{P.r(6.7+lx,-5+b+py,9+lx,-1.6+b+py,c.d,1,.4);P.clip(()=>{P.r(7.1+lx,-4.3+b+py,8.6+lx,-2.3+b+py,c.l,kp&&!lt?1:3);if(!kp||lt)P.dot(7.85+lx,-3.3+b+py,.7,1.1,WR,0);else{P.dot(7.6+lx,-3.7+b+py,.4,.4,c.g,4);P.l(7.2+lx,-2.6+b+py,8.4+lx,-4+b+py,.25,c.d,0);}});});
  P.dot(7.85+sw*.25,-5.6+b+py,.5,.9,c.d,1);
  P.part(()=>{P.l(1.8,-.2+b,5,2.2+b+py*.6,1.9,c.c);P.e(5.4,2.5+b+py*.6,1,1,c.f,kp?1:undefined);});
  if(kd===2)P.part(()=>{for(const x of[-2.4,-.8,.8,2.3])P.e(x,-.5+b+(x>0?.2:0),1.05,.85,c.m);});
  P.part(()=>{if(kd===2||kd===9)P.p([-2.6,-5.6+b,-5.2,-7.4+b-sw*.5,-3.6,-3.6+b],c.K,2);P.e(0,-3.7+b,3.9,3.7,c.c);
    P.clip(()=>{P.e(1.2,-3.1+b,2.8,2.5,c.f);P.e(1.2,-5.9+b,3.4,1.5,c.K,1);
      if(kp){for(const x of[.7,2.8]){P.dot(x,-3+b,.9,rg?1.5:1.1,c.e,rg?2:4);P.dot(x,-3.2+b,.4,.4,WR,0);}}
      else{if(f===3){P.dot(.7,-2.9+b,1,.5,c.e,0);P.dot(2.8,-2.9+b,1,.5,c.e,0);}else{P.dot(.7,-3+b,.8,1.4,c.e,0);P.dot(2.8,-3+b,.8,1.4,c.e,0);}
        P.dot(1.8,-1.3+b,1,.4,c.e,2);}});
    P.l(-1.6,-6+b,3.6,-4.9+b,.9,c.c,3);});
  if(kd===0)P.part(()=>{P.r(-2.9,-9.4+b,2.9,-5.9+b,c.h,undefined,1);P.l(-4.9,-6.2+b,5.6,-5.5+b,1.2,c.h,1);P.clip(()=>{P.r(-3,-7.5+b,3,-6.7+b,c.l,2);P.dot(.4,-7.1+b,.8,.8,c.l,4);});});
  else if(kd===1)P.part(()=>{P.p([-6.4,-5+b,.2,-9.8+b,6.8,-4.6+b,3,-5.4+b,-2.6,-5.6+b],c.h,2);P.clip(()=>{P.p([-6.4,-5+b,.2,-9.8+b,-1,-5.6+b],c.h,3);P.p([3.4,-5.4+b,.2,-9.8+b,6.8,-4.6+b],c.h,1);for(const x of[-4.4,-2.2,2.2,4.4])P.l(.2,-9.8+b,x,-5.2+b,.3,c.h,0);P.l(-5,-5.9+b,5.4,-5.5+b,.4,c.h,0);});});
  else if(kd===2)P.part(()=>{cCurve(P,-.8,-7+b,-1.2,-9.4+b,-3.2,-10.2+b-sw*.4,.6,.4,c.m,2,5);cCurve(P,1.4,-7.2+b,1.6,-9.6+b,3.6,-10.3+b-sw*.4,.6,.4,c.m,3,5);P.e(-3.3,-10.2+b-sw*.4,.6,.6,c.m,4);P.e(3.7,-10.3+b-sw*.4,.6,.6,c.m,4);});
  else if(kd===3)P.part(()=>{P.p([-3.6,-6+b,-1.4,-8.8+b,-5.4-sw*.6,-10.6+b,-1.6,-10.2+b,1.8,-8.6+b,4.4,-5.4+b],c.h,2);P.l(-5.2,-6.1+b,5.8,-5.2+b,1.2,c.h,1);
    P.clip(()=>{P.p([-3.6,-6+b,-1.4,-8.8+b,-.6,-8.4+b,-1.6,-6+b],c.h,3);P.l(-3.4,-6.9+b,4,-6.2+b,.6,c.l,2);P.dot(-.2,-7.9+b,.5,.5,c.l,4);});});
  if(kp&&lt)P.halo(rg?[150,90,255]:[99,214,193],rg?[100,56,26]:[60,26]);
}
function heroSpr(c,C,k,ex){const def=Object.assign({c:c,K:C,f:'#e9c9a0',e:'#2a1a12',b:'#5a4632',l:'#f4b740',w:'#8a6a42',d:'#3a3340',_keep:'feblwd',_k:k|0},ex||{}),a=anim(20,20,pHero,def,10);a.idle=a.slice(0,4);a.walk=a.slice(4);a[0].iconZ=3;return a;}
/* merchant: striped stall, counter with wares, hooded trader. 2 frames. */
function pMerch(P,c,f){const b=f?.4:0;
  P.part(()=>{P.r(-12,-6,-11,11,c.o,1);P.r(11,-6,12,11,c.o,1);});
  P.part(()=>{P.e(0,2.4+b,4.8,3,c.a);P.e(0,-1.8+b,3.5,3.4,c.a);
    P.clip(()=>{P.e(.2,-1.2+b,2.5,2.2,c.f);P.e(.2,-3.9+b,3.2,1.5,c.A,1);P.dot(-.8,-1.2+b,.8,1.2,c.e,0);P.dot(1.3,-1.2+b,.8,1.2,c.e,0);});});
  P.part(()=>{P.r(-11,4.6,11,11.4,c.o,undefined,.6);P.clip(()=>{for(let x=-7;x<=7;x+=3.5)P.r(x-.2,5.6,x+.2,11.4,c.o,0);P.r(-11,9.6,11,10,c.o,0);});P.r(-12,3.2,12,5,c.o,3,.5);});
  P.part(()=>{P.e(-7.2,2.3,1.3,1.2,c.r);P.dot(-7.2,.9,.9,.9,c.y,4);});
  P.part(()=>{P.e(6.6,2.6,1.5,.8,c.y);P.e(6.6,2,1.5,.8,c.y);P.e(6.6,1.4,1.5,.8,c.y);});
  P.part(()=>{P.p([3.2,1.2,4.6,3.2,1.8,3.2],c.g,3);});
  P.part(()=>{P.fn(-14,-12,14,-5,(x,y)=>{const sc=-6.4+Math.abs(Math.sin(x*Math.PI/4))*-1.2-(y<-11?9:0);if(y>sc+1.9||y<-11.6||Math.abs(x)>13.4)return 0;const st=Math.floor((x+14)/4)&1,m=st?c.a:c.A;return m[y>sc+.9?1:y<-10.6?3:2];});});
  P.part(()=>{P.l(-8.6,-5,-8.6,-3.4,.4,c.o,0);P.r(-9.5,-3.4,-7.7,-1,c.d,1,.3);P.clip(()=>P.r(-9.1,-2.9,-8.1,-1.5,c.y,3));});
}
const merchDef=(a,A)=>({a:a,A:'#e8e0c8',f:'#e9c9a0',e:'#2a1a12',o:'#8a5a30',y:'#f4b740',r:'#e2553e',g:'#63d6c1',d:'#3a3340',_keep:'Afeoyrgd'});
function merchSpr(a,A){return anim(30,24,pMerch,merchDef(a,A),2);}

function pMud(P,c,f){const q=[0,.5,1,.5][f&3],y=1.2+q*.5;
  P.part(()=>{P.e(0,y+2,5+q*.5,1.9-q*.2,c.g);P.e(0,y-.2,4.3+q*.4,3.7-q*.7,c.g);
    P.clip(()=>{P.e(-1.9,y-1.9,1.3,.8,c.g,4);P.e(2.9,y+1.9,.8,.5,c.g,1);P.e(-3,y+2.2,.6,.4,c.g,3);});
    P.dot(.3,y+.2,1,1.7,c.e,0);P.dot(2.5,y+.2,1,1.7,c.e,0);P.dot(.1,y-.3,.5,.5,WR,0);P.dot(2.3,y-.3,.5,.5,WR,0);P.dot(1.4,y+1.9,1.4,.5,c.e,0);});
  if(f===1)P.part(()=>P.e(-3.6,y-3.4,.7,.7,c.g));
}
function pGnat(P,c,f){const wy=[-3.6,-1.8,1.4,-1.8][f&3],b=f&1?.4:0;
  for(const sg of[-1,1])P.part(()=>P.l(sg*.6-.4,-.6+b,sg*4.4-.4,wy+b,1.1,c.w,undefined,2.8),c.w[0]);
  P.part(()=>{P.l(-.8,2+b,-1.4,3.6+b,.5,c.p,0);P.l(.6,2.2+b,.6,3.8+b,.5,c.p,0);P.l(2,2+b,2.8,3.4+b,.5,c.p,0);});
  P.part(()=>{P.e(-1.6,1+b,2.1,1.7,c.p);P.e(1.2,.4+b,2.2,2,c.p);P.clip(()=>{P.r(-2.6,-1,-2.1,3,c.p,0);P.r(-1.3,-1,-.8,3,c.p,0);});
    P.dot(.9,.1+b,1,1,c.r,3);P.dot(2.7,.1+b,1,1,c.r,3);P.l(3.2,1.4+b,4.8,2.6+b,.6,c.p,1,.3);});
}
function pHusk(P,c,f){const a=f/4*TAU,sw=Math.sin(a),b=-Math.abs(sw)*.5;
  P.part(()=>{P.l(-1.2,3.6,-1.2-sw*1.3,6.6,1.8,c.H);P.dot(-.8-sw*1.3,7,2.2,.9,c.H,0);});
  P.part(()=>{P.l(1.2,3.6,1.2+sw*1.3,6.6,1.8,c.h);P.dot(1.6+sw*1.3,7,2.2,.9,c.H,1);});
  P.part(()=>P.l(-1,-.6+b,3.4,.8+b+sw*.6,1.5,c.H));
  P.part(()=>{P.e(0,1.5+b,2.9,3.4,c.h);P.clip(()=>{P.l(-3,.2+b,3,1.4+b,.5,c.H,1);P.l(-3,2.2+b,3,3.2+b,.5,c.H,1);P.l(-3,4+b,3,4.6+b,.5,c.H,1);});});
  P.part(()=>{P.l(-.8,-5.6+b,-2,-7.2+b,.7,c.H,3);P.l(.6,-5.8+b,.9,-7.6+b,.7,c.H,3);P.e(.4,-3.3+b,3.1,2.9,c.h);
    P.clip(()=>{P.dot(.2,-3.5+b,1.3,1.5,c.m,0);P.dot(2.5,-3.5+b,1.3,1.5,c.m,0);P.dot(.4,-3.4+b,.6,.7,c.e,3);P.dot(2.7,-3.4+b,.6,.7,c.e,3);P.dot(1.5,-1.5+b,2,.8,c.m,0);P.dot(1,-1.5+b,.4,.5,c.h,4);P.dot(2,-1.5+b,.4,.5,c.h,4);});});
  P.part(()=>{P.l(1.2,-.2+b,4.9,.3+b-sw*.6,1.7,c.h);P.dot(5.3,.9+b-sw*.6,.5,1,c.h,1);});
}
function pWisp(P,c,f){const sw=[-.9,0,.9,0][f&3],b=f&1?.4:0;
  P.part(()=>{P.l(0,.4+b,sw*1.5,-5.2+b,5.4,c.w,undefined,.7);P.e(0,1.6+b,3.3,3.3,c.w);
    P.clip(()=>{P.e(-.2,2+b,2,2.1,c.W,3);P.e(-.3,2.3+b,1,1.1,c.W,4);});
    P.dot(-1,1.1+b,1,1.6,c.e,1);P.dot(1.3,1.1+b,1,1.6,c.e,1);},c.w[0]);
  P.dot(-2.8+sw,5.6,.7,.7,c.w,3);P.dot(2.4-sw,5.1,.7,.7,c.w,3);P.dot(0,6-b,.5,.5,c.w,4);
  P.halo([127,214,232],[70,30]);
}
function pBrute(P,c,f){const a=f/4*TAU,sw=Math.sin(a),b=-Math.abs(sw)*.5;
  P.part(()=>{P.l(-2.4,4.4,-2.4-sw,7,2.8,c.B);P.l(2.4,4.4,2.4+sw,7,2.8,c.B);P.dot(-2-sw,7.6,3.2,1,c.B,0);P.dot(2.8+sw,7.6,3.2,1,c.B,0);});
  P.part(()=>{P.l(-5,-1.8+b,-6.3,3+b+sw*.9,2.6,c.B,undefined,3.4);P.e(-6.4,4.2+b+sw*.9,1.9,1.8,c.B);});
  P.part(()=>{P.e(0,.6+b,5.7,5.3,c.b);P.clip(()=>{P.e(.9,2.4+b,3.3,2.7,c.b,3);P.r(-6,4.6+b,6,7,c.B,1);P.dot(.6,5.1+b,1.2,1,c.t,2);P.e(-3.2,-2.6+b,1.6,1,c.b,3);});});
  P.part(()=>{P.e(1.7,-3.6+b,2.7,2.3,c.b);
    P.clip(()=>{P.l(.2,-4.6+b,3.9,-4.3+b,.7,c.B,0);P.dot(1,-3.7+b,.9,.9,c.r,3);P.dot(3,-3.7+b,.9,.9,c.r,3);P.dot(2,-2.3+b,2.4,.6,c.B,0);});
    P.dot(.9,-1.9+b,.7,1.4,c.t,3);P.dot(3.2,-1.9+b,.7,1.4,c.t,3);});
  P.part(()=>{P.l(5,-1.8+b,6.3,3+b-sw*.9,2.8,c.b,undefined,3.6);P.e(6.4,4.2+b-sw*.9,2,1.9,c.b);P.clip(()=>P.dot(6.6,4.9+b-sw*.9,2,.4,c.B,1));});
}
function pSkit(P,c,f){const cr=f===4,da=f===5,k=f&1,by=cr?.8:0;
  P.part(()=>{for(let i=0;i<3;i++){const x=-3.4+i*2.8,ph=((i+k)&1)?1:-1,ex=da?-2.6:ph*.9,ln=cr?1.4:2.9;
    P.l(x,by-1.6,x+ex,by-1.6-ln,.7,c.s,1);P.l(x,by+1.6,x+ex,by+1.6+ln,.7,c.s,1);}});
  P.part(()=>{P.l(5.2,by-.9,7,by-.4,.7,c.r,2,.4);P.l(5.2,by+.9,7,by+.4,.7,c.r,2,.4);});
  P.part(()=>{P.e(-.8,by,da?5.6:4.8,cr?2.3:2.8,c.s);
    P.clip(()=>{P.r(-1.9,by-3,-1.4,by+3,c.s,0);P.r(-4,by-3,-3.5,by+3,c.s,0);P.r(.4,by-3,.9,by+3,c.s,0);P.e(-1,by-1.5,2.6,.6,c.s,4);});});
  P.part(()=>{P.e(3.7,by,2.1,2,c.s);P.dot(4.3,by-1,1,1,c.r,3);P.dot(4.3,by+1,1,1,c.r,3);});
}
function pToad(P,c,f){const sp=f===4,t=[0,.4,.8,.4][f&3];
  P.part(()=>{P.e(-3.8,3.4,1.9,1.2,c.t);P.e(3.8,3.4,1.9,1.2,c.t);});
  P.part(()=>{P.e(0,1.1,5.3,3.7,c.t);
    P.clip(()=>{P.e(.8,3,3.2+t*.6,1.5+t*.6,c.T,3);P.dot(-3.2,.2,.8,.8,c.t,4);P.dot(-1.8,-1.4,.8,.8,c.t,4);P.dot(3.8,.6,.8,.8,c.t,4);P.dot(-4,1.8,.6,.6,c.t,0);
      if(sp){P.e(1.4,1.5,2.4,1.5,c.m,0);P.e(1.6,1.9,1.2,.7,c.y,2);}else P.l(-1.8,1.2,4.2,1.2,.5,c.m,0);});});
  for(const x of[-2.1,2.7])P.part(()=>{P.e(x,-2.3,1.7,1.6,c.t);P.clip(()=>{P.dot(x+.3,-2.4,1.7,1.5,c.y,3);P.dot(x+.5,-2.4,.6,1.5,c.m,0);});});
}
function pBloat(P,c,f){const sw=f>=4,r=sw?5.5+(f&1)*.4:4.3+[0,.2,.45,.2][f&3],m=sw?c.O:c.o;
  P.part(()=>{P.l(-1.7,r-1,-2.1,Math.min(6.2,r+1),.9,m,1);P.l(1.7,r-1,2.1,Math.min(6.2,r+1),.9,m,1);});
  P.part(()=>{P.e(0,-.2,r,r,m);
    P.clip(()=>{P.e(-r*.42,-r*.5,r*.3,r*.18,m,4);P.e(r*.5,r*.3,r*.2,r*.16,m,1);P.e(-r*.55,r*.3,r*.15,r*.13,m,1);P.e(r*.1,r*.62,r*.36,r*.2,sw?c.y:m,3);
      P.dot(-.5,-.8,1.1,sw?1.9:1.4,c.e,0);P.dot(2.1,-.8,1.1,sw?1.9:1.4,c.e,0);
      P.l(-.6,1.5,2.4,1.5,.5,c.e,0);P.dot(.3,1.5,.4,1.3,c.e,0);P.dot(1.5,1.5,.4,1.3,c.e,0);});});
}
function pEel(P,c,f){const a=f/4*TAU,Y=u=>Math.sin(a+u*5.2)*1.4*(1-u*.55);
  P.part(()=>{P.p([-8,Y(0)-1.4,-6.2,Y(0),-8,Y(0)+1.4],c.b,1);
    for(let i=0;i<=12;i++){const u=i/12,x=-6.4+u*10.6,r=.8+u*1.5;P.e(x,Y(u),r+.5,r,c.b);}
    P.clip(()=>{for(let i=2;i<=12;i++){const u=i/12,x=-6.4+u*10.6,r=.8+u*1.5;P.dot(x,Y(u)+r*.55,1.1,.6,c.B,3);if(i%3===0)P.dot(x,Y(u)-r*.5,.6,.6,c.B,4);}});});
  const hy=Y(1);P.part(()=>{P.e(5.2,hy,2.5,2.1,c.b);P.clip(()=>{P.dot(5.9,hy-.7,1.1,1.1,WR,0);P.dot(6.2,hy-.7,.5,.5,KR,0);P.l(5.4,hy+1,7.8,hy+.7,.5,c.b,0);P.e(4,hy+1.4,1.6,.6,c.B,3);});});
}
function pBrood(P,c,f){const q=[0,.3,.6,.3][f&3];
  P.part(()=>{for(const x of[-4.6,-1.8,1.4,4.2])P.l(x,4.2,x*1.12,6.7,1.3,c.v,1);});
  P.part(()=>{P.e(-.8,.2,6.3+q*.3,5.3-q*.3,c.v);
    P.clip(()=>{P.e(-.4,4,4.4,1.6,c.v,1);});
    for(const[x,y,r]of[[-3.8,-1.8,1.5],[-1.1,-3.2,1.3],[-4.6,1.4,1.2],[-1.6,.4,1.7],[1.3,-1.8,1.2],[-2.6,2.8,1.1]])P.clip(()=>{P.e(x,y,r+q*.25+.3,r+q*.25+.3,c.v,0);P.e(x,y,r+q*.25,r+q*.25,c.V);});});
  P.part(()=>{P.e(4.8,1.3,2.7,2.5,c.v);P.clip(()=>{for(const[x,y]of[[4.3,.5],[6,.5],[5.2,1.7]])P.dot(x,y,.9,.9,c.e,3);P.l(4.2,3,6.6,3,.5,c.v,0);});P.dot(4.6,3.6,.5,.8,WR,0);P.dot(6,3.6,.5,.8,WR,0);});
}
function pFrog(P,c,f){const lp=f===4,q=[0,.3,.5,.3][f&3];
  if(lp){P.part(()=>{P.l(-2,1.4,-5.8,3.4,1.7,c.g);P.l(-2,-.4,-6,.8,1.4,c.g,1);P.e(-6,3.6,1,.6,c.g);});
    P.part(()=>{P.e(.6,0,4.7,2.7,c.g);P.clip(()=>{P.e(1.2,1.6,3.2,1.2,c.G,3);P.l(1.6,.7,5,.7,.5,c.e,0);});});
    P.part(()=>P.l(2.8,1.6,5.8,3,1.2,c.g));
  }else{P.part(()=>{P.e(-3.3,2.8,2.5,1.9,c.g);P.e(3.2,3.4,1.7,1,c.g);P.e(-4.2,4.2,1.6,.7,c.g);});
    P.part(()=>{P.e(0,.9-q*.3,4.4,3.2+q*.3,c.g);P.clip(()=>{P.e(.9,2.6,3,1.6+q*.3,c.G,3);P.l(.2,.9,4.2,.9,.5,c.e,0);P.dot(-2.6,-.4,.7,.7,c.g,0);P.dot(-1.2,-1.6,.6,.6,c.g,0);});});}
  const ey=lp?-1.9:-2.3-q*.3;for(const x of[.5,3.1])P.part(()=>{P.e(x,ey,1.5,1.5,c.g);P.clip(()=>{P.dot(x+.2,ey-.1,1.5,1.5,c.G,4);P.dot(x+.4,ey-.1,.7,1.1,c.e,0);});});
}
function pGazer(P,c,f){const ch=f===4,fi=f===5,a=f/4*TAU,b=f<4?[0,.4,.7,.4][f]:.3;
  P.part(()=>{for(const x of[-2.4,0,2.4])P.l(x,3+b,x+Math.sin(a+x)*1,6.2,1.2,c.f,undefined,.5);});
  P.part(()=>{P.e(0,b-1,4.8,4.6,c.w);
    P.clip(()=>{P.l(-4.4,b-1.4,-2.4,b-.6,.4,c.r,2);P.l(-3.6,b+1.6,-2,b+.6,.4,c.r,2);P.l(3.2,b+2,4.4,b+1,.4,c.r,2);
      const ir=ch?2.8:fi?3.1:2.4;P.e(1.1,b-.7,ir+.4,ir+.4,c.r,0);P.e(1.1,b-.7,ir,ir,fi?c.y:c.r);
      if(fi)P.e(1.3,b-.7,1.5,1.5,WR,0);else P.e(1.4,b-.7,ch?.6:1.1,ch?1.9:1.1,KR,0);
      P.dot(.1,b-1.9,.8,.8,WR,0);
      P.e(0,b-6.4,6,2.6,c.f);P.e(0,b+5.2,6,1.6,c.f,1);});});
}
/* the Bog Maw: painted on a 14-unit box, always shown at three times that. Frames 0-3 breathe, 4 roar (wind-up), 5 gape (charge and volleys).
   The town well, grown teeth: a squat bog toad seen three-quarters on, facing right, that still carries the well on its back,
   the mossy stone ring, the snapped winch post and a frayed end of rope. Pale throat, dark hide, one wide mouth. */
function pMaw(P,c,f){const q=[0,.35,.7,.35][f&3],op=f===4?3.1:f===5?2.6:1+q*.55,b=f<4?q*.3:0,ang=f>=4,sw=f<4?[-.45,0,.45,0][f]:.9,my=2.3+b;
  /* far legs */
  P.part(()=>{P.e(-4.4,5.6,2.3,1.1,c.B);P.l(3.9,2.6+b,4.9,5.5,1.9,c.B,1,1.4);for(let k=0;k<3;k++){P.dot(-5.6+k*1,6.4,.4,.5,c.t,2);P.dot(4.4+k*.6,6.3,.35,.5,c.t,2);}});
  /* the winch post, behind the body */
  P.part(()=>{P.l(-5.3,-1+b,-5.6,-5.4+b,1,c.o,2,.8);P.l(-5.7,-5.3+b,-3,-5.8+b,.8,c.o,1,.6);P.l(-5.5,-3.8+b,-4.3,-5.5+b,.5,c.o,0);});
  /* body */
  P.part(()=>{P.e(-.6,1.3+b,6,4.8,c.b);
    P.clip(()=>{P.e(2.2,5.4+b,4.6,2.6,c.w,2);P.e(2.6,6+b,3.2,1.5,c.w,3);P.e(-4,3.6+b,2.4,2.2,c.B,2);
      for(const[x,y,r]of[[-5.2,-.4,.5],[-3.6,1.2,.38],[-5,2.6,.32],[4.9,-.2,.34]]){P.e(x+.12,y+b+.12,r,r,c.b,0);P.e(x,y+b,r,r,c.b,3);}
      /* the mouth: lip, dark gullet, tongue, uneven teeth */
      P.e(1.5,my,4.75,op+.4,c.B,0);P.e(1.5,my,4.4,op,c.m,1);P.e(1.9,my+op*.3,3,op*.62,c.g,1);P.e(1.6,my+op*.48,1.7,op*.36,c.g,2);
      for(let k=-3;k<=3;k++){const x=1.5+k*1.2,u=(x-1.5)/4.4,dy=op*Math.sqrt(Math.max(0,1-u*u)),ln=Math.min(k&1?1:1.7,op*.7);
        P.p([x-.5,my-dy-.1,x+.5,my-dy-.1,x+.1,my-dy+ln],c.t,k&1?2:3);}
      for(let k=-2;k<=2;k++){const x=2.1+k*1.3,u=(x-1.5)/4.4,dy=op*Math.sqrt(Math.max(0,1-u*u)),ln=Math.min(k&1?1.3:.8,op*.5);
        P.p([x-.45,my+dy+.1,x+.45,my+dy+.1,x,my+dy-ln],c.t,2);}});});
  /* the well's stone ring, sunk into the back, and the frayed rope still hanging over it */
  P.part(()=>{P.e(-3,-2.5+b,3.1,1.7,c.s);
    P.clip(()=>{P.e(-3,-2.8+b,2.1,.85,c.m,0);P.e(-3.5,-2.6+b,1,.25,c.B,2);
      for(const x of[-5,-3.6,-2.2,-.9])P.dot(x,-1.45+b,.3,.9,c.s,0);
      P.e(-5,-1.6+b,1.2,.7,c.k,2);P.dot(-4.4,-1.2+b,.5,.8,c.k,2);P.e(-.6,-1.9+b,.8,.5,c.k,1);});});
  P.part(()=>{P.l(-3.3,-5.75+b,-3.3+sw*.6,-4+b,.3,c.t,1);P.dot(-3.3+sw*.6,-3.9+b,.5,.5,c.t,2);},0);
  /* eyes on raised mounds, the near one bigger */
  for(const[x,y,r]of[[4.5,-1.5,1.25],[1.8,-2.3,1.55]])P.part(()=>{P.e(x,y+b,r,r*.95,c.b);
    P.clip(()=>{P.e(x+.15,y+b+.1,r*.72,r*.7,ang?c.g:c.r,ang?3:undefined);P.dot(x+.25,y+b+.1,.34,r*1.05,c.m,0);P.dot(x-.3,y+b-.35,.3,.3,WR,0);
      P.p([x-r-.3,y+b-r*(ang?.9:1.2),x+r+.3,y+b-r*(ang?.15:.75),x+r+.3,y+b-r-.4,x-r-.3,y+b-r-.4],c.B,ang?0:1);});});
  /* near foreleg, planted */
  P.part(()=>{P.l(-2.4,2.4+b,-2.8,5.2,2.3,c.b,undefined,1.9);P.e(-2.5,5.7,2,.9,c.b);for(let k=0;k<3;k++)P.dot(-3.4+k*1,6.4,.4,.5,c.t,3);});
}

/* ---------- painters: pickups, projectiles, props ---------- */
function pGem(P,c,f){
  P.part(()=>{P.p([0,-3.9,2.9,-1.2,2.9,1.2,0,3.9,-2.9,1.2,-2.9,-1.2],c.a,2);
    P.clip(()=>{P.p([0,-3.9,0,-1.2,-2.9,-1.2],c.a,4);P.p([0,-3.9,2.9,-1.2,0,-1.2],c.a,3);P.p([-2.9,-1.2,0,-1.2,0,1.2,-2.9,1.2],c.a,3);P.p([0,-1.2,2.9,-1.2,2.9,1.2,0,1.2],c.a,2);P.p([-2.9,1.2,0,1.2,0,3.9],c.a,1);P.p([0,1.2,2.9,1.2,0,3.9],c.a,0);});});
  if(f===1)P.dot(-1.3,-1.9,.5,.5,WR,0);if(f===2){P.dot(-1.3,-1.9,.5,1.7,WR,0);P.dot(-1.3,-1.9,1.7,.5,WR,0);}if(f===3)P.dot(1.3,1.5,.5,.5,WR,0);
}
function pCoin(P,c,f){const rx=[2.8,2,.75,2][f&3];
  P.part(()=>{P.e(0,0,rx,2.8,c.y);P.clip(()=>{if(rx>1){P.e(0,0,rx*.62,1.8,c.y,1);P.e(-.1,-.1,rx*.5,1.5,c.y,3);P.dot(0,0,Math.max(.5,rx*.3),1.6,c.y,1);}P.dot(-rx*.5,-1.4,.5,.6,WR,0);});});
}
function pHeart(P,c,f){
  P.part(()=>{P.fn(-4.5,-4,4.5,4,(x,y)=>{const X=x/3.4,Y=-(y-.3)/3.4,q=X*X+Y*Y-1;return q*q*q-X*X*Y*Y*Y<=0?c.r[shd(x/4.2,y/4.2,.55)]:0;});
    P.clip(()=>{P.e(-2,-1.7,.9,.6,c.r,4);P.dot(-2.3,-1.9,.5,.5,WR,0);});});
}
function pMagnet(P,c,f){
  P.part(()=>{P.fn(-4.5,-4.5,4.5,4.5,(x,y)=>{const yy=y-.4,ax=Math.abs(x);let ins;if(yy>0){const d=Math.hypot(x,yy);ins=d>1.5&&d<3.8;}else ins=ax>1.5&&ax<3.8&&yy>-3.6;
    return ins?(yy<-2.2?c.w:c.r)[shd(x/4,y/4.4,.5)]:0;});});
}
function pBomb(P,c,f){
  P.part(()=>{P.l(1.4,-1.8,2.6,-3.4,.8,c.f,1);});
  P.part(()=>{P.e(-.3,1,3.3,3.3,c.d);P.clip(()=>{P.e(-1.5,-.3,.9,.6,c.d,4);P.r(.6,-2.6,2.2,-1.6,c.d,3,.3);});});
  if(f&1){P.dot(2.9,-3.8,.6,.6,c.y,3);P.dot(2.9,-3.8,.3,.3,WR,0);}else{P.dot(2.9,-3.8,.5,1.7,c.y,3);P.dot(2.9,-3.8,1.7,.5,c.y,3);P.dot(2.9,-3.8,.5,.5,WR,0);}
}
function pChest(P,c,f){
  P.part(()=>{P.r(-4.6,-.6,4.6,4,c.o,undefined,.4);P.r(-4.8,-3.6,4.8,-.2,c.o,3,1.4);P.clip(()=>{P.r(-5,-.9,5,-.2,c.y,2);P.r(-3.4,-4,-2.6,4,c.y,1);P.r(2.6,-4,3.4,4,c.y,1);P.dot(0,.2,1.4,1.8,c.y,3);P.dot(0,.4,.5,.7,KR,0);});});
}
/* ember bolt: 16 headings, f = heading index (f 16 = the icon, pointing up and right) */
function pEmber(P,c,f){const a=f>=16?-Math.PI/4:f/16*TAU,dx=Math.cos(a),dy=Math.sin(a),k=P.w/12;
  P.part(()=>{P.l(-dx*4.4*k,-dy*4.4*k,dx*2.2*k,dy*2.2*k,.6*k,c.o,2,4*k);P.l(-dx*2.6*k,-dy*2.6*k,dx*2.2*k,dy*2.2*k,.4*k,c.y,2,2.8*k);P.e(dx*2.3*k,dy*2.3*k,1.05*k,1.05*k,c.y,4);P.dot(dx*2.5*k,dy*2.5*k,.6*k,.6*k,WR,0);},c.o[0]);
  P.halo([244,150,50],[90,45]);
}
/* firefly, side on: dark head and thorax, a lit abdomen behind, two glassy wings that beat (f 0 up, 1 down) */
function pFly(P,c,f){const k=P.w/9,u=f&1;
  P.part(()=>{if(u){P.l(.5*k,-.5*k,-2.6*k,-1.7*k,.9*k,c.w,4,1.5*k);P.l(.5*k,-.2*k,-2.2*k,.1*k,.7*k,c.w,3,1.1*k);}else{P.l(.5*k,-.7*k,-1.5*k,-3.3*k,.9*k,c.w,4,1.6*k);P.l(.9*k,-.8*k,.9*k,-3.4*k,.8*k,c.w,3,1.3*k);}},c.w[1]);
  P.part(()=>{P.l(.3*k,.9*k,0,1.9*k,.3*k,c.d,1);P.l(1.3*k,.9*k,1.6*k,1.9*k,.3*k,c.d,1);P.l(2.7*k,-.4*k,3.7*k,-1.5*k,.3*k,c.d,2);
    P.e(-1.6*k,.5*k,2*k,1.4*k,c.g);P.clip(()=>{P.dot(-.7*k,.5*k,.35*k,3*k,c.g,1);P.dot(-1.8*k,.5*k,.35*k,3*k,c.g,1);P.e(-2.3*k,.5*k,1*k,.8*k,c.g,4);P.dot(-3*k,.3*k,.5*k,.5*k,WR,0);});
    P.e(.8*k,.1*k,1.25*k,1.15*k,c.d);P.e(2.3*k,.3*k,.95*k,.9*k,c.d,1);P.clip(()=>{P.dot(2.6*k,.1*k,.45*k,.45*k,c.g,4);P.dot(.5*k,-.4*k,.6*k,.4*k,c.d,4);});},c.d[0]);
  P.halo([216,240,106],[110,60,25]);
}
function pMoth(P,c,f){const wy=[-3,-1.6,.6,-1.6][f&3];
  P.part(()=>{for(const sg of[-1,1]){P.l(sg*.5,-.2,sg*3.4,wy,1.2,c.W,undefined,3.4);P.l(sg*.5,.8,sg*2.4,wy*.3+2.2,1,c.G,undefined,2.2);}
    P.clip(()=>{for(const sg of[-1,1])P.dot(sg*2.8,wy*.85,.9,.9,c.y,2);});},c.G[0]);
  P.part(()=>{P.e(0,.4,.9,2,c.y);P.dot(-.7,-2.2,.4,1,c.y,3);P.dot(.7,-2.2,.4,1,c.y,3);},c.y[0]);
  P.halo([182,255,240],[80,35]);
}
function pGlaive(P,c,f){const a0=f>=8?.3:f/8*TAU/3;
  P.part(()=>{for(let k=0;k<3;k++){const a=a0+k*TAU/3,q=[];for(const[x,y]of[[.6,-1.1],[3.4,-2.6],[6.1,-1.2],[5.2,.2],[3.2,-.6],[1.1,1.1]]){const r=rot(x,y,a);q.push(r[0],r[1]);}P.p(q,c.w,3);
      const e=[];for(const[x,y]of[[1,-1.3],[3.4,-2.6],[6.1,-1.2],[3.5,-1.9]]){const r=rot(x,y,a);e.push(r[0],r[1]);}P.clip(()=>P.p(e,c.w,4));}
    P.e(0,0,1.7,1.7,c.w,1);P.e(0,0,.9,.9,c.h,3);});
}
/* bogfire flask: a round glass bottle with a burning rag in the neck; the fire inside stays level while the bottle turns */
function pFlask(P,c,f){const a=f>=8?.5:f/8*TAU,ux=Math.sin(a),uy=-Math.cos(a),k=P.w/10,cx=-ux*1.2*k,cy=-uy*1.2*k,tx=cx+ux*4.6*k,ty=cy+uy*4.6*k;
  P.part(()=>{P.l(cx+ux*1.6*k,cy+uy*1.6*k,cx+ux*3.7*k,cy+uy*3.7*k,1.5*k,c.w,3);P.e(cx,cy,2.6*k,2.6*k,c.w);
    P.clip(()=>{P.fn(cx-3*k,cy-3*k,cx+3*k,cy+3*k,(x,y)=>y<cy-.5*k?0:c.r[y<cy?4:x<cx-.9*k?3:x<cx+1*k?2:1]);P.e(cx-1.1*k,cy-1.3*k,.7*k,.5*k,WR,0);P.dot(cx+1.3*k,cy+1.4*k,.5*k,.5*k,c.r,4);});
    P.l(cx+ux*3.5*k,cy+uy*3.5*k,cx+ux*4*k,cy+uy*4*k,1.9*k,c.b,2);});
  P.part(()=>{P.e(tx,ty,.95*k,.95*k,c.f,2);P.e(tx,ty,.5*k,.5*k,c.f,4);},c.r[1]);
}
function pEbul(P,c,f){const r=2.5+(f&1)*.35;
  P.part(()=>{P.e(0,0,r+.3,r+.3,c.r,1);P.e(0,0,r-.3,r-.3,c.r,3);P.e(0,0,r*.5,r*.5,WR,0);},OL);
}
function pGlob(P,c,f){P.part(()=>{P.e(0,.2,2.8,2.7,c.p);P.clip(()=>{P.e(-1,-1,.9,.7,c.p,4);});P.e(2.2,-2.2,.7,.7,c.p);},c.p[0]);P.halo([164,224,90],[60,25]);}
function pFlame(P,c,f){const k=P.w/6;
  P.fn(-3*k,-4.5*k,3*k,4*k,(x,y)=>{const t=(y/k+4)/7.4;if(t<0||t>1)return 0;const w=2.5*(t>.68?Math.sqrt(Math.max(0,1-((t-.68)/.32)*((t-.68)/.32))):Math.pow(t/.68,1.3)),xx=Math.abs(x/k-Math.sin(f*TAU/4+t*3)*.75*(1-t));
    return xx>w?0:xx<w*.3&&t>.58?c.y[4]:xx<w*.62&&t>.34?c.y[2]:c.o[2];});
  P.ol(c.o[0]);P.halo([244,120,40],[70,30]);
}
function pBub(P,c,f){if(f){P.dot(-1.2,0,.6,.6,c.p,3);P.dot(1.2,0,.6,.6,c.p,3);P.dot(0,-1.2,.6,.6,c.p,3);P.dot(0,1.2,.6,.6,c.p,3);}else{P.e(0,0,1.3,1.3,c.p,3);P.dot(-.3,-.3,.5,.5,WR,0);P.ol(c.p[1]);}}
function pSpark(P,c,f){const r=[.6,1.4,2.2,1.2][f&3];P.dot(0,0,.5,r*2,c.y,4);P.dot(0,0,r*2,.5,c.y,4);if(f===2)P.dot(0,0,1.2,1.2,c.y,3);P.dot(0,0,.5,.5,WR,0);}

function pWell(P,c,f){const dry=f===3;
  P.part(()=>{P.r(-7.4,-.4,7.4,6.6,c.s,undefined,1.6);
    P.clip(()=>{for(let k=0;k<3;k++){P.r(-8,2+k*1.9,8,2.3+k*1.9,c.s,0);for(let x=-7+(k&1)*1.6;x<8;x+=3.2)P.r(x,2.3+k*1.9-1.9,x+.3,2+k*1.9,c.s,0);}P.e(-4,5.8,2.4,1,c.g,1);P.e(5,6.2,1.6,.7,c.g,2);});
    P.e(0,-.6,7.6,3.9,c.s);
    P.clip(()=>{P.e(0,-.3,5.6,2.6,c.s,0);P.e(0,0,5.3,2.3,c.w,dry?0:1);
      if(!dry){P.e(.4,.5,3.6,1.3,c.w,2);const g=[[-2.6,-.6],[1.4,.8],[2.8,-.8],[-.6,1.2]];for(let k=0;k<3;k++){const p=g[(k+f)%4];P.dot(p[0],p[1],1.4-k*.3,.4,c.w,4);}}
      P.dot(-5.6,-2.2,1.2,.5,c.s,4);P.dot(-2,-3.8,1.6,.5,c.s,4);P.dot(4,-3.2,1.2,.5,c.s,4);});});
  if(!dry)P.halo([99,214,193],[45,20]);
}
/* ground props; f picks a variation */
function pReed(P,c,f){const B_=f&1?[[-2.6,-5,-.8],[-.6,-7,.4],[1.4,-6,.9],[3,-3.6,1.4],[-3.8,-2.6,-1.4]]:[[-2,-6.4,-1],[.2,-7.2,.2],[2.2,-5,1.2],[-3.6,-3.4,-1.6],[3.6,-2.4,1.6]];
  P.part(()=>{B_.forEach(([x,top,ln],i)=>{P.l(x,7.4,x+ln,top,1,c.g,1+(i%3),.4);});
    P.l(B_[0][0]+B_[0][2],B_[0][1]+2.4,B_[0][0]+B_[0][2],B_[0][1]+.2,1.4,c.y,2);P.l(B_[2][0]+B_[2][2],B_[2][1]+2.2,B_[2][0]+B_[2][2],B_[2][1]+.2,1.4,c.y,1);},c.g[0]);
}
function pStone(P,c,f){P.part(()=>{if(f&1){P.e(-.6,.6,4.2,2.8,c.s);P.e(3,1.6,2,1.6,c.s);}else{P.e(.4,.4,3.4,2.6,c.s);P.e(-2.8,1.6,1.8,1.3,c.s);}
    P.clip(()=>{P.e(f&1?-1.4:.2,-2,3,1.3,c.g,2);P.e(f&1?-2.4:-.6,-2.4,1.2,.6,c.g,3);});},c.s[0]);}
function pShroom(P,c,f){const S=f&1?[[-1.6,1.6,2],[1.8,.2,1.5]]:[[-.4,.6,2.3],[2.4,2.2,1.3],[-2.6,2.4,1.1]];
  P.part(()=>{for(const[x,y,r]of S){P.r(x-r*.22,y,x+r*.22,3.6,c.w,2);P.fn(x-r,y-r*.9,x+r,y+.1,(X,Y)=>{const u=(X-x)/r,v=(Y-y)/(r*.85);return v<=0&&u*u+v*v<1?c.t[shd(u,v,.6)]:0;});P.dot(x-r*.3,y-r*.5,.5,.5,c.t,4);}},c.t[0]);
  P.halo([63,184,164],[40,18]);}
function pTuft(P,c,f){const n=f&1?4:6;P.part(()=>{for(let i=0;i<n;i++){const u=i/(n-1)-.5;P.l(u*3,2.6,u*7,-2.4+Math.abs(u)*3,.8,c.g,1+(i%3),.35);}},c.g[0]);}
function pFlower(P,c,f){P.part(()=>{P.l(0,3,.3,-.4,.5,c.g,2);P.l(.2,1.6,1.6,.8,.6,c.g,1);},c.g[0]);
  P.part(()=>{const m=f&1?c.q:c.w;P.dot(-1,-1.4,1,1,m,3);P.dot(1.4,-1.4,1,1,m,3);P.dot(.2,-2.5,1,1,m,4);P.dot(.2,-.4,1,1,m,2);P.dot(.2,-1.4,.9,.9,c.y,3);},(f&1?c.q:c.w)[0]);}
function pLily(P,c,f){P.part(()=>{P.e(0,.3,3.4,1.7,c.g);P.clip(()=>{P.p([0,.3,4,-.6,4,1.2],0);P.l(-2.6,.3,0,.3,.4,c.g,1);P.l(-1.6,-.8,0,.3,.4,c.g,1);});if(f&1){P.e(-1,-.4,.9,.8,c.q);P.dot(-1,-.6,.5,.5,c.y,3);}},c.g[0]);}
function pLog(P,c,f){P.part(()=>{P.l(-5,.6,4.6,.6,4.4,c.o);P.clip(()=>{P.l(-6,-.8,5,-.8,.5,c.o,1);P.l(-3,1.4,2,1.4,.5,c.o,1);P.e(-2,-1.6,2.6,.9,c.g,2);P.e(2.4,-1.4,1.4,.6,c.g,3);});P.e(5.2,.6,1.5,2.2,c.o,3);P.clip(()=>{});P.e(5.2,.6,.8,1.3,c.o,1);P.l(-1.4,-1.4,-2.4,-3.2,.7,c.o,1);},c.o[0]);}
function pBones(P,c,f){P.part(()=>{if(f&1){P.l(-3,1.4,3,-.6,.9,c.w);P.e(-3.2,1.5,.9,.8,c.w);P.e(3.2,-.7,.9,.8,c.w);P.l(-1.6,-1.6,2,1.8,.8,c.w,1);}
    else{P.e(0,-.4,2.6,2.2,c.w);P.r(-1.4,1,1.4,2.6,c.w,1);P.clip(()=>{P.dot(-1,-.3,1.1,1.2,KR,0);P.dot(1.1,-.3,1.1,1.2,KR,0);P.dot(0,1,.5,.6,KR,0);P.dot(-.7,2.2,.4,.8,KR,0);P.dot(.5,2.2,.4,.8,KR,0);});}},c.w[0]);}
function pRock(P,c,f){P.part(()=>{P.e(-1,1,5.4,3.6,c.s);P.e(2.6,-.6,3.4,3.2,c.s);P.e(-3.4,2.6,2.6,1.8,c.s);
  P.clip(()=>{P.l(1,-3,2.4,1,.4,c.s,0);P.l(2.4,1,1.4,3.6,.4,c.s,0);P.e(-2.6,-1.9,3,1.2,c.g,2);P.e(3.4,-3.4,2,.9,c.g,3);P.e(-3.6,-2.3,1.2,.5,c.g,3);});},c.s[0]);}

/* ---------- painters: icons (10 x 10 units) ---------- */
function pScytheI(P,c,f){P.part(()=>{P.l(-3.6,4.2,1.4,-2.8,1,c.b);});
  P.part(()=>{P.p([.2,-3.9,2.6,-3.6,4.2,-1.6,4.4,1.6,3.6,3.6,3.2,1.2,2.2,-.8,.6,-2.2],c.w,3);P.clip(()=>{P.p([.2,-3.9,2.6,-3.6,4.2,-1.6,4.4,1.6,3.4,-.6,2,-2.6],c.w,4);P.l(.8,-2.6,3.4,2.4,.4,c.w,1);});});}
function pFlareI(P,c,f){P.part(()=>{for(let k=0;k<8;k++){const a=k*TAU/8+.2,l=k&1?3.6:4.6;P.l(Math.cos(a)*1.6,Math.sin(a)*1.6,Math.cos(a)*l,Math.sin(a)*l,1.2,c.y,k&1?2:3,.3);}P.e(0,0,2.5,2.5,c.y);P.clip(()=>{P.e(-.2,-.2,1.5,1.5,c.y,4);P.e(-.3,-.3,.7,.7,WR,0);});},c.o[1]);P.halo([244,183,64],[70,30]);}
function pStormI(P,c,f){P.part(()=>{P.e(-2.4,-1.8,2.2,1.6,c.c);P.e(.4,-2.6,2.6,2,c.c);P.e(2.8,-1.6,1.9,1.5,c.c);P.r(-3.6,-1.8,3.8,-.4,c.c,1,.6);});
  P.part(()=>{P.p([.8,-.8,-1.8,2,-.2,2,-1.4,4.6,2.4,.9,.7,.9,1.9,-.8],c.w,3);P.clip(()=>P.p([.8,-.8,-1.8,2,-.6,2,1.2,-.8],c.w,4));});}
function pCandleI(P,c,f){P.part(()=>{P.e(0,4,3.2,.9,c.d,2);});
  P.part(()=>{P.r(-1.6,-1,1.6,3.8,c.d,undefined,.5);P.clip(()=>{P.dot(-1.1,-.4,.5,1.6,c.d,4);P.dot(.9,-.6,.5,.9,c.d,3);});});
  P.dot(0,-1.5,.4,.9,KR,0);
  P.fn(-2,-4.8,2,-1.6,(x,y)=>{const t=(y+4.7)/2.9;if(t<0||t>1)return 0;const w=1.25*(t>.6?Math.sqrt(Math.max(0,1-((t-.6)/.4)*((t-.6)/.4))):t/.6),xx=Math.abs(x);return xx>w?0:xx<w*.45&&t>.5?c.Y[3]:c.y[2];});
  P.halo([226,85,62],[60,25]);}
/* charm icons are small pictures now; their painters (CHP) sit beside the relic icons in content_art.js */

/* ---------- sprite table ---------- */
const fan=(w,h,p,d,n)=>{const a=anim(w,h,p,d,n);a[0].fr=a;return a[0];};
const FIRE_={o:'#e2553e',y:'#f4b740'},STEEL={w:'#b9cdb6',h:'#9a6430'},MOTH={W:'#f2fffb',G:'#9be8d8',y:'#f4b740'},FLY_={g:'#b8d83a',d:'#3a3a22',w:'#e8f4d0'},
  LEAF={g:'#3d6a3a',y:'#7a5a34',s:'#5a6c64',t:'#3fb8a4',w:'#b9c8bc',q:'#e88ab0',o:'#5a4632'};
const SP={
  mud:anim(12,11,pMud,{g:'#6fae4c',e:'#0a0f0e',_keep:'e'},4),
  gnat:anim(12,10,pGnat,{p:'#8a5fb5',r:'#ff5a4a',w:'#cdb8e8',_keep:'r'},4),
  husk:anim(12,16,pHusk,{h:'#8f9a5a',H:'#66713e',m:'#2a1d18',e:'#f4b740',_keep:'me'},4),
  wisp:anim(10,14,pWisp,{w:'#7fd6e8',W:'#e6fbff',e:'#11222a',_keep:'e'},4),
  brute:anim(18,17,pBrute,{b:'#8a7258',B:'#5e4c36',r:'#ff5a4a',t:'#e8e0c8',_keep:'rt'},4),
  skit:anim(16,11,pSkit,{s:'#c9743a',r:'#fff3c4',_keep:'r'},4,2),
  maw:anim(14,14,pMaw,{b:'#3c726c',B:'#234844',w:'#b9b48a',r:'#f4b740',t:'#fff3c4',m:'#1a0e14',g:'#c23a4a',s:'#7f8c84',k:'#4f7d46',o:'#7a5a34',_keep:'rtmgsko'},4,2),
  toad:anim(13,11,pToad,{t:'#5a9a8a',T:'#9ac8b0',y:'#f4b740',m:'#1a2a26',_keep:'ym'},4,1),
  bloat:anim(13,13,pBloat,{o:'#d9703a',O:'#e2453a',y:'#fff3c4',e:'#0a0f0e',_keep:'ye'},4,2),
  eel:anim(17,9,pEel,{b:'#4a6ad0',B:'#9ab0ff'},4),
  brood:anim(17,15,pBrood,{v:'#7a4a8a',V:'#b58ac0',e:'#f4b740',_keep:'e'},4),
  frog:anim(13,11,pFrog,{g:'#a8c83a',G:'#e0f08a',e:'#2a1a12',_keep:'e'},4,1),
  gazer:anim(13,14,pGazer,{w:'#e8e0c8',r:'#e2553e',f:'#b06a6a',y:'#ffd24a',_keep:'wy'},4,2),
  gem:[{a:'#3fb8a4'},{a:'#f4b740'},{a:'#e2553e'}].map(d=>fan(7,9,pGem,d,4)),
  coin:fan(7,7,pCoin,{y:'#f4b740'},4),
  heart:psp(10,10,pHeart,{r:'#e2553e'}),
  magnet:psp(9,9,pMagnet,{r:'#e2553e',w:'#e8e0c8'}),
  bomb:fan(9,10,pBomb,{d:'#3a4a52',f:'#9a6430',y:'#f4b740'},2),
  chest:psp(11,10,pChest,{o:'#9a6430',y:'#f4b740'}),
  ember:psp(10,10,pEmber,FIRE_,16),
  orb:null,orb2:null,
  glaive:anim(14,14,pGlaive,STEEL,8),
  fly:fan(9,9,pFly,FLY_,2),
  flame:anim(6,9,pFlame,FIRE_,4),
  bub:anim(4,4,pBub,{p:'#d8ff8a'},2),
  flask:psp(10,10,pFlask,{r:'#e2553e',w:'#a8c8cc',b:'#9a6430',f:'#f4b740'},8),
  ebul:fan(9,9,pEbul,{r:'#e0408c'},2),
  reed:fan(10,16,pReed,LEAF,2),
  stone:fan(11,8,pStone,LEAF,2),
  shroom:fan(9,9,pShroom,LEAF,2),
  glob:psp(8,8,pGlob,{p:'#7ac83a'}),
  stall:psp(30,24,pMerch,merchDef('#e2553e')),
  well:fan(18,16,pWell,{s:'#6a7d74',w:'#3fb8a4',g:'#3d6a3a'},3),
  wellDry:psp(18,16,pWell,{s:'#4c5c56',w:'#16262e',g:'#2f4a34'},3),
  candleI:psp(10,10,pCandleI,{d:'#54446a',y:'#e2553e',Y:'#f4b740'}),
  scytheI:psp(10,10,pScytheI,{w:'#d4e3cf',b:'#9a6430'}),
  flareI:psp(10,10,pFlareI,{y:'#f4b740',o:'#c2461e'}),
  stormI:psp(10,10,pStormI,{c:'#6a8aa0',w:'#bff0ff'}),
  /* new, render-only */
  spark:anim(5,5,pSpark,{y:'#b6fff0'},4),
  tuft:fan(8,7,pTuft,LEAF,2),flower:fan(6,7,pFlower,LEAF,2),lily:fan(8,5,pLily,LEAF,2),log:psp(16,8,pLog,LEAF),bones:fan(9,7,pBones,{w:'#b9b8a0'},2),rock:psp(15,11,pRock,LEAF),
};
SP.ember.rot=anim(12,12,pEmber,FIRE_,16);
SP.flask.rot=anim(10,10,pFlask,SP.flask.def,8);
{const m=anim(9,8,pMoth,MOTH,4);SP.orb=m[1];SP.orb.fr=m;SP.orb2=m[2];}
SP.fly.icon=psp(10,10,pFly,FLY_,0);
SP.glaive[0].icon=psp(14,14,pGlaive,STEEL,8);

/* ---------- ground: tiles, shore, patches (rebuilt whenever Z changes) ---------- */
function seeded(s){return()=>{s=Math.imul(s^(s>>>15),2246822507)+0x9e3779b9|0;return((s^(s>>>13))>>>0)/4294967296;};}
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}
const B=1120,TU=32;
const hx=h=>{const c=h2r(h);return pk(c[0],c[1],c[2]);};
const GC=['#0f1e18','#13241c','#16291f','#1a3024','#254a2d','#2f5c35','#3f7340'].map(hx),
  MC=['#1b1c14','#252418','#2f2c1c','#3b3824','#4c4930','#37524c'].map(hx),WC=['#08141a','#0a1820','#10262e','#16353f','#2a5a62'].map(hx),
  SC=['#0f1e18','#3d3726','#2c2b1e','#191d18','#74b4a6','#2c5c5c','#17383f','#102a33','#0c2029','#4c452e'].map(hx);
let TS=64,TILES=[],TBUF=[],shoreCache=new Map(),PATCH=[];
function blob(b,T,cx,cy,rad,r,fn){const k=[];for(let i=0;i<8;i++)k.push(.7+r()*.5);
  const x0=Math.max(0,cx-rad*1.3|0),x1=Math.min(T-1,cx+rad*1.3|0),y0=Math.max(0,cy-rad*1.3|0),y1=Math.min(T-1,cy+rad*1.3|0);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-cx,dy=(y-cy)*1.25,d=Math.sqrt(dx*dx+dy*dy),a=(Math.atan2(dy,dx)/TAU+1)*8,i=a|0,f=a-i,e=rad*(k[i&7]*(1-f)+k[(i+1)&7]*f);if(d<e){const c=fn(d/e,x,y);if(c)b[y*T+x]=c;}}}
function mkGround(v,kind){const T=TS,b=new Uint32Array(T*T),r=seeded(v*977+13+kind*4099),z=Z;b.fill(GC[2]);
  for(let i=0;i<7;i++){const c=r()<.5?GC[1]:GC[3];blob(b,T,T*(.16+.68*r()),T*(.16+.68*r()),T*(.06+.1*r()),r,()=>c);}
  for(let i=0;i<26*z;i++)b[(r()*T|0)*T+(r()*T|0)]=GC[r()<.6?0:3];
  if(kind===1){const n=v%3===2?2:1;
    /* wet earth, not a hole: a pale dry rim, damp middle, a few glints of standing water, pebbles */
    for(let i=0;i<n;i++)blob(b,T,T*(n>1?.32+.36*i+.04*r():.42+.16*r()),T*(n>1?.4+.2*r():.44+.12*r()),T*(n>1?.2+.04*r():.27+.06*r()),r,(q,x,y)=>{const h=hash(x+v*91,y);
      return q>.95?MC[1]:q>.8?((h&15)===0?MC[4]:MC[3]):(h&127)===0?MC[4]:q<.42?((h&7)===0?MC[2]:MC[1]):(h&15)===1?MC[1]:MC[2];});
    for(let i=0;i<6;i++){const x=T*(.28+.44*r())|0,y=T*(.34+.32*r())|0,l=(2+r()*3)*z|0,c=i<3?MC[5]:MC[0];if(b[y*T+x]!==MC[1]&&b[y*T+x]!==MC[2])continue;for(let k=0;k<l;k++){const o=y*T+x+k;if(b[o]===MC[1]||b[o]===MC[2])b[o]=c;}}}
  if(kind===2){blob(b,T,T*(.42+.16*r()),T*(.44+.12*r()),T*.31,r,(q,x,y)=>q>.88?GC[0]:q>.74?MC[1]:q>.5?WC[2]:WC[1]);
    for(let i=0;i<5;i++){const x=T*(.3+.4*r())|0,y=T*(.36+.28*r())|0,l=(2+r()*4)*z|0;for(let k=0;k<l;k++)if(b[y*T+x+k]===WC[1]||b[y*T+x+k]===WC[2])b[y*T+x+k]=i<2?WC[4]:WC[3];}}
  const nb=kind?7:13;for(let i=0;i<nb;i++){const x=2+r()*(T-5)|0,y=4*z+r()*(T-5*z)|0,n=1+(r()*3|0);if(b[y*T+x]===WC[1]||b[y*T+x]===WC[2])continue;
    for(let k=0;k<n;k++){const xx=x+k*2-(n-1),hh=(1.2+r()*1.8)*z|0,ln=k-(n-1)/2;for(let q=0;q<hh;q++){const px=xx+Math.round(ln*q/hh*1.5);if(px>=0&&px<T&&y-q>=0)b[(y-q)*T+px]=q>=hh-1?GC[6]:q>hh*.45?GC[5]:GC[4];}}}
  if(!kind&&v%3===0)for(let i=0;i<3;i++){const x=3+r()*(T-6)|0,y=3+r()*(T-6)|0;b[y*T+x]=hx(i?'#d8d8b0':'#e8c860');b[(y+1)*T+x]=GC[5];}
  return b;}
function mkWater(v){const T=TS,b=new Uint32Array(T*T),r=seeded(4242+v*71),z=Z;b.fill(WC[1]);
  for(let i=0;i<10;i++)blob(b,T,T*r(),T*r(),T*(.05+.08*r()),r,()=>WC[0]);
  for(let i=0;i<16;i++){const x=r()*(T-8*z)|0,y=r()*T|0,l=(3+r()*5)*z|0,c=i<4?WC[3]:WC[2];for(let k=0;k<l;k++)b[y*T+x+k]=c;if(i<4)for(let k=l>>2;k<l>>1;k++)if(y+1<T)b[(y+1)*T+x+k]=WC[2];}
  return b;}
const shoreF=t=>1.4*Math.sin(t*TAU*2/128+1)+.9*Math.sin(t*TAU*5/128+2)+.45*Math.sin(t*TAU*11/128);
function shoreTile(tx,ty){
  const kf=t=>t===-36?1:t===-35?2:t===34?3:t===35?4:t<-36||t>35?5:0,kx=kf(tx),ky=kf(ty);
  if((!kx&&!ky)||kx===5||ky===5)return null;
  const key=(kx*6+ky)*4+(ky===0?ty&3:kx===0?tx&3:0);let c=shoreCache.get(key);if(c)return c;
  const T=TS,b=new Uint32Array(T*T),g=TBUF[(key>>2)%6],wt=TBUF[11+(key&1)],z=Z,fx=new Float32Array(T),fy=new Float32Array(T),ex=new Float32Array(T),ey=new Float32Array(T);
  for(let i=0;i<T;i++){const x=tx*TU+(i+.5)/z,y=ty*TU+(i+.5)/z;fx[i]=shoreF(x);fy[i]=shoreF(y);ex[i]=B-Math.abs(x);ey[i]=B-Math.abs(y);}
  for(let j=0;j<T;j++)for(let i=0;i<T;i++){const h=hash(i+tx*977,j+ty*31),d=Math.min(ex[i],ey[j])+fx[i]+fy[j]+((h&255)/255-.5)*.7;
    b[j*T+i]=d>7.5?g[j*T+i]:d>5.6?((h>>>8&31)===0?GC[4]:SC[0]):d>3.3?((h>>>8&15)===0?SC[9]:SC[1]):d>1.7?SC[2]:d>.6?SC[3]:d>-.5?((h>>>8&3)===0?SC[5]:SC[4]):d>-4?((h>>>8&63)===0?SC[5]:SC[6]):d>-9?SC[7]:d>-14?SC[8]:wt[j*T+i];}
  c=cvFrom(b,T,T);shoreCache.set(key,c);return c;}
/* big soft patches of darker moss and lighter meadow, dithered, laid over the tiles to hide the grid */
function mkPatch(v){const S=Math.round(112*Z),b=new Uint32Array(S*S),r=seeded(v*313+7),m=[];for(let i=0;i<5;i++)m.push([S*(.3+.4*r()),S*(.3+.4*r()),S*(.13+.1*r())]);
  const rgb=v&1?[70,120,70]:[2,8,10],al=v&1?[0,12,22,32]:[0,26,48,70],BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let f=0;for(const q of m){const dx=x-q[0],dy=y-q[1];f+=q[2]*q[2]/(dx*dx+dy*dy+1);}
    const lv=clamp((f-.8)*2.2+(BY[(x&3)+(y&3)*4]/16-.5)*.9,0,3.99)|0;if(lv)b[y*S+x]=pk(rgb[0],rgb[1],rgb[2],al[lv]);}
  return cvFrom(b,S,S);}

/* ---------- pre-rendered effects (per Z) ---------- */
const BAYER=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
function glowCv(rPx,rgb,peak,pw){const S=rPx*2,b=new Uint32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=Math.hypot(x+.5-rPx,y+.5-rPx)/rPx;if(d>=1)continue;const a=peak*Math.pow(1-d,pw||1.6),st=peak/7,q=Math.floor(a/st+BAYER[(x&7)+(y&7)*8]/64);if(q>0)b[y*S+x]=pk(rgb[0],rgb[1],rgb[2],Math.min(255,q*st));}
  return cvFrom(b,S,S);}
let GLOW={},shadowC=new Map(),poolC=new Map(),swipeC=new Map(),BOLTS=[],FOG=[],FONT=[],FW=6,FH=9;
function shadowFor(wPx){let c=shadowC.get(wPx);if(c)return c;const h=Math.max(2,Math.round(wPx*.42)),b=new Uint32Array(wPx*h),col=pk(2,6,8,90);
  for(let y=0;y<h;y++)for(let x=0;x<wPx;x++){const u=(x+.5-wPx/2)/(wPx/2),v=(y+.5-h/2)/(h/2),d=u*u+v*v;if(d<.7||(d<1&&((x+y)&1)))b[y*wPx+x]=col;}
  c=cvFrom(b,wPx,h);shadowC.set(wPx,c);return c;}
/* burning / poison pool of a given radius: tint, glowing inner edge, crisp rim */
function poolFor(rPx,kind){const key=kind*4096+rPx;let c=poolC.get(key);if(c)return c;if(poolC.size>14)poolC.clear();
  const S=rPx*2+1,b=new Uint32Array(S*S),A=kind===2?[[96,104,48],[150,160,80],[214,220,150]]:kind?[[122,200,58],[164,224,90],[216,255,138]]:[[226,85,62],[244,130,50],[255,210,120]],z=Z;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=Math.hypot(x-rPx,y-rPx);if(d>rPx+.5)continue;const e=rPx-d,h=hash(x,y),bz=BAYER[(x&7)+(y&7)*8];
    b[y*S+x]=e<Math.max(1,z*.6)?pk(A[1][0],A[1][1],A[1][2],kind?235:150):e<z*3.2?pk(A[1][0],A[1][1],A[1][2],bz<(1-e/(z*3.2))*64?(kind?100:70):40):(h&127)===0?pk(A[2][0],A[2][1],A[2][2],130):pk(A[0][0],A[0][1],A[0][2],bz<20?46:34);}
  c=cvFrom(b,S,S);poolC.set(key,c);return c;}
/* scythe sweep of a given reach, painted already turned to one of 32 headings and cropped to the arc */
function swipeFor(rPx,ai){const key=rPx*32+ai;let c=swipeC.get(key);if(c)return c;if(swipeC.size>10)swipeC.clear();
  const z=Z,a0=ai/32*TAU,band=9*z,ri=Math.max(0,rPx-band);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let k=0;k<=24;k++){const t=a0-1.15+2.3*k/24;for(const r of[ri,rPx]){const x=Math.cos(t)*r,y=Math.sin(t)*r;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
  x0=Math.floor(x0)-1;y0=Math.floor(y0)-1;const w=Math.ceil(x1)+2-x0,h=Math.ceil(y1)+2-y0,b=new Uint32Array(w*h),R2=rPx*rPx,I2=ri*ri,
    cols=[pk(255,255,255,255),pk(226,246,190,255),pk(150,214,110,230),pk(111,174,76,170),pk(79,140,70,110)];
  for(let y=0;y<h;y++){const dy=y+y0+.5;for(let x=0;x<w;x++){const dx=x+x0+.5,d2=dx*dx+dy*dy;if(d2>R2||d2<I2)continue;
    let a=Math.atan2(dy,dx)-a0;if(a>Math.PI)a-=TAU;else if(a<-Math.PI)a+=TAU;if(a<-1.15||a>1.15)continue;
    const th=Math.sin(Math.PI*(a+1.15)/2.3),e=(rPx-Math.sqrt(d2))/z,wd=8.5*th;if(e>wd)continue;const q=e/wd,bz=BAYER[(x&7)+(y&7)*8]/64;
    b[y*w+x]=q<.16?cols[0]:q<.34?cols[1]:q<.56?cols[2]:q<.78?(bz<.75?cols[3]:0):(bz<.4?cols[4]:0);}}
  c=cvFrom(b,w,h);c._ox=x0;c._oy=y0;swipeC.set(key,c);return c;}
function mkBolt(v,hPx){const r=seeded(v*91+5),z=Z,wPx=Math.round(13*z),c=document.createElement('canvas');c.width=wPx;c.height=hPx;const g=c.getContext('2d');
  const pts=[[wPx/2,hPx]];let x=wPx/2,y=hPx;while(y>0){y-=(5+r()*6)*z;x=clamp(x+(r()-.5)*8*z,2.5*z,wPx-2.5*z);pts.push([Math.round(x),Math.round(y)]);}
  const seg=(a,b2,t,col)=>{g.fillStyle=col;const n=Math.max(1,Math.abs(b2[1]-a[1]));for(let q=0;q<=n;q++){const xx=Math.round(a[0]+(b2[0]-a[0])*q/n);g.fillRect(xx-(t>>1),Math.round(a[1]+(b2[1]-a[1])*q/n),t,1);}};
  const t0=Math.max(3,Math.round(z*1.7)),t1=Math.max(1,Math.round(z*.6));
  for(let p=0;p<3;p++)for(let i=0;i<pts.length-1;i++){if(p===0)continue;else if(p===1)seg(pts[i],pts[i+1],t0,'#7fd6e8');else seg(pts[i],pts[i+1],t1,'#ffffff');
    if(p===1&&i%4===2){const q=pts[i],e=[clamp(q[0]+(r()<.5?-1:1)*(3+r()*3)*z,z,wPx-z),q[1]+(3+r()*4)*z];seg(q,e,Math.max(1,t1),'#7fd6e8');}}
  return c;}
function mkFog(v){const w=Math.round(220*Z),h=Math.round(80*Z),b=new Uint32Array(w*h),r=seeded(v*57+3),m=[];for(let i=0;i<7;i++)m.push([w*(.15+.7*r()),h*(.3+.4*r()),h*(.16+.14*r())]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let f=0;for(const q of m){const dx=(x-q[0])*.45,dy=y-q[1];f+=q[2]*q[2]/(dx*dx+dy*dy+1);}
    f*=Math.min(1,Math.min(x,w-x)/(w*.2))*Math.min(1,Math.min(y,h-y)/(h*.3));const lv=clamp((f-.9)*1.6+(BAYER[(x&7)+(y&7)*8]/64-.5),0,3.99)|0;if(lv)b[y*w+x]=pk(150,196,186,lv*4);}
  return cvFrom(b,w,h);}
/* damage numbers: a 5x7 pixel font, doubled with edge smoothing at the denser settings */
const GLY={'0':'01110100011001110101110011000101110','1':'00100011000010000100001000010001110','2':'01110100010000100010001000100011111','3':'11110000010000101110000010000111110','4':'00010001100101010010111110001000010','5':'11111100001111000001000011000101110','6':'00110010001000011110100011000101110','7':'11111000010001000100010000100001000','8':'01110100011000101110100011000101110','9':'01110100011000101111000010001001100',
  'k':'10000100001001010100110001010010010','m':'00000000001101010101101011010110101','b':'10000100001111010001100011000111110','t':'01000010001110001000010000100100110','q':'00000000000111110001100010111100001','.':'00000000000000000000000000110001100'};
const GLK=Object.keys(GLY),NUMC=[['#ffffff','#c4d2d6'],['#ffe89a','#f4b740'],['#ffab9c','#ff5a45']];
function mkFont(){const fs=Z>=3?2:1,gw=5*fs,gh=7*fs;FW=gw+1;FH=gh+2;FONT=[];
  const grids=GLK.map(ch=>{let g=[];for(let i=0;i<35;i++)g.push(GLY[ch][i]==='1'?1:0);let w=5,h=7;
    if(fs===2){const o=new Array(140).fill(0),at=(x,y)=>x<0||y<0||x>=5||y>=7?0:g[y*5+x];
      for(let y=0;y<7;y++)for(let x=0;x<5;x++){const p=at(x,y),a=at(x,y-1),b2=at(x+1,y),c=at(x-1,y),d=at(x,y+1);
        o[2*y*10+2*x]=c===a&&c!==d&&a!==b2?a:p;o[2*y*10+2*x+1]=a===b2&&a!==c&&b2!==d?b2:p;o[(2*y+1)*10+2*x]=d===c&&d!==b2&&c!==a?c:p;o[(2*y+1)*10+2*x+1]=b2===d&&b2!==a&&d!==c?d:p;}
      g=o;w=10;h=14;}
    return g;});
  for(let ci=0;ci<3;ci++){const cw=gw+2,H_=gh+2,top=hx(NUMC[ci][0]),bot=hx(NUMC[ci][1]);
    FONT.push(grids.map(g=>{const b=new Uint32Array(cw*H_);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(g[y*gw+x]){for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++){const k=(y+dy)*cw+x+dx;if(!b[k])b[k]=OL;}}
      for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(g[y*gw+x])b[(y+1)*cw+x+1]=y>=gh*.6?bot:top;return cvFrom(b,cw,H_);}));}
}
const GIX={};GLK.forEach((k,i)=>GIX[k]=i);
function drawNum(str,x,y,ci){const n=str.length,f=FONT[ci];let px=Math.round(x*Z-n*FW/2)-1;const py=Math.round(y*Z)-1;
  for(let i=0;i<n;i++){const g=f[GIX[str[i]]];if(g)ctx.drawImage(g,px+i*FW,py);}}
function buildWorldArt(){
  TS=Math.round(TU*Z);TBUF=[];for(let v=0;v<6;v++)TBUF.push(mkGround(v,0));for(let v=0;v<2;v++)TBUF.push(mkGround(v,1));for(let v=0;v<3;v++)TBUF.push(mkGround(v,2));for(let v=0;v<2;v++)TBUF.push(mkWater(v));for(let v=2;v<5;v++)TBUF.push(mkGround(v,1));
  TILES=TBUF.map(b=>cvFrom(b,TS,TS));shoreCache=new Map();PATCH=[0,1,2,3].map(mkPatch);
  shadowC=new Map();poolC=new Map();swipeC=new Map();
  GLOW={lamp:glowCv(Math.round(58*Z),[255,176,84],46,1.5),gold:glowCv(1,[0,0,0],0,1),red:glowCv(Math.round(26*Z),[255,60,40],70,1.3),bug:glowCv(Math.round(5*Z),[216,240,106],120,1.2)};
  FOG=[mkFog(0),mkFog(1)];mkFont();BOLTS=[];groundKey='';
}

/* ---------- per-screen assets: darkness overlay, ground cache ---------- */
let groundCv=null,groundG=null,groundCv2=null,groundG2=null,gTX=0,gTY=0,gNX=0,gNY=0,groundKey='',mmCv=null,mmG=null,mmT=0;
function buildScreen(){
  const rr=Math.max(CW,CH)*.62,b=new Uint32Array(CW*CH),hw=CW/2,hh=CH/2,r0=10*Z;
  for(let y=0;y<CH;y++){const dy=y+.5-hh,row=y*CW,by=(y&7)*8;for(let x=0;x<CW;x++){const dx=x+.5-hw,t=clamp((Math.sqrt(dx*dx+dy*dy)-r0)/(rr-r0),0,1),a=t<.45?t/.45*.1:t<.75?.1+(t-.45)/.3*.28:.38+(t-.75)/.25*.34,q=Math.floor(a*255/9+BAYER[(x&7)+by]/64);if(q>0)b[row+x]=pk(3,8,13,q*9);}}
  lightCv=cvFrom(b,CW,CH);
  gNX=Math.ceil(CW/TS)+3;gNY=Math.ceil(CH/TS)+3;groundCv=document.createElement('canvas');groundCv.width=gNX*TS;groundCv.height=gNY*TS;groundG=groundCv.getContext('2d',{alpha:false});groundCv2=document.createElement('canvas');groundCv2.width=gNX*TS;groundCv2.height=gNY*TS;groundG2=groundCv2.getContext('2d',{alpha:false});groundKey='';
  BOLTS=[];for(let v=0;v<5;v++)BOLTS.push(mkBolt(v,CH+Math.round(8*Z)));
  mmCv=document.createElement('canvas');mmG=mmCv.getContext('2d');mmT=0;
}
/* decoration scattered by tile hash */
/* 0-5 grass, 6-7 and 13-15 mud, 8-10 pools, 11-12 open water */
function tileKind(tx,ty){const h=hash(tx,ty);return h%13===0?8+(h>>>4)%3:h%11===0?[6,7,13,14,15][(h>>>4)%5]:(h>>>8)%6;}
/* paint the cached ground for cache tiles i0..i1-1 x j0..j1-1 (clipped to that block) */
function paintGround(i0,j0,i1,j1){
  const g=groundG,T=TS,c0=ctx;g.save();g.beginPath();g.rect(i0*T,j0*T,(i1-i0)*T,(j1-j0)*T);g.clip();
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const tx=gTX+i,ty=gTY+j,out=tx<-35||tx>=35||ty<-35||ty>=35,sh=shoreTile(tx,ty);
    g.drawImage(sh||TILES[out?11+(hash(tx,ty)&1):tileKind(tx,ty)],i*T,j*T);}
  const cu=96,ox=gTX*TU,oy=gTY*TU;
  for(let cy=Math.floor((oy+j0*TU)/cu)-2;cy<=Math.floor((oy+j1*TU)/cu);cy++)for(let cx=Math.floor((ox+i0*TU)/cu)-2;cx<=Math.floor((ox+i1*TU)/cu);cx++){const h=hash(cx*7+3,cy*13-5);if(h%5>2)continue;
    const wx=cx*cu+(h>>>8)%64,wy=cy*cu+(h>>>16)%64;if(Math.abs(wx+56)>B-40||Math.abs(wy+56)>B-40)continue;g.drawImage(PATCH[(h>>>4)&3],Math.round((wx-ox)*Z),Math.round((wy-oy)*Z));}
  /* props: drawn through ds() onto the cache */
  ctx=g;g.translate(-Math.round(ox*Z),-Math.round(oy*Z));
  for(let j=j0-1;j<=j1;j++)for(let i=i0-1;i<=i1;i++){const tx=gTX+i,ty=gTY+j;if(tx<-35||tx>=35||ty<-35||ty>=35)continue;const k=tileKind(tx,ty),h=hash(tx+99,ty-41),h2=hash(tx-17,ty+63),edge=tx<-33||tx>32||ty<-33||ty>32;
    if(k>=8&&k<11){if(h%3){ds(SP.lily.fr[h&1],tx*TU+11+(h>>>8)%10,ty*TU+13+(h>>>14)%6);if(h%3===2)ds(SP.lily.fr[(h>>>1)&1],tx*TU+17+(h>>>20)%6,ty*TU+18+(h>>>24)%3);}
      if(h2%3===0)ds(SP.reed.fr[h2&1],tx*TU+5+(h2>>>8)%4,ty*TU+8+(h2>>>12)%8);continue;}
    if(k>=6){const q=h%5;if(q===0)ds(SP.bones.fr[(h>>>3)&1],tx*TU+12+(h>>>8)%8,ty*TU+14+(h>>>14)%6);else if(q===1)ds(SP.reed.fr[(h>>>3)&1],tx*TU+7+(h>>>8)%5,ty*TU+9+(h>>>14)%5,(h>>>20)&1);else if(q===2)ds(SP.stone.fr[(h>>>3)&1],tx*TU+16+(h>>>8)%8,ty*TU+17+(h>>>14)%6);continue;}
    if(h2%3===0){const s=(h2>>>4)%4<3?SP.tuft.fr[(h2>>>6)&1]:SP.flower.fr[(h2>>>6)&1];ds(s,tx*TU+4+(h2>>>8)%24,ty*TU+4+(h2>>>14)%24);}
    if(edge?h%2===0:h%5===0){const q=(h>>>8)%10,s=edge||q<4?SP.reed.fr[(h>>>5)&1]:q<6?SP.stone.fr[(h>>>5)&1]:q<8?SP.shroom.fr[(h>>>5)&1]:q<9?SP.rock:SP.log;
      ds(s,tx*TU+6+(h>>>12)%20,ty*TU+8+(h>>>18)%16,(h>>>24)&1);}}
  g.restore();ctx=c0;
}
/* blit the cached ground. When the view leaves the cached block of tiles the old picture is shifted across and only
   the newly exposed strips are painted. */
function drawGround(camX,camY){
  const T=TS,a=Math.floor(camX/T),b=Math.floor(camY/T),a1=Math.floor((camX+CW-1)/T),b1=Math.floor((camY+CH-1)/T);
  if(groundKey===''){gTX=a-1;gTY=b-1;groundKey='k';paintGround(0,0,gNX,gNY);}
  else if(a<gTX||b<gTY||a1>=gTX+gNX||b1>=gTY+gNY){const nx=a-1,ny=b-1,dx=gTX-nx,dy=gTY-ny;gTX=nx;gTY=ny;
    if(Math.abs(dx)>=gNX||Math.abs(dy)>=gNY)paintGround(0,0,gNX,gNY);
    else{groundG2.drawImage(groundCv,dx*T,dy*T);let t=groundCv;groundCv=groundCv2;groundCv2=t;t=groundG;groundG=groundG2;groundG2=t;
      const x0=dx>0?0:gNX+dx,x1=dx>0?dx:gNX;if(dx)paintGround(x0,0,x1,gNY);
      if(dy){const y0=dy>0?0:gNY+dy,y1=dy>0?dy:gNY;if(dx>0)paintGround(dx,y0,gNX,y1);else if(dx<0)paintGround(0,y0,gNX+dx,y1);else paintGround(0,y0,gNX,y1);}}}
  ctx.drawImage(groundCv,camX-gTX*T,camY-gTY*T,CW,CH,0,0,CW,CH);
}

/* ---------- render-only extras: pointers, death puffs, pooled sparks, ambient life ---------- */
function pArrow(P,c,f){const a=f/16*TAU,q=[];for(const[x,y]of[[4,0],[-2.6,-3.2],[-1.2,0],[-2.6,3.2]]){const r=rot(x,y,a);q.push(r[0],r[1]);}
  P.part(()=>{P.p(q,c.c,2);P.clip(()=>{const e=[];for(const[x,y]of[[4,0],[-2.6,-3.2],[-1.2,0]]){const r=rot(x,y,a);e.push(r[0],r[1]);}P.p(e,c.c,3);});});}
const PTRS={};function ptrFor(col){return PTRS[col]||(PTRS[col]=anim(10,10,pArrow,{c:col},16));}
function pPoof(P,c,f){const rr=1.6+f*1.1,br=[1.3,1.25,.95,.55][f&3];for(let k=0;k<5;k++){const a=k*TAU/5+.4+f*.25;P.e(Math.cos(a)*rr,Math.sin(a)*rr*.8,br,br,c.w,f<1?4:f<3?3:2);}
  if(f===0){P.dot(0,0,.6,4.4,WR,0);P.dot(0,0,4.4,.6,WR,0);}P.ol(c.w[1]);}
SP.poof=anim(13,13,pPoof,{w:'#aebfb4'},4);for(const q of SP.poof)q.noRim=1;
const VN=640,vX=new Float32Array(VN),vY=new Float32Array(VN),vVX=new Float32Array(VN),vVY=new Float32Array(VN),vL=new Float32Array(VN),vS=new Float32Array(VN),vC=new Uint8Array(VN),VCOL=[],VCI={};let vN=0;
function vcol(css){let i=VCI[css];if(i===undefined){i=VCI[css]=VCOL.length;VCOL.push(css);}return i;}
function vfx(x,y,vx,vy,life,ci,size){if(vN>=VN)return;vX[vN]=x;vY[vN]=y;vVX[vN]=vx;vVY[vN]=vy;vL[vN]=life;vS[vN]=size;vC[vN]=ci;vN++;}
function vfxStep(dt){for(let i=0;i<vN;i++){vL[i]-=dt;if(vL[i]<=0){vN--;vX[i]=vX[vN];vY[i]=vY[vN];vVX[i]=vVX[vN];vVY[i]=vVY[vN];vL[i]=vL[vN];vS[i]=vS[vN];vC[i]=vC[vN];i--;continue;}vX[i]+=vVX[i]*dt;vY[i]+=vVY[i]*dt;vVY[i]+=150*dt;}}
function vfxDraw(){for(let c=0;c<VCOL.length;c++){let any=false;for(let i=0;i<vN;i++){if(vC[i]!==c)continue;if(!any){ctx.fillStyle=VCOL[c];any=true;}const s=Math.max(1,Math.round(vS[i]*Z*(vL[i]>.12?1:.5)));ctx.fillRect(Math.round(vX[i]*Z),Math.round(vY[i]*Z),s,s);}}}
const TN=96,tX=new Float32Array(TN),tY=new Float32Array(TN),tT=new Float32Array(TN),tS=new Uint8Array(TN);let tN=0;
const css=v=>'rgb('+(v&255)+','+(v>>8&255)+','+(v>>16&255)+')';
function burstCols(s){if(s._bc)return s._bc;let a='#d4e3cf',b='#ffffff';if(!s.rows){const p=getPal(s),k=Object.keys(p)[0];if(k){a=css(p[k][2]);b=css(p[k][4]);}}return s._bc=[vcol(a),vcol(b)];}
function deathBurst(e,fxv){const big=e.boss?3:e.elite?2:1,n=Math.round((big===3?46:big===2?18:7)*fxv),bc=burstCols(e.fr[0]);
  for(let i=0;i<n;i++){const a=R()*TAU,v=(25+R()*70)*(big>1?1.5:1);vfx(e.x,e.y-2,Math.cos(a)*v,Math.sin(a)*v-30,.22+R()*.3,bc[i&1],i%3?.6:1);}
  if(tN<TN){tX[tN]=e.x;tY[tN]=e.y;tT[tN]=0;tS[tN]=big;tN++;}}
function poofStep(dt){for(let i=0;i<tN;i++){tT[i]+=dt;if(tT[i]>=.24){tN--;tX[i]=tX[tN];tY[i]=tY[tN];tT[i]=tT[tN];tS[i]=tS[tN];i--;}}}
function poofDraw(){for(let i=0;i<tN;i++)ds(SP.poof[Math.min(3,tT[i]/.06|0)],tX[i],tY[i],false,false,tS[i]);}
/* fireflies and drifting motes: positions come from a hash of the world cell, so they cost no state */
function ambient(vx0,vy0,vx1,vy1,T,fxv){
  const t=REDUCED?0:T,cs=72;ctx.globalCompositeOperation='lighter';const gl=GLOW.bug,gr=gl.width>>1,s=Math.max(1,Math.round(Z*.6));
  for(let cy=Math.floor(vy0/cs);cy<=Math.floor(vy1/cs);cy++)for(let cx=Math.floor(vx0/cs);cx<=Math.floor(vx1/cs);cx++){const h=hash(cx*3+11,cy*5-7);if(h%100>=24*fxv)continue;
    const ph=(h>>>8)%628/100,b=REDUCED?.7:Math.sin(t*1.1+ph)*.5+.5;if(b<.25)continue;
    const x=Math.round((cx*cs+(h>>>4)%cs+Math.sin(t*.6+ph)*9)*Z),y=Math.round((cy*cs+(h>>>12)%cs+Math.cos(t*.45+ph*2)*6)*Z);
    ctx.globalAlpha=b;ctx.drawImage(gl,x-gr,y-gr);ctx.globalAlpha=1;ctx.fillStyle=b>.6?'#f4ffb0':'#b8d83a';ctx.fillRect(x-(s>>1),y-(s>>1),s,s);}
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function fogDraw(vx0,vy0,vx1,vy1,T,fxv){if(fxv<.3||!FOG.length)return;const t=REDUCED?0:T,pw=320,ph=190,fw=220,fh=80;ctx.globalAlpha=Math.min(1,fxv);
  for(let m=Math.floor((vy0-fh)/ph);m<=Math.floor(vy1/ph);m++){const dr=t*(2.5+(m&1)*1.5)+((hash(m,77)>>>4)%pw);
    for(let n=Math.floor((vx0-dr-fw)/pw);n<=Math.floor((vx1-dr)/pw);n++){const h=hash(n,m);ctx.drawImage(FOG[h&1],Math.round((n*pw+dr)*Z),Math.round((m*ph+(h>>>8)%60)*Z));}}
  ctx.globalAlpha=1;}
/* glints on the water past the bank; only runs when the border is in view */
function shimmer(vx0,vy0,vx1,vy1,T){if(vx0>-B&&vx1<B&&vy0>-B&&vy1<B)return;const t=REDUCED?0:T,s=Math.max(1,Math.round(Z*.5));
  for(let ty=Math.floor(vy0/TU);ty<=Math.floor(vy1/TU);ty++)for(let tx=Math.floor(vx0/TU);tx<=Math.floor(vx1/TU);tx++){if(tx>=-35&&tx<35&&ty>=-35&&ty<35)continue;
    for(let k=0;k<3;k++){const h=hash(tx*5+k,ty*9-k),ph=(h>>>8)%628/100,b=Math.sin(t*1.4+ph);if(b<.35)continue;const x=tx*TU+(h>>>4)%28,y=ty*TU+(h>>>12)%30;
      if(Math.max(Math.abs(x),Math.abs(y))<B+3)continue;ctx.fillStyle=b>.8?'#9adcd0':'#2f6a70';ctx.fillRect(Math.round(x*Z),Math.round(y*Z),Math.round((2+(h&3))*Z),s);if(b>.8)ctx.fillRect(Math.round((x+1)*Z),Math.round(y*Z)+s,Math.round(2*Z),s);}}}
/* hit flash: one or two white frames, and never again within a third of a second, so a foe under steady fire keeps
   its own colours instead of turning into a white blob. th 0 is the blink of a wind-up and always shows. */
function flashOn(e,T,th){if(!(e.flash>th))return false;if(th===0)return true;const d=T-(e.fT||-9);if(d<.045)return true;if(d>.32){e.fT=T;return true;}return false;}
/* frame speed per enemy, used by enemyFrame() */
for(const[k,v]of Object.entries({mud:6,gnat:16,husk:5,wisp:7,brute:5,skit:14,toad:4,bloat:6,eel:9,brood:4,frog:4,gazer:5,maw:5}))SP[k].fps=v;
