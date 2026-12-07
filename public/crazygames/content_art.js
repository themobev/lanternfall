'use strict';
/* content_art.js: every picture the replayability layer adds (bosses, the champion, objective structures, boss
   projectiles and hazards, relic icons, the seal) and the world-space helpers content.js draws its telegraphs with.
   Loaded after art.js; same conventions as there: painters work in world units on a box centred at 0,0, the sprite
   faces right, palettes become five-tone ramps, parts get their own outline.
   Boss sprites are painted on a small box and always shown at three times that (like the Bog Maw), so details can be
   a third of a unit wide. A boss has four sets of frames: plain, enraged (def._rg), Risen (def._ri) and Risen enraged.
   Every set is: frames 0-3 the movement cycle, then the state frames listed above each painter (see LFC.frame). */

/* ---------- The Reed Widow: 22 x 18 box. Frame 4 rears up to lash. ---------- */
function pWidow(P,c,f,s){const rg=s.def._rg,ri=s.def._ri,atk=f===4,a=f/4*TAU,b=atk?-1.3:[0,.35,0,-.35][f&3],tl=atk?-.5:0;P.oy+=2;
  const leg=(i,far)=>{const sx=[-1,-.42,.42,1][i],hx=-1.4+i*1.5+(far?.7:0),ph=atk?0:Math.sin(a+i*2.1+(far?Math.PI:0)),up=atk&&i>=2,
      kx=hx+sx*5.6+(up?2:0),ky=(up?-7.6:-6+Math.abs(sx)*2.6)+b*.5+(far?.9:0),fx=up?kx+3.2+(i-2)*1.2:hx+sx*8.4+ph*1.1+(far?.6:0),fy=up?-5+(i-2)*2.6:8.2-Math.max(0,-ph)*.0-(ph>0?ph*1.2:0);
    /* each leg is two bowed reeds: the thigh arches up to a round knee that works as she walks, the shin bends out and tapers to a point */
    const KX=kx+ph*.5,KY=ky-ph*.7,t=far?1:2,mx=(hx+KX)/2,sg=sx<0?-1:1;
    cCurve(P,hx,1.6+b,mx-sg*.6,KY-1.2+(1.6+b-KY)*.25,KX,KY,far?1:1.25,far?.8:1,c.r,t,6);
    cCurve(P,KX,KY,(KX+fx)/2+sg*(up?.4:.9),(KY+fy)/2-(up?1.2:.4),fx,fy,far?.8:1,.3,c.r,far?1:3,7);
    P.e(KX,KY,.8,.8,c.y,far?1:2);if(!up)P.l(fx,fy,fx+sx*1.3,fy+.4,.45,c.r,t,.2);if(up)P.l(fx,fy,fx+1.2,fy+.9,.5,c.y,4,.2);};
  P.part(()=>{for(let i=0;i<4;i++)leg(i,1);});
  /* abdomen: a woven reed basket with cattails growing out of it */
  P.part(()=>{for(const[x,l]of[[-7.4,4],[-5,5.4],[-2.6,3.8]]){P.l(x,-1.5+b,x-.6+tl,-1.5-l+b,.55,c.g,1);P.l(x-.6+tl,-1.2-l+b,x-.7+tl,-3.4-l+b,1.25,rg?c.e:c.y,rg?2:1);}});
  P.part(()=>{P.e(-4.6,1.4+b,5.6,4.5,c.r);
    P.clip(()=>{for(let k=-6;k<=6;k++){P.l(-11+k*1.9,6.5+b,-5+k*1.9,-4+b,.42,c.r,1);P.l(-5+k*1.9,6.5+b,-11+k*1.9,-4+b,.42,c.r,k&1?3:0);}
      P.e(-4.6,5.2+b,5.4,1.5,c.r,0);P.e(-6.2,-1.9+b,2.6,.9,c.r,4);
      if(ri){P.e(-4.4,1.8+b,1.6,1.3,c.d,0);P.e(-4.4,1.8+b,.9,.7,c.e,3);}});});
  /* a dark veil over the head, the eyes under it */
  P.part(()=>{P.e(3.2,1.3+b,3.5,3.1,c.d);P.p([.4,-1.2+b,2.6,-3.4+b,6,-1.6+b,6.8,1.2+b,4,-.4+b],c.d,1);
    P.clip(()=>{P.e(4.6,2.3+b,2.3,1.9,c.d,0);
      for(const[x,y,r]of[[3.7,1.5,.62],[5.3,1.3,.7],[4.4,2.7,.5],[5.9,2.6,.55]]){P.e(x,y+b,r+(rg?.15:0),r+(rg?.15:0),c.e,rg?4:3);P.dot(x-.15,y+b-.15,.3,.3,WR,0);}});
    P.p([.2,-.6+b,-1.6,3.6+b,-.2,2.2+b,.6,4.4+b,1.6,1.6+b],c.d,1);});
  P.part(()=>{P.l(5.6,3.6+b,6.9,5.3+b,.7,c.y,3,.25);P.l(4.2,3.9+b,4.9,5.6+b,.7,c.y,2,.25);});
  P.part(()=>{for(let i=0;i<4;i++)leg(i,0);});
  if(rg||ri)P.halo(ri?[99,240,216]:[255,90,74],rg&&ri?[90,50,24]:[60,26]);
}
/* ---------- The Tallow King: 20 x 20 box. Frame 4: arms up, mouth open (every cast). ---------- */
function pTallow(P,c,f,s){const rg=s.def._rg,ri=s.def._ri,cast=f===4,q=[0,.4,.8,.4][f&3],b=cast?-.7:q*.45,ph=f*1.7;P.oy+=2;
  P.part(()=>{P.e(0,8.2,9+q*.4,1.7,c.w,1);P.e(-6.6,8.5,2.3,1,c.w,2);P.e(7,8.6,1.8,.8,c.w,2);P.clip(()=>{P.e(-2,8,3,.5,c.w,3);});});
  /* far arm */
  P.part(()=>{if(cast){P.l(-4.6,-.8+b,-8,-5.6,2.8,c.w,1,2.2);P.e(-8.2,-6.4,1.5,1.4,c.w,2);}else{P.l(-4.8,-.6+b,-7.6,4.6+b,2.8,c.w,1,2.4);P.l(-7.7,5+b,-7.7,6.8+q,1,c.w,1,.5);}});
  P.part(()=>{P.e(0,3.6+b*.4,7.7,5.2,c.w);P.e(.3,-1.5+b,5.5,4.7,c.w);
    P.clip(()=>{P.e(.3,1.4+b,5.2,1.4,c.w,2);P.e(-1,6.6,6,1.6,c.w,1);
      for(const[x,y0,y1]of[[-6,1.5,5.8],[-3.4,3.4,7],[5.4,1,6.2],[3,4.4,7.4],[-.4,5,7.8]]){P.l(x,y0+b,x+.2,y1,.55,c.w,1);P.e(x+.2,y1,.75,.55,c.w,3);}
      P.e(-2.2,-3.9+b,1.9,1,c.w,4);P.e(-4.4,2.6+b,1.2,.7,c.w,4);
      if(rg){for(const[x,y0,y1]of[[-4.6,2.4,6.4],[-1.8,3.8,7.2],[1.6,3.2,7],[4.4,2.6,6.6],[0,5.6,7.6]]){P.l(x,y0+b,x+.3,y1,.9,c.o,3);P.l(x,y0+b+.4,x+.3,y1-.4,.4,c.y,3);}}
      /* drooping eyes, a molten mouth */
      for(const x of[.5,3.8]){P.e(x,-1.9+b,1.15,1.45,c.m,0);P.l(x,-.6+b,x,cast?1:.4+b+q,.5,c.m,0,.25);P.dot(x+.2,-1.8+b,.55,.55,c.o,rg?4:3);}
      P.e(2.2,1.9+b,cast?2.3:2,cast?2:.8,c.m,0);if(cast)P.e(2.2,2.5+b,1.4,1,c.o,2);
      for(const x of[1.2,3.1])P.l(x,1.2+b,x,(cast?3.6:2.4)+b,.4,c.w,3);});});
  /* near arm */
  P.part(()=>{if(cast){P.l(5,-.6+b,8.2,-5.4,3,c.w,2,2.4);P.e(8.4,-6.2,1.6,1.5,c.w);}else{P.l(5.2,-.4+b,7.8,4.4+b,3,c.w,2,2.6);P.l(7.9,4.8+b,7.9,6.4+q*1.4,1.1,c.w,2,.5);P.l(6.6,4.4+b,6.6,5.6+q,.8,c.w,3,.4);}});
  /* the crown: a ring of candle stubs grown into the head */
  P.part(()=>{for(const[x,h]of[[-3.4,2.2],[-1.2,3.2],[1.2,3.8],[3.6,2.6]]){P.r(x-.75,-5.2-h+b,x+.75,-4.6+b,c.w,3,.3);P.dot(x-.3,-4.6-h+b,.35,1.2,c.w,4);}
    P.l(-4.4,-4.9+b,4.6,-4.9+b,1,c.w,2);});
  for(const[x,h,i]of[[-3.4,2.2,0],[-1.2,3.2,1],[1.2,3.8,2],[3.6,2.6,3]]){P.dot(x,-5.5-h+b,.3,.6,KR,0);cFlame(P,x,-5.7-h+b,(cast||rg?3.3:2.5)+((f+i)&1)*.5,1,ph+i*2,c.o,c.y);}
  P.halo(ri?[90,150,255]:[244,150,50],rg?[90,50,24]:[50,22]);
}
/* ---------- The Stilt Heron: 20 x 24 box. Frame 4 in the air (dive), 5 neck coiled (aim), 6 lunge, 7 wings spread (feather fan). ---------- */
function pHeron(P,c,f,s){const rg=s.def._rg,ri=s.def._ri,fly=f===4,coil=f===5,lun=f===6,fan=f===7,a=f/4*TAU,sn=f<4?Math.sin(a):0,
    by=fly?-3:coil?.6:lun?.2:-1-Math.abs(sn)*.4,bx=lun?-2.5:fly?-1:-1.5,
    hx=fly?6.2:coil?1.6:lun?5.4:4.2+sn*.5,hy=fly?1.6:coil?-7:lun?-1.4:-8.6-Math.abs(sn)*.3,
    ba=fly?.75:coil?.05:lun?0:.12,bl=5.4,_o=(P.oy+=1,P.ox+=1),tx=hx+Math.cos(ba)*bl,ty=hy+Math.sin(ba)*bl;
  const leg=(x,ph,far)=>{const m=c.l,t=far?0:2;if(fly||lun){const k=lun?1:.6;P.l(x+bx,by+2.6,x+bx-4.4,by+4.4*k,.8,m,t,.6);P.l(x+bx-4.4,by+4.4*k,x+bx-8,by+5*k+1,.6,m,t);return;}
    const lift=Math.max(0,ph)*2.6,kx=x+bx-1.1-lift*.3,ky=by+6.4-lift*.6,fx=x+bx+ph*1.6,fy=11.2-lift;
    P.l(x+bx,by+2.6,kx,ky,.85,m,t,.6);P.l(kx,ky,fx,fy,.6,m,t);P.dot(kx,ky,.95,.95,m,far?1:3);P.l(fx,fy,fx+1.9,fy+.25,.5,m,t);P.l(fx,fy,fx-1.1,fy+.2,.5,m,t);};
  P.part(()=>leg(.9,-sn,1));
  /* tail and far wing */
  P.part(()=>{P.p([bx-3.6,by-1.2,bx-8.2,by+1.6,bx-7.4,by+2.6,bx-3,by+1.8],c.d,2);P.clip(()=>{P.l(bx-7.8,by+2,bx-4,by+.6,.35,c.d,0);});});
  if(fly||fan||lun)P.part(()=>{const wy=fly?-9:fan?-8.6:-3.4,wx=fly?-4.6:fan?-6.4:-8;P.p([bx-1.6,by-1.6,bx+wx,by+wy,bx+wx-2.4,by+wy+3.4,bx+wx-1.2,by+wy+6,bx-3.4,by+1.2],c.d,1);
    P.clip(()=>{for(let k=0;k<4;k++)P.l(bx-2.2-k*.4,by-.6,bx+wx-k*.9,by+wy+1.4+k*1.3,.35,c.d,0);});});
  /* body */
  P.part(()=>{P.e(bx,by,5.3,3.4,c.b);P.clip(()=>{P.e(bx+1.6,by+1.7,3.4,1.4,c.w,3);P.e(bx-1.2,by-1.9,3,1,c.b,4);});});
  /* neck: an S from the shoulder to the head */
  P.part(()=>{const sx=bx+4,sy=by-1.4;if(coil){cCurve(P,sx,sy,sx+3.6,sy-2.2,sx-.4,sy-4.4,2.1,1.7,c.b);cCurve(P,sx-.4,sy-4.4,sx-3.4,sy-6,hx-.6,hy+.6,1.7,1.4,c.b);}
    else if(lun||fly)cCurve(P,sx,sy,(sx+hx)/2,(sy+hy)/2-.6,hx-.6,hy+.2,2.1,1.5,c.b);
    else{cCurve(P,sx,sy,sx+3.2,sy-2.6,sx+.9,sy-5,2.1,1.6,c.b);cCurve(P,sx+.9,sy-5,sx-.6,sy-6.6,hx-.7,hy+.9,1.6,1.4,c.b);}
    P.clip(()=>{P.l(sx+.4,sy+.4,sx+1.6,sy-1,.5,c.w,3);});});
  /* near wing */
  P.part(()=>{if(fly||fan){const wy=fly?-10.4:-10,wx=fly?-2.2:-3.6;P.p([bx+2.6,by-1.4,bx+wx+1.4,by+wy,bx+wx-2.6,by+wy+2.6,bx+wx-3.4,by+wy+5.8,bx+wx-2.2,by+wy+8.4,bx-2.4,by+1.6],c.b,2);
      P.clip(()=>{for(let k=0;k<5;k++)P.l(bx+1.6-k*.8,by-.4,bx+wx+.6-k*1,by+wy+1.2+k*1.7,.38,c.d,1);P.p([bx+wx+1.4,by+wy,bx+wx-2.6,by+wy+2.6,bx+wx-1.6,by+wy+3.4,bx+wx+1,by+wy+1.6],c.b,4);});}
    else{P.p([bx+3.2,by-1.5,bx-2,by-2.9,bx-6.6,by+.4+(lun?-1.6:0),bx-5.2,by+1.8,bx+1.4,by+2],c.d,2);P.clip(()=>{for(let k=0;k<4;k++)P.l(bx+1.8-k*1.6,by-1.4,bx-1-k*1.6,by+1.6,.38,c.d,0);P.l(bx+2.6,by-1.6,bx-2,by-2.7,.5,c.d,3);});}});
  /* head: crest, eye, the long beak */
  P.part(()=>{const cr=rg?1.6:1;P.l(hx-.8,hy-.9,hx-3.6*cr,hy-2.2*cr-(lun||fly?0:.3),.8,rg?c.e:c.d,rg?2:1,.25);P.l(hx-.9,hy-.4,hx-3.2*cr,hy-.8*cr,.7,rg?c.e:c.d,rg?1:0,.25);});
  P.part(()=>{P.p([hx+.9,hy-.75,tx,ty-.12,tx,ty+.12,hx+.9,hy+.85],c.y,2);P.clip(()=>{P.p([hx+.9,hy-.75,tx,ty-.12,hx+.9,hy-.1],c.y,4);P.l(hx+1.4,hy+.15,tx-1,ty,.25,c.y,0);});});
  P.part(()=>{P.e(hx,hy,1.75,1.55,c.b);P.clip(()=>{P.e(hx+.6,hy+.7,1.3,.7,c.w,3);P.l(hx-1.6,hy-.9,hx+.8,hy-1.1,.7,c.d,1);P.e(hx+.5,hy-.2,.72,.72,c.e,rg?4:3);P.dot(hx+.6,hy-.2,.36,.5,KR,0);P.dot(hx+.25,hy-.5,.26,.26,WR,0);});});
  P.part(()=>leg(-.9,sn,0));
  if(rg||ri)P.halo(ri?[99,240,216]:[255,90,74],rg&&ri?[80,44,20]:[54,24]);
}
/* ---------- The Bell Diver: 20 x 20 box. Frame 4 tolls (bell swung, clapper out), 5 arms out (cross, undertow, teleport). ---------- */
function pBell(P,c,f,s){const rg=s.def._rg,ri=s.def._ri,toll=f===4,cast=f===5,a=f/4*TAU,sn=f<4?Math.sin(a):0,b=f<4?-Math.abs(sn)*.5:0,tl=toll?.16:sn*.03,_o=(P.oy+=1),
    X=(x,y)=>x+tl*(y-2),hw=y=>{const t=(y+8.6)/12.6;return t<0||t>1?0:t<.3?6.2*Math.sqrt(1-(1-t/.3)*(1-t/.3)):6.2+2.4*Math.pow((t-.3)/.7,2.2);};
  /* boots and legs */
  P.part(()=>{for(const sg of[-1,1]){const st=sg*sn*1.3;P.l(sg*2.8,4+b,sg*3+st,7.4,2.4,c.s,sg<0?1:2);P.r(sg*3+st-1.9,7,sg*3+st+2.4,8.9,c.d,sg<0?1:undefined,.5);}});
  /* air hose and far arm */
  P.part(()=>{cCurve(P,X(-2.4,-8.4),-8.4+b,-6,-12,-9.6,-8.6+sn*.5,.9,.7,c.s,1);});
  P.part(()=>{if(cast)P.l(-5.4,-.6+b,-9,-4.4,2.4,c.s,1);else P.l(-6,-.4+b,-8.2,3.6+b-sn,2.4,c.s,1);P.e(cast?-9.2:-8.3,cast?-5:4.6+b-sn,1.5,1.4,c.d,1);});
  /* the clapper swings out under the rim when it tolls */
  if(toll)P.part(()=>{P.l(1,3.6+b,-3.6,7.4,.6,c.d,1);P.e(-4,7.8,1.5,1.5,c.b,1);});
  /* the bell */
  P.part(()=>{P.fn(-10,-9+b,10,4.6+b,(x,y)=>{const yy=y-b,w=hw(yy),xx=x-tl*(yy-2);if(!w||Math.abs(xx)>w)return 0;const u=xx/w,t=(yy+8.6)/12.6;return c.b[t>.9?(u<-.2?3:1):u<-.74?2:u<-.52?4:u<.1?3:u<.55?2:u<.85?1:0];});
    P.clip(()=>{P.fn(-10,2.2+b,10,3+b,(x,y)=>c.b[0]);P.fn(-10,-5.6+b,10,-5+b,(x,y)=>c.b[1]);
      /* verdigris and barnacles */
      for(const[x,y,r]of[[-5.6,1.4,1.5],[-6.6,3.6,1.2],[5.6,3.4,1.6],[-2.6,-7,1.3],[6.6,.6,.9]].concat(ri?[[-3,2.6,2],[3.4,-5.4,1.6],[0,3.8,1.8],[-5,-3,1.6]]:[]))P.e(X(x,y),y+b,r,r*.7,c.v,x<0?3:2);
      for(const[x,y]of[[-7,2],[6.2,2.2],[4.6,-6.2]]){P.e(X(x,y),y+b,.7,.6,c.g,3);P.dot(X(x,y),y+b,.3,.3,c.g,0);}
      /* the window */
      const wx=X(1.6,-1.4),wy=-1.4+b;P.e(wx,wy,3.9,3.9,c.b,0);P.e(wx,wy,3.45,3.45,c.b,4);P.e(wx,wy,2.75,2.75,c.g,0);P.e(wx-.4,wy-.5,2,1.9,c.g,1);
      for(const sg of[-1,1]){P.e(wx+sg*1.05+.25,wy+.1,rg?.75:.62,rg?1.05:.72,c.e,rg?4:3);P.dot(wx+sg*1.05+.1,wy-.1,.26,.26,WR,0);}
      if(rg){P.l(wx-2.6,wy-1.2,wx-1.9,wy-2,.3,c.e,4);P.l(wx-1.9,wy-2,wx-1.4,wy-1.5,.3,c.e,4);P.l(wx+1.2,wy+2.4,wx+2.1,wy+1.5,.3,c.e,3);P.l(wx+2.1,wy+1.5,wx+2.6,wy+1.7,.3,c.e,3);}
      P.l(wx-2,wy-2,wx-1,wy-2.4,.4,WR,0);
      for(let k=0;k<8;k++){const an=k/8*TAU+.4;P.dot(wx+Math.cos(an)*3.45,wy+Math.sin(an)*3.45,.5,.5,c.b,1);}});});
  /* crown ring */
  P.part(()=>{const x=X(0,-9);P.e(x,-9.1+b,1.5,1.1,c.b,2);P.clip(()=>P.e(x,-9.1+b,.7,.45,c.b,0));});
  /* near arm with a three-fingered glove */
  P.part(()=>{const hx_=cast?9:8.2,hy_=cast?-4.6:4.4+b+sn;if(cast)P.l(5.6,-.4+b,hx_,hy_,2.6,c.s);else P.l(6.2,-.2+b,hx_,hy_-1,2.6,c.s);P.e(hx_,hy_,1.7,1.6,c.d);P.clip(()=>{P.dot(hx_-.5,hy_+.6,.3,1.2,c.d,0);P.dot(hx_+.4,hy_+.6,.3,1.2,c.d,0);});});
  if(rg||ri||toll)P.halo(ri?[200,230,255]:rg?[255,90,74]:[127,214,232],toll&&!rg?[40,18]:[60,26]);
}
/* ---------- The First Bearer: 20 x 20 box. Frames 0-3 walk, 4 lantern raised (every cast). ----------
   The one who carried the lantern before you: tall, stooped, a long ash-grey road cloak worn to tatters, the lampwright's hat
   gone soft and tall, no face under the brim. Three looks, one per phase of the fight:
   plain   the lantern is dead: cracked dark glass, pale eyes
   _ph     he lifts it and it burns with the Hush's teal: flame out of the top, teal eyes, lit seams down the cloak
   _rg     the Hush speaks through him: violet, the hat burnt off to a crown of flame, the hem coming apart */
