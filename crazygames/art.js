'use strict';
const $=id=>document.getElementById(id);
const R=Math.random,TAU=Math.PI*2;
const rnd=(a,b)=>a+R()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=n=>{n=Math.round(n);if(!(n>=1e4))return''+n;let i=-1;while(n>=1000&&i<4){n/=1000;i++;}return(n>=100?''+Math.round(n):n>=10?n.toFixed(1):n.toFixed(2))+'kmbtq'[i];};
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- canvas ---------- */
const cv=$('game'),ctx=cv.getContext('2d');
let W=480,H=270,SCALE=3,lightCv=null,hudB=0;
function resize(){
  const w=innerWidth||800,h=innerHeight||600;
  SCALE=Math.max(2,Math.round(Math.min(w,h)/250));
  W=Math.ceil(w/SCALE);H=Math.ceil(h/SCALE);
  hudB=0;cv.width=W;cv.height=H;cv.style.width=W*SCALE+'px';cv.style.height=H*SCALE+'px';
  ctx.imageSmoothingEnabled=false;
  lightCv=document.createElement('canvas');lightCv.width=W;lightCv.height=H;
  const g=lightCv.getContext('2d'),rr=Math.max(W,H)*.62;
  const gr=g.createRadialGradient(W/2,H/2,10,W/2,H/2,rr);
  gr.addColorStop(0,'rgba(3,8,10,0)');gr.addColorStop(.45,'rgba(3,8,10,.1)');gr.addColorStop(.75,'rgba(3,8,10,.38)');gr.addColorStop(1,'rgba(3,8,10,.7)');
  g.fillStyle=gr;g.fillRect(0,0,W,H);
}
addEventListener('resize',resize);

/* ---------- sprites (all drawn from code) ---------- */
const K='#0a0f0e';
function mk(rows,pal){
  const w=Math.max(...rows.map(r=>r.length)),h=rows.length,c=document.createElement('canvas');
  c.width=w;c.height=h;const g=c.getContext('2d');
  rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const col=r[x]==='k'?K:pal[r[x]];if(col){g.fillStyle=col;g.fillRect(x,y,1,1);}}});
  return c;
}
function flipC(c){const d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);return d;}
function whiteC(c){const d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return d;}
function spr(rows,pal){const a=mk(rows,pal),w=whiteC(a);return{im:[a,flipC(a)],wh:[w,flipC(w)],w:a.width,h:a.height};}
function ds(s,x,y,left,white,sc){
  const img=(white?s.wh:s.im)[left?1:0];
  if(sc&&sc!==1)ctx.drawImage(img,Math.round(x-s.w*sc/2),Math.round(y-s.h*sc/2),s.w*sc,s.h*sc);
  else ctx.drawImage(img,Math.round(x-s.w/2),Math.round(y-s.h/2));
}
/* crisp pixel shapes: no anti-aliased arcs, one path per shape */
function ring(x,y,r,t,dash,ph){
  x=Math.round(x);y=Math.round(y);r=Math.round(r);if(r<1)return;
  let dx=r,dy=0,err=1-r;const o=t>>1;ctx.beginPath();
  while(dx>=dy){
    for(let k=0;k<8;k++){const px=k&1?dy:dx,py=k&1?dx:dy,qx=k&2?-px:px,qy=k&4?-py:py;
      if(dash){const a=(Math.atan2(qy,qx)/TAU+1+ph)*dash;if(a-Math.floor(a)>.5)continue;}
      ctx.rect(x+qx-o,y+qy-o,t,t);}
    dy++;if(err<0)err+=2*dy+1;else{dx--;err+=2*(dy-dx)+1;}
  }
  ctx.fill();
}
function disc(x,y,r){
  x=Math.round(x);y=Math.round(y);r=Math.round(r);if(r<1)return;ctx.beginPath();
  for(let dy=-r;dy<=r;dy++){const w=Math.round(Math.sqrt(r*r-dy*dy));ctx.rect(x-w,y+dy,2*w+1,1);}
  ctx.fill();
}
const HERO_TOP=["...kkkk...","..kccccK..",".kccccccK.",".kcffffcK.",".kcfefefK.",".kcffffcK.","..kccccKky",".kccccccKl",".kccccccKl",".kccccccK."];
const HERO_A=HERO_TOP.concat(["..kb..bk..","..kk..kk.."]),HERO_B=HERO_TOP.concat([".kb....bk.",".kk....kk."]);
const heroSpr=(c,C)=>{const pal={c:c,K:C,f:'#e9c9a0',e:'#2a1a12',b:'#5a4632',l:'#f4b740',y:'#fff3c4'};return[spr(HERO_A,pal),spr(HERO_B,pal)];};