function pKeeper(P,c,f,s){const rg=s.def._rg,lt=s.def._ph||rg,cast=f>=4,a=cast?0:f/4*TAU,sn=Math.sin(a),b=cast?-.6:-Math.abs(sn)*.5,sw=cast?.6:Math.sin(a-.9)*.6,G=rg?c.v:c.g,
    py=cast?-1.1:0,px=cast?.6:0,lx=7.9+px+(cast?0:sw*.4),ly=-5.2+b+py;P.oy+=1;
  /* boots under the hem */
  P.part(()=>{P.dot(-1.6-sn*1.3,7.6-Math.max(0,sn)*.8,2.4,1,c.K,0);P.dot(1.6+sn*1.3,7.6-Math.max(0,-sn)*.8,2.4,1,c.K,0);});
  /* the cloak: one long shape from the shoulders to a torn hem */
  P.part(()=>{const h=rg?1.6:0,q=[-2.6,-4+b,-5.2-sw,3+b];
    for(const[x,y]of[[-6.4,6.6+h],[-5,5.2],[-4.2,7.4+h],[-2.8,5.8],[-1.6,7.6+h],[-.2,6],[1,7.4+h],[2.2,5.8],[3.2,6.8+h*.6]])q.push(x-sw*(x<0?1:.3),y);
    q.push(3.4,1+b,2.6,-3.6+b);P.p(q,c.c,2);
    P.clip(()=>{P.p([-2.6,-4+b,-5.2-sw,3+b,-6.4-sw,8,-3.4-sw*.6,8,-1.6,-1+b],c.c,1);P.p([1.2,-3+b,3.4,1+b,3.4,8,1.6,8],c.c,3);
      P.l(-.4,-1+b,-1.4-sw*.4,7,.4,c.K,2);P.l(1.2,0+b,1.2,6.4,.35,c.K,2);
      /* the bearer's strap and its buckle, the one pale thing he still wears */
      P.l(-2.6,-2.6+b,2.8,1.4+b,.8,c.s,lt?1:2);P.dot(.9,-.1+b,1,1,c.s,4);
      if(lt){P.l(-3.2-sw*.6,2+b,-3.8-sw,6.4,.4,G,3);P.l(.2,2.4+b,-.2,6.6,.4,G,2);P.l(2.4,1.6+b,2.6,5.6,.35,G,3);}
      if(rg){P.l(-1.6,-3+b,-2.4,.6+b,.4,G,4);P.l(2,-2.2+b,1.6,.4+b,.35,G,3);}});});
  /* pole and lantern */
  P.part(()=>{P.l(5,7.6,5.8+px,-7.1+b+py,.8,c.w,2);P.l(5.8+px,-7.1+b+py,lx,-7.5+b+py,.7,c.w,3);P.dot(lx,-6.5+b+py,.4,1.4,c.d,2);});
  P.part(()=>{P.r(lx-1.5,ly-.6,lx+1.5,ly,c.d,2,.2);P.r(lx-1.3,ly,lx+1.3,ly+3.4,c.d,1,.3);P.r(lx-1.6,ly+3.2,lx+1.6,ly+3.9,c.d,2,.2);
    P.clip(()=>{if(lt){P.r(lx-.8,ly+.5,lx+.8,ly+2.9,G,2);P.r(lx-.4,ly+1,lx+.4,ly+2.9,G,4);P.dot(lx,ly+2.2,.5,.9,WR,0);}
      else{P.r(lx-.8,ly+.5,lx+.8,ly+2.9,c.K,0);P.l(lx-.7,ly+2.6,lx+.5,ly+.7,.25,c.s,1);P.l(lx,ly+1.6,lx+.7,ly+2.2,.25,c.s,1);}});});
  if(lt)P.part(()=>{cFlame(P,lx,ly-.4,rg?3+(f&1)*.5:2.2+(f&1)*.4,rg?1.4:1,f*2.1,G,G);},G[0]);
  /* the arm that holds it */
  P.part(()=>{P.l(1.8,-2.4+b,5+px,-1.2+b+py*1.2,1.9,c.c,undefined,1.5);P.e(5.5+px,-1.1+b+py*1.2,1,1,c.s,2);});
  /* head: no face, two lights */
  P.part(()=>{P.e(.6,-5+b,3,2.9,c.K);P.clip(()=>{P.e(1.4,-4.7+b,2.4,2.1,c.f,2);
    for(const x of[1.1,2.8]){P.dot(x,-4.7+b,rg?.9:.8,rg?1.9:1.1,lt?G:c.e,lt?4:3);P.dot(x,-4.9+b,.35,rg?.9:.35,WR,0);}});});
  if(rg)P.part(()=>{cFlame(P,-1.6,-6.4+b,2.6+(f&1)*.6,1.2,f*1.7,G,G);cFlame(P,2.6,-6.4+b,2.2+((f>>1)&1)*.6,1.1,f*2.3+1,G,G);cFlame(P,.5,-6.6+b,3.6+(f&1)*.5,1.7,f*1.3+2,G,G);},G[0]);
  else P.part(()=>{P.p([-2.4,-6.6+b,-1.6,-8.9+b,-4-sw*.5,-10+b,-.6,-9.8+b,2,-8.6+b,3.4,-6.2+b],c.h,2);P.l(-4.4,-6.4+b,5.2,-5.6+b,1.2,c.h,1);
    P.clip(()=>{P.p([-2.4,-6.6+b,-1.6,-8.9+b,-.8,-8.6+b,-1.2,-6.6+b],c.h,3);P.l(-2.6,-7.3+b,3.4,-6.7+b,.6,c.s,lt?1:2);if(lt)P.dot(.6,-7+b,.7,.7,G,3);});});
}
/* ---------- The Marked Champion: 16 x 16 box, shown at elite scale. Frame 4: fists up before the slam. ---------- */
function pChamp(P,c,f,s){const slam=f===4,a=f/4*TAU,sw=f<4?Math.sin(a):0,b=slam?-.8:-Math.abs(sw)*.5;
  P.part(()=>{P.l(-2.2,4,-2.2-sw,6.4,2.6,c.R);P.l(2.2,4,2.2+sw,6.4,2.6,c.R);P.dot(-1.8-sw,7,3,1,c.R,0);P.dot(2.6+sw,7,3,1,c.R,0);});
  P.part(()=>{if(slam){P.l(-4.4,-1.6+b,-5.6,-5.8,2.4,c.R,undefined,3);P.e(-5.7,-6.6,1.8,1.7,c.R);}else{P.l(-4.6,-1.4+b,-5.9,2.8+b+sw*.9,2.4,c.R,undefined,3.1);P.e(-6,3.9+b+sw*.9,1.8,1.7,c.R);}});
  P.part(()=>{P.e(0,.7+b,5.3,4.9,c.r);P.clip(()=>{P.e(.8,2.6+b,3,2.3,c.r,3);P.r(-6,4.3+b,6,7,c.R,1);P.dot(.5,4.8+b,1.1,.9,c.t,2);
      for(const[x,y]of[[-3.4,-.6],[-2.2,1.4],[-3.8,2.4]])P.l(x,y+b,x+1.3,y+b+.5,.4,c.R,0);});});
  /* horns */
  P.part(()=>{for(const sg of[-1,1]){cCurve(P,1.4+sg*2.2,-5+b,1.4+sg*4.6,-5.6+b,1.4+sg*4.8,-8.2+b,1.5,.3,c.t,sg<0?1:undefined,5);}});
  P.part(()=>{P.e(1.5,-3.3+b,2.9,2.5,c.r);
    P.clip(()=>{P.l(-.2,-4.3+b,3.9,-4+b,.7,c.R,0);P.dot(.7,-3.4+b,.9,.8,c.e,4);P.dot(2.9,-3.4+b,.9,.8,c.e,4);P.dot(1.8,-2+b,2.6,.6,c.R,0);
      /* the brand: the lighthouse seal upside down */
      P.p([.8,-5.6+b,2.8,-5.6+b,1.8,-4.5+b],c.e,3);});
    P.dot(.7,-1.6+b,.7,1.4,c.t,3);P.dot(3.1,-1.6+b,.7,1.4,c.t,3);});
  P.part(()=>{if(slam){P.l(4.8,-1.6+b,6,-5.8,2.6,c.r,undefined,3.3);P.e(6.1,-6.6,1.9,1.8,c.r);}else{P.l(4.8,-1.4+b,6,2.8+b-sw*.9,2.6,c.r,undefined,3.3);P.e(6.1,3.9+b-sw*.9,1.9,1.8,c.r);P.clip(()=>P.dot(6.3,4.6+b-sw*.9,1.9,.4,c.R,1));}});
}

/* ---------- objective structures ---------- */
const brick=(P,x0,y0,x1,y1,m,st,rw)=>{for(let y=y0,k=0;y<y1;y+=rw,k++){P.r(x0,y,x1,y+.3,m,0);for(let x=x0+(k&1?st/2:0)+st*.5;x<x1;x+=st)P.r(x,y+.3,x+.3,y+rw,m,0);}};
/* Dead Beacon: 16 x 30. Frame 0 cold; 1-4 burning. */
function pBeacon(P,c,f){const lit=f>0;
  P.part(()=>{P.r(-6.4,11.4,6.4,14.2,c.s,undefined,.7);P.r(-4.8,9,4.8,11.8,c.s,undefined,.6);
    P.clip(()=>{P.r(-7,11.4,7,11.8,c.s,0);P.e(-4,13.6,2.6,.9,c.g,1);P.e(4.6,12,1.6,.6,c.g,2);P.dot(-2,10,.3,1.6,c.s,0);P.dot(2.4,12.6,.3,1.4,c.s,0);});});
  /* the pillar is whitewashed with one red band, like the lighthouse it answers to: pale enough to find in the dark without any glow */
  P.part(()=>{P.p([-4,9.2,-3,-2.6,3,-2.6,4,9.2],c.W,2);
    P.clip(()=>{P.p([-4,9.2,-3,-2.6,-1.7,-2.6,-2.5,9.2],c.W,3);P.p([1.5,-2.6,3,-2.6,4,9.2,2.2,9.2],c.W,1);
      P.r(-4,1,4,3.6,c.R,2);P.r(-4,1,-2.1,3.6,c.R,3);P.r(1.8,1,4,3.6,c.R,1);
      for(const[x,y]of[[-.6,-1],[1,5.6],[-1.4,6.8],[.4,-.2]])P.dot(x,y,1.3,.3,c.W,1);
      P.e(-2,8.6,1.9,1.3,c.g,2);P.e(2.4,7.4,1,1.5,c.g,1);});});
  /* iron bowl on three brackets */
  P.part(()=>{P.l(-2.4,-1,-4.6,-3.6,.8,c.i,1);P.l(2.4,-1,4.6,-3.6,.8,c.i,1);P.r(-3,-3,3,-2,c.i,1,.3);});
  P.part(()=>{P.fn(-6.2,-6.6,6.2,-2.4,(x,y)=>{const u=x/5.8,v=(y+6.4)/3.8;return v>=0&&u*u+v*v<1?c.i[u<-.5?3:u<.25?2:1]:0;});
    P.clip(()=>{P.e(0,-6.2,5.6,1.1,c.i,3);P.e(0,-6.1,4.6,.7,lit?c.o:c.i,lit?2:0);for(const x of[-3.6,0,3.6])P.dot(x,-3.9,.5,.5,c.i,4);});});
  if(lit){cFlame(P,-2,-6,5+((f>>1)&1),1.5,f*1.9,c.o,c.y);cFlame(P,2.2,-6,4.2+(f&1)*1.4,1.4,f*2.6+2,c.o,c.y);cFlame(P,0,-5.8,8.2+(f&1)*1.2,2.6,f*1.6,c.o,c.y);
    P.dot(-2.6+f,-13.4-f*.4,.5,.5,c.y,3);P.dot(2.4-f*.6,-11.6-f*.7,.4,.4,c.y,4);P.halo([244,150,50],[80,40,18]);}
  else P.part(()=>{P.l(-2.2,-6.2,-.6,-7.6,.7,c.i,0);P.l(1.8,-6.2,.2,-7.2,.7,c.i,0);P.dot(-1.2,-6.6,.4,.4,c.s,4);},0);
}
/* Hush Shrine: 16 x 24. Frame 0 asleep, 1-2 awake (the eye open, runes lit), 3 silenced (cracked, after it is beaten). */
function pShrine(P,c,f){const aw=f===1||f===2,dead=f===3,m=c.p;
  P.part(()=>{P.r(-6.6,8.4,6.6,11.4,c.s,undefined,.7);P.r(-5,6.4,5,8.8,c.s,undefined,.5);P.clip(()=>{P.r(-7,8.4,7,8.8,c.s,0);P.e(4.4,10.8,2.2,.8,c.g,1);P.e(-5,9.2,1.4,.6,c.g,2);});});
  /* offerings left at the foot */
  P.part(()=>{P.r(-5.6,5,-4.4,6.6,c.w,3,.3);P.r(4.2,5.4,5.2,6.6,c.w,2,.3);P.e(2.6,6.2,1.1,.6,c.w,1);});
  if(aw){cFlame(P,-5,5,2.2,.7,f*2,c.e,c.e);cFlame(P,4.7,5.4,1.8,.6,f*2+1,c.e,c.e);}
  P.part(()=>{P.p([-3.8,6.8,-2.8,-7.2,0,-11,2.8,-7.2,3.8,6.8],m,2);
    P.clip(()=>{P.p([-3.8,6.8,-2.8,-7.2,0,-11,-.9,-7,-1.4,6.8],m,3);P.p([1.5,6.8,1.1,-7,0,-11,2.8,-7.2,3.8,6.8],m,1);P.p([-2.8,-7.2,0,-11,-.9,-7],m,4);
      P.l(-3,-6.6,3,-6.6,.4,m,0);P.l(-3.4,3.6,3.4,3.6,.4,m,0);
      /* runes */
      for(const[x,y,w,h]of[[-.9,-4.8,.5,1.3],[.6,-5,1.1,.5],[.5,-4.1,.5,.9],[-.6,1.3,1.4,.45],[-.9,2.2,.5,.9],[.7,2,.5,1.2],[-.2,4.6,1.6,.45],[0,5.5,.5,.9]])P.dot(x,y,w,h,aw?c.e:m,aw?4:0);
      /* the eye */
      if(aw){P.e(0,-1.4,2.5,1.5+(f===2?.15:0),WR,0);P.e(0,-1.4,1.25,1.4,c.e,2);P.e(0,-1.4,.5,1.1,KR,0);P.dot(-.5,-1.9,.35,.35,WR,0);P.l(-2.6,-1.4,0,-3.1,.4,m,0);P.l(0,-3.1,2.6,-1.4,.4,m,0);P.l(-2.6,-1.4,0,.3,.4,m,0);P.l(0,.3,2.6,-1.4,.4,m,0);}
      else{P.l(-2.4,-1.6,0,-.5,.5,m,0);P.l(0,-.5,2.4,-1.6,.5,m,0);for(const x of[-1.5,0,1.5])P.dot(x,-.1+(x?-.4:0),.3,.8,m,0);}
      if(dead){P.l(-1.6,-9,.4,-4.4,.5,KR,0);P.l(.4,-4.4,-1,-.2,.5,KR,0);P.l(-1,-.2,1.2,3.8,.5,KR,0);P.l(.4,-4.4,2.4,-3,.4,KR,0);P.e(-2.6,5.6,1.8,1.2,c.g,2);P.e(2.4,-5.4,1.2,1.6,c.g,1);}});});
  if(aw)P.halo([183,120,255],f===2?[100,54,24]:[80,40,18]);
}
/* Marked Champion's lair: 18 x 24. Frames 0-1 the banner stirs; 2 torn down (after the champion dies). */
function pLair(P,c,f){const sw=f===1?.5:0;
  if(f===2){P.part(()=>{P.l(-5.4,9.6,-4.6,4.4,1.2,c.o);P.p([-5.2,4.6,-4.6,3.2,-4,4.6],c.o,3);});
    P.part(()=>{P.p([-3,9.4,-1,7.4,5.6,8,7.4,10.2,4,9.6,1.6,10.6,-.6,9.6],c.r,2);P.clip(()=>{P.p([-3,9.4,-1,7.4,5.6,8,2,8.6],c.r,3);P.e(2.6,8.9,1.2,.6,c.w,1);});});
    P.part(()=>{P.e(-6.8,10.2,1.5,1.2,c.w);P.clip(()=>{P.dot(-7.2,10.2,.6,.6,KR,0);P.dot(-6.2,10.2,.6,.6,KR,0);});P.l(5,10.8,8,10.2,.7,c.w,1);});return;}
  /* bones heaped round the pole */
  P.part(()=>{P.e(-5.2,10.2,2.4,1.3,c.w,1);P.e(4.6,10.4,2.6,1.2,c.w,1);P.l(-7.4,10.8,-2,9.4,.8,c.w);P.l(2,10.8,7.6,9.6,.8,c.w,3);P.l(-1,10.6,3,10.8,.7,c.w,1);});
  P.part(()=>{P.l(-3.6,10.6,-4.4,-10.6,1.2,c.o);P.p([-5.2,-10.4,-4.5,-12,-3.7,-10.4],c.t,3);P.l(-5.4,-9,5.2,-9.6,.9,c.o,3);});
  P.part(()=>{P.p([-3.4,-8.8,4.8,-9.2,5.2+sw,-2,4.2+sw,2.4,2.6+sw,.2,1.2+sw,4.2,-.4+sw*.6,1,-1.8,3.6,-3.2,-.4],c.r,2);
    P.clip(()=>{P.p([-3.4,-8.8,-.4,-9,-.6+sw*.4,2,-3.2,-.4],c.r,3);P.p([3.2,-9.1,4.8,-9.2,5.2+sw,-2,4.2+sw,2.4,3.4+sw,0],c.r,1);P.l(-3.4,-7.8,5,-8.2,.5,c.r,0);
      /* the brand: a pale skull over the seal turned upside down */
      P.e(.9+sw*.3,-5.4,2,1.7,c.w,3);P.r(-.1+sw*.3,-4.2,1.9+sw*.3,-2.8,c.w,3);P.dot(.1+sw*.3,-5.4,.9,.9,c.r,0);P.dot(1.8+sw*.3,-5.4,.9,.9,c.r,0);P.dot(.9+sw*.3,-4.3,.4,.5,c.r,0);P.dot(.5+sw*.3,-3.1,.3,.7,c.r,0);P.dot(1.4+sw*.3,-3.1,.3,.7,c.r,0);
      P.p([-.3+sw*.4,-1.8,2.1+sw*.4,-1.8,.9+sw*.4,-.4],c.w,2);});});
  P.part(()=>{P.e(1.6,9.2,2.2,1.9,c.w);P.r(.4,10,2.8,11.4,c.w,1);P.clip(()=>{P.dot(.8,9.2,.9,1,KR,0);P.dot(2.5,9.2,.9,1,KR,0);P.dot(1.6,10.3,.4,.5,KR,0);P.dot(1.1,11,.3,.7,KR,0);P.dot(2.1,11,.3,.7,KR,0);});});
  P.part(()=>{P.l(6.6,10.8,7.6,5.6,.8,c.t,2,.3);P.l(-7.4,10.6,-7.8,6.6,.8,c.t,1,.3);});
}
/* Drowned Vault: 26 x 20. Frame 0 shut, 1 open. */
function pVault(P,c,f){const op=f===1;
  P.part(()=>{P.e(0,8.4,12.6,1.5,c.q,1);P.clip(()=>{P.l(-9,8.6,-5,8.6,.4,c.q,3);P.l(5,8.9,9.4,8.9,.4,c.q,3);});},c.q[0]);
  P.part(()=>{P.r(-10.6,-4.6,10.6,8,c.s,undefined,1.2);
    P.clip(()=>{brick(P,-10.6,-4,10.6,8,c.s,5.2,3);P.r(-10.6,-4.6,-9.6,8,c.s,3);P.e(-8,7.4,3.4,1.5,c.g,1);P.e(8.6,6.6,2.4,1.8,c.g,2);P.e(9.6,-2.6,1.2,2,c.g,1);P.r(-10.6,6.6,10.6,8,c.s,0);});});
  P.part(()=>{P.r(-11.8,-8.2,11.8,-4,c.s,3,1.1);P.clip(()=>{P.r(-12,-5,12,-4,c.s,1);P.e(-6,-8,3.4,.9,c.g,3);P.e(5,-7.8,2,.7,c.g,2);P.dot(0,-6.2,.3,2.6,c.s,0);P.dot(-7.6,-5.6,.3,1.8,c.s,0);});});
  /* the round door */
  P.part(()=>{P.e(0,1.6,5.6,5.4,c.y,1);
    P.clip(()=>{if(op){P.e(0,1.6,4.7,4.5,KR,0);P.e(0,4.2,3.6,1.8,c.y,2);P.e(.4,4.4,2.2,1,c.y,4);P.dot(-1.6,3.2,.5,.5,WR,0);P.dot(1.8,3.6,.4,.4,WR,0);}
      else{P.e(0,1.6,4.7,4.5,c.y);P.e(0,1.6,3.3,3.1,c.y,1);P.e(0,1.6,2.8,2.6,c.y,2);for(let k=0;k<6;k++){const a=k/6*TAU+.3;P.l(0,1.6,Math.cos(a)*2.9,1.6+Math.sin(a)*2.7,.5,c.y,0);P.dot(Math.cos(a)*4,1.6+Math.sin(a)*3.8,.5,.5,c.y,4);}
        P.e(0,1.6,1.1,1.05,c.y,4);P.dot(0,1.8,.4,.8,KR,0);}});});
  if(op){P.part(()=>{P.e(7.4,1.8,1.5,5.2,c.y,1);P.clip(()=>{P.e(7.1,1.8,.8,4.2,c.y,2);P.dot(7,1.8,.4,1.4,c.y,4);});});P.halo([255,200,80],[70,34,14]);}
  else P.part(()=>{P.l(-10.4,-2.4,-5.2,-.4,.7,c.i,1);P.l(10.4,-2.4,5.2,-.4,.7,c.i,1);P.l(-10.4,6.4,-4.8,4.2,.7,c.i,1);P.l(10.4,6.4,4.8,4.2,.7,c.i,1);});
}
/* Keeper's Stone: 12 x 16. Two frames: the rune breathes. */
function pKStone(P,c,f){
  P.part(()=>{P.e(-3.4,6.4,2,1,c.s,1);P.e(3.6,6.6,1.6,.8,c.s,2);P.e(0,6.6,4.4,1.2,c.g,1);});
  P.part(()=>{P.p([-3,6.4,-3.4,-2.4,-1.8,-6.4,1,-7,3,-4.4,3.4,6.4],c.s,2);
    P.clip(()=>{P.p([-3,6.4,-3.4,-2.4,-1.8,-6.4,-.8,-6,-1.6,-2,-1.4,6.4],c.s,3);P.p([2,6.4,2,-3.6,1,-7,3,-4.4,3.4,6.4],c.s,1);P.p([-1.8,-6.4,1,-7,.2,-5.6,-1,-5.6],c.s,4);P.e(-2,5.6,2.2,1.4,c.g,2);P.e(2.4,1.4,1,1.6,c.g,1);
      /* the Keepers' mark: a lamp under an arch */
      const m=c.e,t=f?4:3;P.l(-1.2,-.4,-1.2,-2.8,.5,m,t);P.l(-1.2,-2.8,.2,-4,.5,m,t);P.l(.2,-4,1.4,-2.8,.5,m,t);P.l(1.4,-2.8,1.4,-.4,.5,m,t);P.dot(.1,-1.6,.8,.9,m,4);P.dot(.1,1.6,2.2,.45,m,t);P.dot(.1,3,.5,1.4,m,t);});});
  P.halo([99,214,193],f?[60,26]:[40,16]);
}
/* The lighthouse: 36 x 66. Frame 0 dark and shut, 1 the door open, 2-3 the lamp lit. */
function pLight(P,c,f){const op=f>=1,lit=f>=2,hw=y=>6+(y+14)*.085,W_=lit?c.w:c.W,R_=lit?c.r:c.R;
  P.part(()=>{P.e(-9,30,7,3,c.s);P.e(8,30.4,8,2.6,c.s);P.e(0,29,11,3.6,c.s);P.clip(()=>{P.e(-6,27.6,5,1.2,c.g,2);P.e(9,29,4,1,c.g,1);P.e(0,31.6,12,1.6,c.s,0);P.l(-12,30,-8,31.6,.4,c.s,0);P.l(6,28.6,9,31,.4,c.s,0);});});
  /* the tower: tapered, striped, shaded like a cylinder */
  P.part(()=>{P.fn(-11,-14,11,27.4,(x,y)=>{const w=hw(y);if(Math.abs(x)>w)return 0;const u=x/w,st=Math.floor((y+14)/8.3)&1,m=st?R_:W_;return m[u<-.78?2:u<-.35?(lit?4:3):u<.15?3:u<.6?2:u<.86?1:0];});
    P.clip(()=>{for(const y of[-5.7,2.6,10.9,19.2])P.fn(-11,y-.25,11,y+.25,()=>c.s[0]);
      for(const[x,y]of[[-1.4,-9],[1.6,3.4],[-2,12]]){P.r(x-1.1,y-1.9,x+1.1,y+1.9,c.s,0,1);P.r(x-.7,y-1.5,x+.7,y+1.5,lit?c.y:c.d,lit?3:1,.6);}
      P.e(-7,25,4,3,c.g,1);P.e(7.6,22,2,4,c.g,1);
      /* the door */
      P.r(-3.6,16.2,3.6,27.6,c.s,1,3.2);P.r(-2.8,17,2.8,27.6,op?(lit?c.y:c.d):c.o,op?(lit?3:0):2,2.6);
      if(op){if(lit){P.r(-1.4,19,1.4,27.6,c.y,4,1.3);}else{P.r(-2.8,24,2.8,27.6,c.d,1);P.dot(0,21.4,1,1.6,c.e,3);}}
      else{for(const x of[-1,1])P.r(x-.2,17,x+.2,27.6,c.o,0);P.r(-2.8,20.6,2.8,21.2,c.i,1);P.r(-2.8,24.6,2.8,25.2,c.i,1);P.dot(1.8,22.8,.7,.7,c.i,4);}});});
  /* gallery */
  P.part(()=>{P.r(-9,-16.6,9,-14,c.i,undefined,.5);for(let x=-8.4;x<=8.4;x+=2.4)P.r(x-.3,-19.4,x+.3,-16.4,c.i,x<0?3:1);P.r(-9.2,-20,9.2,-19.2,c.i,3,.3);});
  /* lamp room */
  P.part(()=>{P.r(-5.2,-26,5.2,-16.6,lit?c.y:c.d,lit?3:1,.4);
    P.clip(()=>{if(lit){P.e(0,-21.4,3.6+(f&1)*.5,3.8,c.y,4);P.e(0,-21.4,2,2.4,WR,0);}else{P.r(-5.2,-26,-2,-16.6,c.d,2);P.l(-4.2,-24.6,-2.6,-18.6,.5,c.d,3);P.e(0,-20.6,1.6,2.2,c.d,0);}
      for(const x of[-5,-1.7,1.7,5])P.r(x-.3,-26,x+.3,-16.6,c.i,x<0?2:0);P.r(-5.2,-21.6,5.2,-21.1,c.i,1);});});
  P.part(()=>{P.p([-7,-25.6,0,-31.4,7,-25.6],R_,2);P.clip(()=>{P.p([-7,-25.6,0,-31.4,-1.6,-25.6],R_,3);P.p([3,-25.6,0,-31.4,7,-25.6],R_,1);});P.r(-7.4,-26.4,7.4,-25.4,c.i,2,.3);P.e(0,-31.8,.9,.9,c.i,3);P.l(0,-32.4,0,-33,.4,c.i,2);});
  if(lit)P.halo([255,210,120],[70,36,16]);
}
/* churned mud where a boss is under the ground: 22 x 10, two frames */
function pMound(P,c,f){const q=f?.5:0;
  P.part(()=>{P.e(0,2.6,9.6,2.2,c.m,1);P.e(-.6,.6-q*.4,6.6+q,3.4,c.m);P.e(5.4,2.2,3,1.6,c.m);P.e(-6,2.4,2.6,1.5,c.m);
    P.clip(()=>{P.e(-1.6,-1.2-q*.4,3.4,1.2,c.m,3);P.e(-2.4,-1.6-q*.4,1.4,.5,c.m,4);P.l(-.6,-2.6,1.6,.6,.5,c.m,0);P.l(1.6,.6,.4,3,.5,c.m,0);P.l(1.6,.6,4,1.4,.4,c.m,0);P.e(4,3.2,2,.7,c.m,0);});});
  P.part(()=>{P.l(-4.6,-.6,-5.6-q,-3.6,.6,c.g,2,.25);P.l(3.6,-1,4.8+q,-3.8,.6,c.g,1,.25);P.e(-8.4+q,-1.4-q,.7,.6,c.m,2);P.e(8+q,-.4-q*2,.6,.5,c.m,1);});
}
/* thicket of sharpened reeds (the Widow's pools): 9 x 11, two shapes */
function pThorn(P,c,f){const S=f?[[-2.6,-2.4,-1],[-.2,-4.6,.3],[2.4,-1.6,1.2]]:[[-2,-3.6,-.8],[.6,-2.4,.2],[2.8,-4.2,.9],[-3.4,-.6,-1.4]];
  P.part(()=>{for(const[x,top,ln]of S){P.l(x,4.8,x+ln,top,1.2,c.r,2,.3);P.l(x-.2,4.8,x+ln*.6-.1,top*.4+2,.4,c.r,4,.2);}P.e(0,4.8,3.8,.9,c.r,0);},c.r[0]);
}
/* boss projectiles: 8 x 8 */
function pBurr(P,c,f){const a0=f?.4:0;P.part(()=>{for(let k=0;k<8;k++){const a=a0+k/8*TAU;P.l(0,0,Math.cos(a)*3.2,Math.sin(a)*3.2,1,c.r,k&1?3:2,.2);}P.e(0,0,1.9,1.9,c.r);P.clip(()=>{P.e(-.4,-.4,.9,.9,c.e,3);P.dot(-.5,-.5,.4,.4,WR,0);});},c.r[0]);P.halo([255,120,90],[110,50]);}
function pWax(P,c,f){const r=2.2+(f&1)*.25;P.part(()=>{P.p([-1.2,-1,0,-3.6,1.2,-1],c.w,3);P.e(0,.6,r,r,c.w);P.clip(()=>{P.e(.2,1,r*.62,r*.62,c.o,3);P.e(.2,1.1,r*.3,r*.3,c.y,4);P.dot(-.8,-.6,.5,.5,WR,0);});},c.o[0]);P.halo([255,170,70],[130,70,30]);}
function pFeather(P,c,f){const a=f/16*TAU,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;
  P.part(()=>{P.p([dx*3.6,dy*3.6,-dx*1+nx*1.6,-dy*1+ny*1.6,-dx*3.4+nx*1,-dy*3.4+ny*1,-dx*2.6,-dy*2.6,-dx*3.4-nx*1,-dy*3.4-ny*1,-dx*1-nx*1.6,-dy*1-ny*1.6],c.b,3);
    P.clip(()=>{P.l(-dx*3,-dy*3,dx*3.4,dy*3.4,.45,c.b,0);P.p([dx*3.6,dy*3.6,-dx*1+nx*1.6,-dy*1+ny*1.6,-dx*.4,-dy*.4],c.b,4);P.dot(dx*2.9,dy*2.9,.8,.8,c.e,4);});},c.b[0]);
  P.halo([150,200,255],[120,55]);}