const SP={
  mud:[spr(["...kkkk...","..kggggk..",".kgGggggk.","kgGgggggDk","kggeggeggk","kggeggeggk","kgggggggDk",".kkkkkkkk."],{g:'#6fae4c',G:'#b4e07a',D:'#4a7d38',e:K}),
       spr(["..........","...kkkk...",".kkggggkk.","kgGgggggDk","kggeggeggk","kggeggeggk","kgggggggDk","kkkkkkkkkk"],{g:'#6fae4c',G:'#b4e07a',D:'#4a7d38',e:K})],
  gnat:[spr(["kk.......kk","kpk.kkk.kpk","kppkpppkppk","kppprprpppk",".kpppppppk.","..kk.k.kk..","..........."],{p:'#8a5fb5',r:'#ff5a4a'}),
        spr(["...........","....kkk....",".kkkpppkkk.","kppprprpppk","kppkpppkppk","kpk.kkk.kpk","kk.......kk"],{p:'#8a5fb5',r:'#ff5a4a'})],
  husk:[spr(["..kkkkk..",".khhhhhk.",".khehehk.",".khhhhhk.","..khmhk..",".kkhhhkk.","khkhhhkhk","khkhHhkhk",".kkhhhkk.","..khkhk..","..khkhk..","..kk.kk.."],{h:'#8f9a5a',H:'#5f6a3a',m:'#3a2a22',e:'#f4b740'}),
        spr(["..kkkkk..",".khhhhhk.",".khehehk.",".khhhhhk.","..khmhk..",".kkhhhkk.","khkhhhkhk","khkhHhkhk",".kkhhhkk.","..khkhk..",".kh..khk.",".kk...kk."],{h:'#8f9a5a',H:'#5f6a3a',m:'#3a2a22',e:'#f4b740'})],
  wisp:[spr(["...kk...","..kwwk..",".kwwwwk.",".kwwwwk.","kwwewewk","kwwwwwwk","kwwWWwwk",".kwwwwk.","..kwwk..","...kk..."],{w:'#7fd6e8',W:'#e6fbff',e:'#11222a'})],
  brute:[spr(["....kkkkkk....","...kbbbbbbk...","..kbbbbbbbbk..","..kbrbbbbrbk..",".kkbbbbbbbbkk.","kbbkbttttbkbbk","kbbkbbbbbbkbbk","kbBkbbbbbbkBbk","kbbkbbbbbbkbbk",".kk.kbbbbk.kk.","....kbbbbk....","...kbbkkbbk...","..kbbk..kbbk..","..kkk....kkk.."],{b:'#7a6650',B:'#54452f',r:'#ff5a4a',t:'#e8e0c8'})],
  skit:[spr([".k........k.","k.kkkkkkkk.k",".kssssssssk.","kssrssssrssk",".kssssssssk.","k.kkkkkkkk.k",".k........k."],{s:'#c9743a',r:'#fff3c4'}),
        spr(["k..........k",".kkkkkkkkkk.",".kssssssssk.","kssrssssrssk",".kssssssssk.",".kkkkkkkkkk.","k..........k"],{s:'#c9743a',r:'#fff3c4'})],
  maw:[spr(["....kkkkkk....","...kbbbbbbk...","..kbbbbbbbbk..","..kbrbbbbrbk..",".kkbbbbbbbbkk.","kbbkbttttbkbbk","kbbkbbbbbbkbbk","kbBkbbbbbbkBbk","kbbkbbbbbbkbbk",".kk.kbbbbk.kk.","....kbbbbk....","...kbbkkbbk...","..kbbk..kbbk..","..kkk....kkk.."],{b:'#3f7a70',B:'#27504a',r:'#f4b740',t:'#fff3c4'})],
  gem:[0,1,2].map(i=>spr(["..k..",".kak.","kaAak","kaAak","kaaak",".kak.","..k.."],[{a:'#3fb8a4',A:'#b6fff0'},{a:'#f4b740',A:'#fff3c4'},{a:'#e2553e',A:'#ffd0c4'}][i])),
  coin:spr([".kkk.","kyYyk","kyYyk","kyyyk",".kkk."],{y:'#f4b740',Y:'#fff3c4'}),
  heart:spr([".kk.kk.","krRkrrk","krrrrrk",".krrrk.","..krk..","...k..."],{r:'#e2553e',R:'#ffb0a0'}),
  magnet:spr(["kkk.kkk","kwk.kwk","krk.krk","krk.krk","krkkkrk","krrrrrk",".kkkkk."],{r:'#e2553e',w:'#e8e0c8'}),
  bomb:spr(["....ky.","...kk..","..kkk..",".kdddk.","kdDdddk","kdddddk",".kdddk.","..kkk.."],{d:'#3a4a52',D:'#8aa0aa',y:'#f4b740'}),
  chest:spr([".kkkkkkkk.","kooooooook","kyyyyyyyyk","kookyykook","kookkkkook","kooooooook","kooooooook",".kkkkkkkk."],{o:'#9a6430',y:'#f4b740'}),
  ember:spr(["..oo..",".oyyo.","oyYYyo","oyYYyo",".oyyo.","..oo.."],{o:'#c2461e',y:'#f4b740',Y:'#fff3c4'}),
  orb:spr(["kk...kk","kWk.kWk","kWWyWWk",".kGyGk.","..kkk.."],{W:'#ffffff',G:'#b6fff0',y:'#f4b740'}),
  orb2:spr([".......",".kk.kk.","kWWyWWk","kGGyGGk",".kkkkk."],{W:'#ffffff',G:'#b6fff0',y:'#f4b740'}),
  glaive:[spr(["...kkk...","...kwk...","...kWk...","kkkkWkkkk","kwWWWWWwk","kkkkWkkkk","...kWk...","...kwk...","...kkk..."],{w:'#b9cdb6',W:'#ffffff'}),
          spr(["kk.....kk","kwk...kwk",".kWk.kWk.","..kWkWk..","...kWk...","..kWkWk..",".kWk.kWk.","kwk...kwk","kk.....kk"],{w:'#b9cdb6',W:'#ffffff'})],
  fly:spr(["..g..",".gGg.","gGWGg",".gGg.","..g.."],{g:'#7fa82a',G:'#d8f06a',W:'#ffffff'}),
  flame:[spr([".y.","yYy","oYo",".o."],{y:'#f4b740',Y:'#fff3c4',o:'#e2553e'}),
         spr(["y..",".y.","oYy",".o."],{y:'#f4b740',Y:'#fff3c4',o:'#e2553e'})],
  bub:[spr(["pp","pp"],{p:'#d8ff8a'}),spr([".p.","p.p",".p."],{p:'#d8ff8a'})],
  flask:spr([".kk.",".ww.","krrk","krRk",".kk."],{r:'#e2553e',R:'#ffb0a0',w:'#e8e0c8'}),
  ebul:spr(["..kkk..",".krrrk.","krRRRrk","krRWRrk","krRRRrk",".krrrk.","..kkk.."],{r:'#d0447c',R:'#ff8ab4',W:'#ffffff'}),
  reed:spr(["..y..",".kg.y","..gkg","y.g.g","g.g.g","g.ggg",".ggg.","..g.."],{g:'#3d6a3a',y:'#8a8a4a'}),
  stone:spr([".kkkk.","kssSsk","ksssSk",".kkkk."],{s:'#44544e',S:'#62756c'}),
  shroom:spr([".tt.","tTTt",".ww.",".ww."],{t:'#3fb8a4',T:'#b6fff0',w:'#9ab0a4'}),
  toad:[spr([".kk....kk.","kytk..ktyk","kttkkkkttk","kttttttttk","kttmmmmttk","kttttttttk",".kttkkttk.","..kk..kk.."],{t:'#5a9a8a',y:'#f4b740',m:'#1a2a26'})],
  bloat:[spr(["...kkkk...","..kooook..",".koOooook.","kooeooeook","kooooooook","koooyyoook","kooooooook",".kooooook.","..kooook..","...kkkk..."],{o:'#d9703a',O:'#ffb07a',y:'#fff3c4',e:K}),
         spr(["..kkkkkk..",".kooooook.","koOoooooook","kooeooeook","kooooooook","koooyyoook","kooooooook","kooooooook",".kooooook.","..kkkkkk.."],{o:'#e2553e',O:'#ffb07a',y:'#fff3c4',e:K})],
  eel:[spr(["..kkkkkk....",".kbbbbbbkk..","kbebbbbbbbkk","kbbbbBBbbbbk",".kkbbbbbbkk.","...kkkkkk..."],{b:'#4a6ad0',B:'#9ab0ff',e:'#ffffff'}),
       spr(["....kkkkkk..","..kkbbbbbbk.","kkbebbbbbbbk","kbbbbBBbbbbk",".kkbbbbbbkk.","...kkkkkk..."],{b:'#4a6ad0',B:'#9ab0ff',e:'#ffffff'})],
  brood:[spr(["....kkkkkk....","..kkvvvvvvkk..",".kvvVvvvvVvvk.",".kvvvvvvvvvvk.","kvvevvvvvvevvk","kvvvvvvvvvvvvk","kvvvvkkkkvvvvk","kvVvvvvvvvvVvk",".kvvvvvvvvvvk.",".kkvvvkkvvvkk.","..kvvk..kvvk..","..kkk....kkk.."],{v:'#7a4a8a',V:'#b58ac0',e:'#f4b740'})],
  frog:[spr([".kk....kk.","kgekkkkegk","kggggggggk","kgGggggGgk",".kggggggk.","kgkggggkgk","kgk.kk.kgk","kk......kk"],{g:'#a8c83a',G:'#e0f08a',e:'#2a1a12'})],
  gazer:[spr(["..kkkkk..",".kwwwwwk.","kwwwwwwwk","kwwrrrwwk","kwwrkrwwk","kwwrrrwwk","kwwwwwwwk",".kwwwwwk.","..kkkkk.."],{w:'#e8e0c8',r:'#e2553e'})],
  glob:spr(["..kk..",".kppk.","kpPPpk","kpPPpk",".kppk.","..kk.."],{p:'#7ac83a',P:'#d8ff8a'}),
  stall:spr(["kkkkkkkkkkkk","kaAaAaAaAaAk","kkkkkkkkkkkk",".k........k.",".k.yy..rr.k.",".kkkkkkkkkk.",".kooooooook.",".kooooooook.",".kkkkkkkkkk."],{a:'#e2553e',A:'#e8e0c8',y:'#f4b740',r:'#63d6c1',o:'#9a6430'}),
  well:spr(["..kkkkkk..",".kssssssk.","kswwwwwwsk","kswWwwwwsk","kswwwwWwsk","kswwwwwwsk",".kssssssk.","..kkkkkk.."],{s:'#62756c',w:'#3fb8a4',W:'#b6fff0'}),
  wellDry:spr(["..kkkkkk..",".kssssssk.","kswwwwwwsk","kswwwwwwsk","kswwwwwwsk","kswwwwwwsk",".kssssssk.","..kkkkkk.."],{s:'#44544e',w:'#12222a'}),
  candleI:spr(["..y..",".yYy.","..k..",".ddd.",".ddd.",".ddd.","kdddk"],{y:'#e2553e',Y:'#f4b740',d:'#2a2230'}),
  scytheI:spr(["..wwww..",".w...ww.","......ww","......ww","....bww.","...b....","..b.....",".b......"],{w:'#d4e3cf',b:'#9a6430'}),
  flareI:spr(["y..y..y",".y.y.y.","..yYy..","yyYWYyy","..yYy..",".y.y.y.","y..y..y"],{y:'#f4b740',Y:'#fff3c4',W:'#fff'}),
  stormI:spr(["...ww.","..ww..",".wwww.","..ww..",".ww...","ww...."],{w:'#7fd6e8'}),
};
function rune(pat,col){const rows=["..kkk..",".kcccK.","kc"+pat.slice(0,3)+"Kk","kc"+pat.slice(3,6)+"Kk","kc"+pat.slice(6,9)+"Kk",".kKKKK.","..kkk.."].map(r=>r.replace(/x/g,'d').replace(/o/g,'c'));return spr(rows,{c:col,K:col,d:'#0a0f0e'});}
const url=s=>s.im[0].toDataURL();