function pBubble(P,c,f){const r=2.5+(f&1)*.3;P.part(()=>{P.e(0,0,r,r,c.g,2);P.clip(()=>{P.e(.2,.3,r*.72,r*.72,c.g,0);P.e(.3,.4,r*.34,r*.34,c.g,4);P.l(-r*.55,-r*.2,-r*.1,-r*.62,.5,WR,0);});},c.g[1]);P.halo([127,230,232],[140,70,28]);}
function pMote(P,c,f){P.part(()=>{cFlame(P,0,3,6.2+(f&1)*.6,2.4,f*2.2,c.v,c.v);P.e(0,1,1.1,1.1,WR,0);},c.v[0]);P.halo([190,150,255],[130,64,26]);}

/* ---------- relic icons: 10 x 10 units each (20 px tiles like every other icon) ---------- */
const heartFn=(c,sx,sy,k)=>(x,y)=>{const X=(x-sx)/k,Y=-(y-sy)/k,q=X*X+Y*Y-1;return q*q*q-X*X*Y*Y*Y<=0?c[shd(x/4.2,y/4.2,.55)]:0;};
const RELP={
  twin(P,c){P.part(()=>{P.r(-1.9,.6,1.9,4.6,c.w,undefined,.5);P.clip(()=>{P.dot(-1.2,1.8,.5,1.8,c.w,4);P.e(0,.8,1.9,.5,c.w,3);});});
    P.l(-.4,.6,-1.9,-1,.45,KR,0);P.l(.4,.6,1.9,-1,.45,KR,0);cFlame(P,-2.1,-.8,3.8,1.25,0,c.o,c.y);cFlame(P,2.1,-.8,3.8,1.25,2,c.o,c.y);},
  bell(P,c){P.part(()=>{P.e(0,-3.9,.9,.8,c.b,3);P.fn(-4.5,-3.4,4.5,2.6,(x,y)=>{const t=(y+3.4)/6,w=t<.3?2.6*Math.sqrt(1-(1-t/.3)*(1-t/.3)):2.6+1.6*Math.pow((t-.3)/.7,2);return Math.abs(x)>w?0:c.b[x<-w*.45?4:x<w*.2?3:x<w*.7?2:1];});
      P.clip(()=>{P.e(-2.4,1.4,1.3,.9,c.v,3);P.e(2,-.6,1,.8,c.v,2);P.r(-5,1.7,5,2.2,c.b,0);});P.e(0,3.2,1.1,1,c.b,1);});
    P.dot(3.6,3.8,.6,.6,c.q,3);P.dot(-3.8,3.4,.5,.5,c.q,4);},
  lens(P,c){P.part(()=>{P.e(0,0,4.4,4.4,c.b);P.clip(()=>{P.e(0,0,3.5,3.5,c.g,2);P.e(-.8,-.9,2.2,2,c.g,3);P.e(-1.5,-1.6,.9,.7,c.g,4);
      P.l(.4,-.4,3.4,-2.6,.4,WR,0);P.l(.4,-.4,-2.6,2.2,.4,WR,0);P.l(.4,-.4,2.4,2.8,.4,WR,0);P.l(-1.2,1,-1,3.2,.35,WR,0);P.l(.4,-.4,-.6,-3.2,.35,c.g,0);});});},
  /* Cold Lamp: a hanging lamp under a wide cone shade, so it cannot be mistaken for the Glass Lantern's box */
  cold(P,c){P.part(()=>{P.l(0,-4.8,0,-3.4,.5,c.d,3);P.p([-4.4,-.2,-.9,-3.6,.9,-3.6,4.4,-.2],c.d,2);P.clip(()=>{P.p([-4.4,-.2,-.9,-3.6,-.1,-3.6,-2.2,-.2],c.d,3);P.r(-4.6,-.9,4.6,-.2,c.d,1);});});
    P.part(()=>{P.r(-2.2,3.6,2.2,4.5,c.d,2,.4);});
    P.part(()=>{cFlame(P,0,3.7,3.8,1.5,1,c.q,c.q);P.dot(0,2.7,.5,.9,WR,0);},c.q[0]);},
  iron(P,c){P.part(()=>{P.fn(-4.6,-4.2,4.6,4.4,heartFn(c.i,0,.3,3.5));P.clip(()=>{P.e(2,2,1.3,1,c.r,2);P.e(-2.6,.4,.9,1.1,c.r,3);P.dot(1.8,-1.6,.9,.6,c.r,2);P.l(0,-1.4,.3,3.4,.4,c.i,0);for(const[x,y]of[[-2.2,-1.8],[2.4,-.4],[-.9,2.4]])P.dot(x,y,.6,.6,c.i,4);});});},
  miser(P,c){P.part(()=>{P.r(-.4,-3.6,.4,3.4,c.y,2);P.r(-2.2,3.2,2.2,4.4,c.y,1,.4);P.e(0,-3.8,.8,.8,c.y,3);P.l(-3.8,-3.4,3.8,-1.6,.7,c.y,3);});
    P.part(()=>{P.l(-3.8,-3.4,-3.8,-1.2,.3,c.y,1);P.l(3.8,-1.6,3.8,1,.3,c.y,1);P.fn(-5,-1.4,-2.4,.2,(x,y)=>{const u=(x+3.8)/1.5,v=(y+1.4)/1.5;return v>=0&&u*u+v*v<1?c.y[1]:0;});P.fn(2.3,.8,5,2.6,(x,y)=>{const u=(x-3.8)/1.5,v=(y-.9)/1.5;return v>=0&&u*u+v*v<1?c.y[1]:0;});});
    P.part(()=>{P.e(3.8,.3,1.25,1.05,c.w);P.dot(3.5,0,.4,.4,WR,0);});},
  still(P,c){P.part(()=>{P.e(0,2.7,4.7,1.8,c.q,1);P.clip(()=>{P.e(0,2.7,3.5,1.2,c.q,3);P.e(0,2.7,2.2,.7,c.q,1);P.e(0,2.7,.9,.3,c.q,4);});});
    P.part(()=>{P.fn(-1.7,-4.9,1.7,.2,(x,y)=>{const t=(y+4.7)/4.6;if(t<0||t>1)return 0;const w=1.5*(t>.6?Math.sqrt(1-((t-.6)/.4)*((t-.6)/.4)):t/.6);return Math.abs(x)>w?0:c.q[x<0?4:3];});},c.q[0]);},
  spurs(P,c){P.part(()=>{P.p([-3.8,-4.2,-.2,-4.2,.2,.6,3.2,1.8,3.8,3.4,-3.8,3.4],c.r,2);P.clip(()=>{P.p([-3.8,-4.2,-2.2,-4.2,-2,3.4,-3.8,3.4],c.r,3);P.r(-4,2.6,4,3.4,c.r,0);P.r(-4,-4.2,.4,-3.4,c.r,1);});});
    P.part(()=>{P.l(-3.6,1,-.2,1,.7,c.s,3);for(let k=0;k<6;k++){const a=k/6*TAU+.2;P.l(-4,1,-4+Math.cos(a)*0,1,.1,c.s,3);}});
    P.part(()=>{for(let k=0;k<6;k++){const a=k/6*TAU+.3;P.l(-3.6,3.6,-3.6+Math.cos(a)*1.5,3.6+Math.sin(a)*1.5,.6,c.y,3,.2);}P.e(-3.6,3.6,.6,.6,c.y,4);P.l(-3.6,1.4,-3.6,3,.5,c.y,2);});},
  glass(P,c){P.part(()=>{P.l(-1.2,-3.8,0,-4.7,.5,c.g,3);P.l(0,-4.7,1.2,-3.8,.5,c.g,3);P.r(-2.4,-3.8,2.4,-3,c.g,3,.3);P.r(-2.8,-3,2.8,3.4,c.g,1,.9);P.r(-2.6,3.2,2.6,4.4,c.g,3,.4);
      P.clip(()=>{P.r(-2.2,-2.5,2.2,3,c.g,0,.6);P.r(-2.2,-2.5,-1.5,3,c.g,2);P.l(-1.6,-2,-.4,-.4,.3,c.g,4);P.l(1.8,1.4,1.2,2.6,.3,c.g,3);});});
    cFlame(P,.2,2.8,3.8,1.2,1,c.o,c.y);},
  flame(P,c){cFlame(P,0,4.4,8.8,3.4,.6,c.p,c.p);P.ol(c.p[0]);cFlame(P,.1,4,4.4,1.5,2,c.y,c.y);P.dot(.1,3.2,.6,.9,WR,0);P.halo([255,122,168],[70,30]);},
  thorn(P,c){P.part(()=>{for(const[x,y,dx,dy]of[[-3,-1,-1.2,-2],[-1,-2.6,-.4,-2.2],[1.2,-2.6,.5,-2.2],[3.2,-1,1.3,-1.9]])P.p([x-.8,y+.6,x+dx,y+dy,x+.8,y+.6],c.w,3);});
    P.part(()=>{P.fn(-4.8,-2.6,4.8,2.6,(x,y)=>{const u=x/4.6,v=(y-2.4)/4.6;return v<=0&&u*u+v*v<1?c.n[shd(u,v,.5)]:0;});
      P.clip(()=>{for(const[x,y]of[[-2.4,0],[0,-1],[2.4,0],[-1.2,1.6],[1.2,1.6]]){P.e(x,y,1.05,.8,c.n,1);P.e(x-.1,y-.1,.75,.5,c.n,3);}P.r(-5,1.8,5,2.6,c.n,0);});});
    P.part(()=>{P.r(-4.4,2.4,4.4,3.4,c.w,1,.4);P.e(-2.6,3.6,.9,.6,c.n,1);P.e(2.6,3.6,.9,.6,c.n,1);});},
  /* Widow's Thread: a waisted spool with a needle through it */
  thread(P,c){P.part(()=>{P.r(-2,-3,2,3,c.u);P.clip(()=>{for(let y=-2.6;y<3;y+=1.1)P.l(-2.2,y+.5,2.2,y,.3,c.u,0);P.r(-2,-3,-1.2,3,c.u,4);});});
    P.part(()=>{P.r(-3.8,-4.5,3.8,-3,c.o,3,.5);P.r(-3.8,3,3.8,4.5,c.o,1,.5);});
    P.part(()=>{P.l(-4.4,3.4,4.5,-3.6,.6,c.s,3,.25);P.dot(-3.9,3,.4,.4,c.d,0);});},
  close(P,c){cFlame(P,.2,1.2,5.8,2,1.4,c.o,c.y);P.ol(c.o[0]);
    P.part(()=>{P.fn(-4.6,0,4.8,4.6,(x,y)=>{const u=(x-.1)/4.4,v=(y-.6)/3.8,d=u*u+v*v;return v>0&&d<1&&d>.34?c.f[x<-1?3:x<2?2:1]:0;});P.l(-4,.8,-4.2,-.6,1.2,c.f,3);P.l(4.2,.8,4.5,-.4,1.1,c.f,1);P.l(1.4,4,2.8,4.6,1.3,c.f,1);});},
  lone(P,c){P.part(()=>{P.r(-1.1,-.6,1.1,4.6,c.w,undefined,.4);P.clip(()=>{P.dot(-.6,1.6,.4,3,WR,0);P.e(.9,.2,.6,1,c.w,1);});});P.dot(0,-1,.35,.9,KR,0);
    cFlame(P,0,-1.2,3.4,1.1,0,c.w,c.w);P.dot(0,-1.9,.5,.8,WR,0);P.halo([255,255,255],[80,40,16]);},
  trail(P,c){for(const[x,y,i]of[[-2.8,2.8,0],[.2,.2,1],[3,-2.4,2]]){P.part(()=>{P.e(x,y+.6,1.3,.9,c.o,1);P.e(x+.9,y-.5,.7,.6,c.o,1);},c.o[0]);cFlame(P,x,y+.8,2.8+i*.5,1.05,i*2,c.o,c.y);}P.halo([244,120,40],[50,20]);},
  ledger(P,c){P.part(()=>{P.p([-3.4,-3.8,3,-4.4,3.8,3.4,-2.6,4.2],c.t,2);P.clip(()=>{P.p([-3.4,-3.8,-2,-3.9,-1.2,4,-2.6,4.2],c.t,1);P.l(-1.9,-3.9,-1.1,4,.3,c.t,0);P.l(-2.6,4.1,3.8,3.3,.9,c.w,3);P.l(-.6,-2.6,2.2,-2.9,.4,c.t,4);P.l(-.4,-1.6,1.4,-1.8,.4,c.t,4);
      P.e(1.2,.9,1.3,1.3,c.y,2);P.p([.6,1.5,1.8,1.5,1.2,.2],c.y,4);});});},
};
const RELC={w:'#f0e6c4',o:'#e2553e',y:'#f4b740',b:'#5f9a7a',v:'#8fd0b0',q:'#5a9adf',g:'#b6e8f0',d:'#4a4458',i:'#6c6e7a',r:'#c9743a',s:'#b9cdb6',p:'#ff7aa8',t:'#2f8a7c',f:'#e9c9a0',n:'#6fae4c',u:'#b79cff'};
/* the Keepers' seal: a lamp in a ring. f 1 is the dull, not-yet-won version. */
function pSeal(P,c,f){const m=f?c.d:c.y;P.part(()=>{P.e(0,0,4.5,4.5,m);P.clip(()=>{P.e(0,0,3.5,3.5,m,1);P.e(0,0,3.1,3.1,m,f?2:3);P.p([-1.4,2.6,-.9,-.6,.9,-.6,1.4,2.6],m,f?0:1);P.p([-1.2,-.6,0,-2.6,1.2,-.6],m,f?0:1);P.dot(0,.6,.8,1,m,4);P.dot(-2.4,-1,.8,.4,m,4);P.dot(2.4,-1,.8,.4,m,4);});});}
/* ---------- charm icons: one small picture each, 10 x 10 units ---------- */
const CHP={
  might(P,c){P.part(()=>{P.p([-4.4,1,-1,-1.6,4.4,-.2,4.4,2.2,1,4.2,-4.4,3],c.s,2);P.clip(()=>{P.p([-4.4,1,-1,-1.6,4.4,-.2,1,2],c.s,3);P.l(-4.4,1,1,2,.3,c.s,4);P.l(1,2,1,4.2,.3,c.s,0);P.dot(-1,.4,.5,.5,c.s,1);P.dot(2,.8,.5,.5,c.s,1);});});
    P.part(()=>{P.p([-3.6,-1.6,2.2,-4.6,3.2,-3.6,-2.6,-.4],c.w,3);P.clip(()=>P.p([-3.6,-1.6,2.2,-4.6,2.6,-4.2,-3.2,-1.2],c.w,4));});P.dot(-.4,-1.8,.5,1.7,c.y,4);P.dot(-.4,-1.8,1.7,.5,c.y,4);},
  rot(P,c){P.part(()=>{P.e(0,-.8,3.7,3.3,c.g);P.r(-2,1.6,2,3.8,c.g,1,.4);P.clip(()=>{P.e(-1.5,-.6,1.1,1.2,KR,0);P.e(1.6,-.6,1.1,1.2,KR,0);P.dot(-1.4,-.5,.5,.5,c.y,4);P.dot(1.7,-.5,.5,.5,c.y,4);P.p([-.5,1.4,0,.4,.5,1.4],KR,0);for(const x of[-1,0,1])P.dot(x+.5*0,3,.3,1.4,KR,0);P.e(-1.8,-2.8,1,.6,c.g,4);});});
    P.part(()=>{P.e(3.4,3.2,.9,.9,c.g,3);P.e(-3.6,2.2,.6,.6,c.g,3);},c.g[0]);},
  haste(P,c){P.part(()=>{cCurve(P,-4,3.6,-1.6,3.8,-.6,1.4,1.1,1,c.w,2,5);cCurve(P,-.6,1.4,.2,-.8,2,-1.4,1,.9,c.w,3,5);});
    P.part(()=>{for(let k=0;k<8;k++){const a=k/8*TAU,l=k&1?1.5:2.5;P.l(2.4,-2,2.4+Math.cos(a)*l,-2+Math.sin(a)*l,.7,c.y,k&1?2:3,.2);}P.e(2.4,-2,1.1,1.1,c.y,4);},c.o[1]);
    P.dot(-3.4,-1.6,2.2,.4,c.y,3);P.dot(-2.6,-.2,1.6,.4,c.y,2);P.dot(-3.8,-3,1.6,.4,c.y,2);},
  keen(P,c){P.part(()=>{P.fn(-4.8,-3,4.8,3.2,(x,y)=>{const u=x/4.7,v=(y-.2)/(2.9*(1-u*u*.55));return u*u+v*v<1?c.w[y<-.6?4:3]:0;});
      P.clip(()=>{P.e(0,.2,2.3,2.3,c.y);P.e(0,.2,.75,1.9,KR,0);P.dot(-.9,-.7,.6,.6,WR,0);P.fn(-5,-3.2,5,-1.4,(x,y)=>y<-1.5-Math.abs(x)*.02?c.b[1]:0);});});
    P.part(()=>{P.l(-3.6,-3.2,-1.8,-4.4,.7,c.b,2,.3);P.l(-1.2,-3.6,.6,-4.6,.7,c.b,3,.3);});},
  barb(P,c){P.part(()=>{P.l(-4.2,4.2,-.6,.6,.9,c.o,2);});
    P.part(()=>{P.p([4.4,-4.4,3,.6,1.4,-.2,2,1.6,-.2,.6,-1.6,-2,.2,-1.4,-.6,-3],c.p,2);P.clip(()=>{P.p([4.4,-4.4,-.6,-3,.2,-1.4],c.p,4);P.l(4.2,-4.2,.4,-.4,.35,c.p,0);});});},
  reach(P,c){P.part(()=>{P.e(0,0,1.5,1.5,c.q,4);},c.q[1]);
    for(const[r,t]of[[2.9,3],[4.4,2]])P.fn(-5,-5,5,5,(x,y)=>{const d=Math.hypot(x,y);if(Math.abs(d-r)>.42)return 0;const a=Math.abs(Math.atan2(y,x));return Math.abs(a-Math.PI/2)<.38?0:c.q[t];});
    P.ol(c.q[0]);P.halo([127,214,232],[60,24]);},
  vigor(P,c){P.part(()=>{P.e(0,.6,4.5,3.3,c.r);P.clip(()=>{P.e(0,2.6,4.2,1.4,c.r,1);P.e(-1,-1.2,2.8,1.1,c.r,3);for(const x of[-2.2,0,2.2])P.l(x-.7,-1.6,x+.5,.8,.6,c.w,3);P.r(-5,3.2,5,4,c.r,0);});});P.dot(2.8,-2.8,.9,.5,c.g,3);P.dot(3.4,-3.4,.5,.9,c.g,2);},
  mend(P,c){P.part(()=>{P.r(-2.8,-1.4,2.8,4.4,c.q,2,.9);P.r(-2.2,-2.6,2.2,-1.2,c.o,2,.3);P.clip(()=>{P.r(-2.8,.4,2.8,4.4,c.p,2);P.r(-2.8,.4,2.8,.9,c.p,4);P.r(-2.3,-1,-1.7,3.8,WR,0);P.r(-2.8,3.6,2.8,4.4,c.p,1);});});
    P.part(()=>{cCurve(P,-1,-3,1.2,-5,3.4,-3.4,1.1,.5,c.g,2,5);},c.g[0]);},
  plate(P,c){P.part(()=>{P.p([-3.8,-4,3.8,-4,3.8,.8,0,4.6,-3.8,.8],c.o,2);P.clip(()=>{P.p([-3.8,-4,0,-4,0,4.6,-3.8,.8],c.o,3);for(const[x,a,b]of[[-2.4,-3.4,.6],[-.9,-3.6,2.6],[1,-3.4,2.4],[2.5,-3.6,.2]])P.l(x,a,x+.2,b,.35,c.o,0);P.e(-1.4,-.6,.6,.9,c.o,0);P.r(-4,-4,4,-3.4,c.o,4);P.e(1.8,1.6,1.1,.6,c.g,2);});});},
  stride(P,c){P.part(()=>{P.l(-.6,1.4,-.6,4.6,.8,c.w,2);P.l(-2.2,4.5,1,4.5,.7,c.w,1);});
    P.part(()=>{P.p([-2.4,-4.4,.8,-4.4,1,-.6,3.8,.4,4,2,-2.4,2],c.o,2);P.clip(()=>{P.p([-2.4,-4.4,-1.2,-4.4,-1,2,-2.4,2],c.o,3);P.r(-3,1.3,4.2,2,c.o,0);P.r(-2.4,-4.4,1,-3.6,c.y,2);P.dot(.2,-1.6,.5,.5,c.y,4);P.dot(.2,-2.8,.5,.5,c.y,4);});});},
  lure(P,c){P.part(()=>{for(const sg of[-1,1]){P.l(sg*.5-.6,.6,sg*3.6-.6,-2.2,1.4,c.v,undefined,3.6);P.l(sg*.5-.6,1.6,sg*2.6-.6,3.4,1.1,c.v,1,2.2);}P.clip(()=>{for(const sg of[-1,1]){P.e(sg*2.9-.6,-1.6,.8,.8,c.y,3);P.dot(sg*2.9-.6,-1.6,.4,.4,KR,0);}});},c.v[0]);
    P.part(()=>{P.e(-.6,1,.8,2.2,c.w,2);P.l(-1,-1,-1.8,-2.8,.35,c.w,3);P.l(-.2,-1,.6,-2.8,.35,c.w,3);});P.dot(3.4,-3.8,.9,.9,c.y,4);P.dot(3.4,-3.8,.4,2,c.y,4);P.dot(3.4,-3.8,2,.4,c.y,4);},
  wisdom(P,c){P.part(()=>{P.p([-4.2,-3.4,-1.4,-4.2,1.4,-3.4,4.2,-4.2,4.2,3.4,1.4,4.2,-1.4,3.4,-4.2,4.2],c.w,3);P.clip(()=>{P.p([-1.4,-4.2,1.4,-3.4,1.4,4.2,-1.4,3.4],c.w,2);P.l(-1.4,-4.2,-1.4,3.4,.3,c.w,1);P.l(1.4,-3.4,1.4,4.2,.3,c.w,1);
      for(const[x,y]of[[-3,2.2],[-2,.8],[-.6,.2],[.6,-.8],[1.6,-1.6]])P.dot(x,y,.6,.5,c.t,1);P.l(2.2,-2.8,3.4,-1.6,.5,c.o,2);P.l(3.4,-2.8,2.2,-1.6,.5,c.o,2);P.e(-2.8,-2,.9,.6,c.t,3);});});},
  greed(P,c){P.part(()=>{P.e(0,1.4,3.9,3.2,c.o);P.p([-1.6,-1.6,-2.6,-4.2,0,-3.2,2.6,-4.2,1.6,-1.6],c.o,3);P.clip(()=>{P.e(.8,2.6,2.6,1.6,c.o,1);P.e(-1.4,.2,1.2,1.1,c.o,3);P.r(-2,-1.9,2,-1.2,c.y,2);});});
    P.part(()=>{P.e(0,1.9,1.5,1.5,c.y);P.clip(()=>{P.dot(0,1.9,.5,1.5,c.y,1);P.dot(-.6,1.3,.4,.4,WR,0);});});},
  volley(P,c){P.part(()=>{P.r(-2.6,-.4,2.6,3.2,c.w,undefined,.8);for(const[x,h]of[[-2,-3.4],[-.7,-4.4],[.7,-4.2],[2,-3.2]])P.r(x-.6,h,x+.6,.4,c.w,undefined,.5);P.l(-2.6,1,-4.2,-.6,1.2,c.w,3);
      P.r(-2.3,3,2.3,4.6,c.q,2,.3);P.clip(()=>{P.r(-2.6,2,2.6,3,c.w,1);for(const x of[-1.35,0,1.35])P.dot(x,-1,.3,2.4,c.w,1);P.r(-2.3,3,2.3,3.5,c.q,4);});});},
};
const CHC={s:'#8a96a0',w:'#e8e6d8',y:'#f4b740',o:'#9a6430',g:'#8fc03a',p:'#ff7aa8',q:'#7fd6e8',r:'#b8763a',b:'#5a6f8a',v:'#8a5fb5',t:'#3fb8a4'};
const charmI=k=>psp(10,10,CHP[k],CHC);

/* ---------- sprite table ---------- */
/* a boss: four cycle frames + ex state frames, in four sets (see the top of this file) */
function bossSet(w,h,p,def,risen,ex,fps){const mk=(d,o)=>{const a=anim(w,h,p,Object.assign({},d,o),4,ex);a.fps=fps;return a;},a=mk(def,{});a.rage=mk(def,{_rg:1});
  if(risen){a.risen=mk(risen,{_ri:1});a.risen.rage=mk(risen,{_ri:1,_rg:1});}return a;}
const KEEPER={c:'#5c6480',K:'#2c3046',h:'#3e3c50',f:'#0a0c14',e:'#fff3c4',s:'#c4c0a4',w:'#6c5a48',d:'#3a3e4c',g:'#63d6c1',v:'#a274ff'};
const CSP={
  widow:bossSet(28,24,pWidow,{r:'#9a9a52',y:'#8a5a34',g:'#5d7a3a',d:'#3a2c40',e:'#ff5a4a'},{r:'#c9d2c0',y:'#6f8a8a',g:'#4a7a78',d:'#16323a',e:'#63f0d8'},1,6),
  tallow:bossSet(20,24,pTallow,{w:'#e8dcb0',m:'#2a1410',o:'#e2553e',y:'#f4b740'},{w:'#5c5a6c',m:'#0a0c14',o:'#3a6adf',y:'#9ad0ff'},1,4),
  heron:bossSet(26,28,pHeron,{b:'#8fa6c0',d:'#4f6484',w:'#dfe8f0',y:'#f4b740',l:'#c9a25a',e:'#e2553e'},{b:'#414a62',d:'#232a3c',w:'#8a96ac',y:'#d4dcd0',l:'#8a9a98',e:'#63f0d8'},4,6),
  bell:bossSet(22,22,pBell,{b:'#b8863a',s:'#6a5a4a',d:'#3a4046',g:'#12303a',e:'#63d6c1',v:'#4fae90'},{b:'#5f9a84',s:'#3f5a56',d:'#22302e',g:'#0c1c22',e:'#fff3c4',v:'#b8e0c8'},2,5),
  keeper:bossSet(20,20,pKeeper,KEEPER,null,1,6),
  champ:anim(16,16,pChamp,{r:'#b83a26',R:'#7a2418',t:'#e8e0c8',e:'#ffb040'},4,1),
  beacon:anim(16,30,pBeacon,{s:'#6a7d74',W:'#c9cdb8',R:'#a8483a',g:'#3d6a3a',i:'#3a4450',o:'#e2553e',y:'#f4b740'},5),
  shrine:[0,1,2,3].map(f=>psp(16,24,pShrine,[{p:'#5a4f7c',s:'#56606a',g:'#3d6a3a',w:'#b9b8a0',e:'#ff5a7a'},{p:'#7a5fc4',s:'#56606a',g:'#3d6a3a',w:'#e8e0c8',e:'#ff5a7a'},{p:'#59606a',s:'#4c565c',g:'#3d6a3a',w:'#8a8a7a',e:'#ff5a7a'}][f===3?2:f?1:0],f)),
  lair:anim(18,24,pLair,{o:'#6a4a2a',r:'#a8321e',w:'#d8d0b8',t:'#b9b8a0'},3),
  vault:anim(26,20,pVault,{s:'#5c6e68',g:'#3d6a3a',y:'#c9963a',i:'#2a3036',q:'#1f4a52'},2),
  stone:anim(12,16,pKStone,{s:'#66786f',g:'#3d6a3a',e:'#63d6c1'},2),
  light:anim(36,66,pLight,{s:'#5a6c64',g:'#3d6a3a',w:'#e8e0d0',r:'#b83a2e',W:'#76847f',R:'#6a3c3a',i:'#3a4450',d:'#16303a',y:'#f4c050',o:'#6a4a2a',e:'#fff3c4'},4),
  mound:anim(22,10,pMound,{m:'#4a3a28',g:'#5d7a3a'},2),
  thorn:anim(9,11,pThorn,{r:'#8a9a4a'},2),
  burr:anim(8,8,pBurr,{r:'#8a7a3a',e:'#ff5a4a'},2),wax:anim(8,8,pWax,{w:'#f0e2b0',o:'#e2653e',y:'#ffd24a'},2),feather:anim(9,9,pFeather,{b:'#a8c0e0',e:'#ff5a4a'},16),
  bubble:anim(8,8,pBubble,{g:'#4fd0d0'},2),mote:anim(8,9,pMote,{v:'#8a5fd0'},2),
};
CSP.keeper.mid=anim(20,20,pKeeper,Object.assign({},KEEPER,{_ph:1}),4,1);CSP.keeper.mid.fps=6;CSP.champ.fps=6;
const CRI={};for(const k in RELP)CRI[k]=psp(10,10,RELP[k],RELC);
CSP.seal=anim(10,10,pSeal,{y:'#f4b740',d:'#4a5a56'},2);