/* ground tiles */
function seeded(s){return()=>{s=Math.imul(s^(s>>>15),2246822507)+0x9e3779b9|0;return((s^(s>>>13))>>>0)/4294967296;};}
const TILES=[];
for(let v=0;v<4;v++){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=seeded(v*977+13);
  g.fillStyle='#15281f';g.fillRect(0,0,32,32);
  for(let i=0;i<70;i++){g.fillStyle=['#122219','#19301f','#1b3526','#102018'][r()*4|0];g.fillRect(r()*32|0,r()*32|0,1+(r()*3|0),1);}
  for(let i=0;i<5;i++){const x=r()*30|0,y=2+r()*28|0;g.fillStyle='#27492c';g.fillRect(x,y,1,2);g.fillRect(x+1,y-1,1,2);}
  if(v===3){g.fillStyle='#0f1f24';g.fillRect(8,12,14,7);g.fillRect(10,10,10,11);g.fillStyle='#17303a';g.fillRect(11,13,5,1);}
  TILES.push(c);}
{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=seeded(4242);g.fillStyle='#0a161b';g.fillRect(0,0,32,32);for(let i=0;i<9;i++){g.fillStyle='#12262e';g.fillRect(r()*26|0,r()*32|0,3+(r()*4|0),1);}TILES.push(c);}
const B=1120;
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}

/* tiny digit font */
const GLY={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','k':'101101110101101','m':'101111111101101','b':'100100111101111','t':'111010010010010','q':'111101111001001','.':'000000000000010'};
const DIG=['#ffffff','#f4b740','#ff6a55'].map(col=>{const o={};for(const ch in GLY){const c=document.createElement('canvas');c.width=5;c.height=7;const g=c.getContext('2d');
  for(let pass=0;pass<2;pass++){g.fillStyle=pass?col:K;for(let i=0;i<15;i++)if(GLY[ch][i]==='1'){if(pass)g.fillRect(i%3+1,(i/3|0)+1,1,1);else g.fillRect(i%3,i/3|0,3,3);}}o[ch]=c;}return o;});
function drawNum(str,x,y,ci){x=Math.round(x-str.length*2)-1;y=Math.round(y)-1;for(let i=0;i<str.length;i++){const c=DIG[ci][str[i]];if(c)ctx.drawImage(c,x+i*4,y);}}