/* ---------- world-space helpers. Everything takes WORLD units; the canvas is in art pixels (world * Z). ---------- */
let cVX0=0,cVY0=0,cVX1=0,cVY1=0;                 /* the visible rectangle, set once a frame by cView() */
function cView(cx,cy){cVX0=cx;cVY0=cy;cVX1=cx+CW/Z;cVY1=cy+CH/Z;}
function cSee(x,y,m){return x>cVX0-m&&x<cVX1+m&&y>cVY0-m&&y<cVY1+m;}
function cSpr(s,x,y,flip,sc,al){if(al!==undefined)ctx.globalAlpha=al;ds(s,x,y,flip,false,sc);if(al!==undefined)ctx.globalAlpha=1;}
function cShadow(x,y,w){const sh=shadowFor(Math.round(w*Z));ctx.drawImage(sh,Math.round(x*Z-sh.width/2),Math.round(y*Z-sh.height/2));}
function cGlow(g,x,y,al){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;ctx.drawImage(g,Math.round(x*Z-g.width/2),Math.round(y*Z-g.height/2));ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
function cRing(x,y,r,col,al,dash,ph,t){if(!cSee(x,y,r+2))return;ctx.globalAlpha=al;ctx.fillStyle=col;ring(x,y,r,t||(r>12?2:1),dash||0,REDUCED?0:ph||0);ctx.globalAlpha=1;}
function cDisc(x,y,r,col,al){if(r<.5||!cSee(x,y,r+2))return;ctx.globalAlpha=al;ctx.fillStyle=col;disc(x,y,r);ctx.globalAlpha=1;}
/* a filled convex quad with crisp pixel edges: one span per art-pixel row, clipped to the view */
function cQuad(x0,y0,x1,y1,x2,y2,x3,y3,col,al){
  const X=[x0*Z,x1*Z,x2*Z,x3*Z],Y=[y0*Z,y1*Z,y2*Z,y3*Z],ya=Math.max(Math.floor(Math.min(Y[0],Y[1],Y[2],Y[3])),Math.floor(cVY0*Z)),yb=Math.min(Math.ceil(Math.max(Y[0],Y[1],Y[2],Y[3])),Math.ceil(cVY1*Z)),xa=Math.floor(cVX0*Z),xb=Math.ceil(cVX1*Z);
  if(yb<=ya)return;ctx.globalAlpha=al;ctx.fillStyle=col;
  for(let y=ya;y<yb;y++){const yc=y+.5;let l=1e9,r=-1e9;for(let i=0;i<4;i++){const j=(i+1)&3,a=Y[i],b=Y[j];if((a<=yc)===(b<=yc))continue;const x=X[i]+(yc-a)/(b-a)*(X[j]-X[i]);if(x<l)l=x;if(x>r)r=x;}
    if(r<xa||l>xb||r<l)continue;l=Math.max(xa,Math.round(l));r=Math.min(xb,Math.round(r));if(r>l)ctx.fillRect(l,y,r-l,1);}
  ctx.globalAlpha=1;}
/* a straight band from q=a to q=b along the unit vector dx,dy; hw = half width */
function cBand(x,y,dx,dy,a,b,hw,col,al){const nx=-dy*hw,ny=dx*hw;cQuad(x+dx*a+nx,y+dy*a+ny,x+dx*b+nx,y+dy*b+ny,x+dx*b-nx,y+dy*b-ny,x+dx*a-nx,y+dy*a-ny,col,al);}
/* a dashed line of square dots: th = thickness, gap = dash period, ph slides the dashes along */
function cDash(x,y,dx,dy,a,b,th,col,al,gap,ph){ctx.globalAlpha=al;ctx.fillStyle=col;const t=Math.max(1,Math.round(th*Z)),h=t>>1,st=Math.max(.34,th*.5);ph=REDUCED?0:ph||0;ctx.beginPath();
  for(let q=a;q<b;q+=st){if(gap&&(((q-ph)%gap)+gap)%gap>gap*.55)continue;const px=x+dx*q,py=y+dy*q;if(px<cVX0-2||px>cVX1+2||py<cVY0-2||py>cVY1+2)continue;ctx.rect(Math.round(px*Z)-h,Math.round(py*Z)-h,t,t);}
  ctx.fill();ctx.globalAlpha=1;}
/* a ring with one open arc (centre angle ga, half width gw); th = thickness */
function cArc(x,y,r,col,al,ga,gw,th){if(r<1)return;ctx.globalAlpha=al;ctx.fillStyle=col;const t=Math.max(1,Math.round(th*Z)),h=t>>1,n=Math.max(16,Math.ceil(r*TAU/(th*.85))),st=TAU/n,c1=Math.cos(st),s1=Math.sin(st),
    g0=((ga%TAU)+TAU)%TAU,x0=cVX0-3,x1=cVX1+3,y0=cVY0-3,y1=cVY1+3;let cs=1,sn=0;ctx.beginPath();
  for(let i=0;i<n;i++){const px=x+cs*r,py=y+sn*r,q=cs*c1-sn*s1;sn=sn*c1+cs*s1;cs=q;if(px<x0||px>x1||py<y0||py>y1)continue;let da=Math.abs(i*st-g0);if(da>Math.PI)da=TAU-da;if(da<gw)continue;ctx.rect(Math.round(px*Z)-h,Math.round(py*Z)-h,t,t);}
  ctx.fill();ctx.globalAlpha=1;}
function cNum(str,x,y,ci){drawNum(str,x,y,ci||0);}
/* paint a boss's frames a few milliseconds at a time before it walks into view */
const cWQ=[];let cWT=0;
function cWarm(fr,sc){for(const a of[fr,fr.rage,fr.mid])if(a)for(const s of a)cWQ.push(s,sc);if(!cWT)cWT=setTimeout(cWStep,40);}
function cWStep(){cWT=0;const t0=performance.now();while(cWQ.length&&performance.now()-t0<3){const s=cWQ.shift(),sc=cWQ.shift();if(s.z!==Z)bake(s);if(!(s.hi&&s.hi[sc]))bakeHi(s,sc);}if(cWQ.length)cWT=setTimeout(cWStep,34);}
