/* content_art.js: placeholder sprites and the small set of world-space drawing helpers used by content.js.
   Loaded after art.js. Everything here is listed in ART_TODO.md for the graphics pass.
   All c* helpers take WORLD units; content.js draws only through them. */
const CSP={
  beacon:[
    spr(["..kkkkk..",".kdddddk.",".kkdddkk.","...ksk...","...ksk...","...kSk...","...ksk...","...ksk...","..kkskk..",".ksssssk.","kssSsssSk","kkkkkkkkk"],{d:'#3a4a52',s:'#62756c',S:'#8aa0aa'}),
    spr(["....y....","...yYy...","..yYWYy..","..oyYyo..",".kdooodk.",".kkdddkk.","...ksk...","...ksk...","...kSk...","...ksk...","...ksk...","..kkskk..",".ksssssk.","kssSsssSk","kkkkkkkkk"],{d:'#3a4a52',s:'#62756c',S:'#8aa0aa',y:'#f4b740',Y:'#fff3c4',W:'#ffffff',o:'#e2553e'})],
  shrine:[{p:'#4a3a6a',P:'#6a5fb5',e:'#2a2230',E:'#2a2230'},{p:'#6a4fb5',P:'#b79cff',e:'#ff5a7a',E:'#fff3c4'}].map(pal=>
    spr(["....k....","...kpk...","..kpPpk..","..kpppk..",".kppeppk.",".kpeEepk.",".kppeppk.","..kpppk..","..kpppk..",".kkpppkk.","kpppppppk","kkkkkkkkk"],pal)),
  lair:spr(["k........","kkkkkkkk.","krrrrrrk.","krwwwwrk.","krwkwkrk.","krwwwwrk.","krrwwrrk.","krrrrrk..","krrkrk...","kkk.k....","k........","k........","kk......."],{r:'#a8321e',w:'#e8e0c8'}),
  vault:spr(["..kkkkkkkk..",".kssssssssk.","kssSSSSSSssk","kssSkkkkSssk","kssSkyykSssk","kssSkyykSssk","kssSkkkkSssk","kssSSSSSSssk","kssssssssssk","kkkkkkkkkkkk"],{s:'#44544e',S:'#62756c',y:'#f4b740'}),
  stone:spr(["..kkk..",".kssSk.","kssgsSk","ksgsgsk","kssgssk","ksssssk","ksssssk","kkkkkkk"],{s:'#44544e',S:'#62756c',g:'#63d6c1'}),
  light:[{L:'#2a3a40',W:'#3a4a52',w:'#6a7a74',r:'#5a3a36',d:'#12222a'},{L:'#f4b740',W:'#ffffff',w:'#d4e3cf',r:'#a8321e',d:'#fff3c4'}].map(pal=>
    spr(["....kkk....","...kLLLk...","..kLLWLLk..","..kLLLLLk..","..kkkkkkk..","...kwwwk...","...kwwwk...","...krrrk...","...krrrk...","..kwwwwwk..","..kwwwwwk..","..krrrrrk..","..krrrrrk..","..kwwwwwk..",".kwwwwwwwk.",".kwwwkwwwk.",".kwwkdkwwk.",".kwwkdkwwk.","kkkkkkkkkkk"],pal)),
  seal:spr(["..kkk..",".kyyyk.","kyykyyk","kykkkyk","kyykyyk",".kyyyk.","..kkk.."],{y:'#f4b740'}),
  widow:[
    spr(["k..k......k..k",".k..k....k..k.","..k..kkkk..k..","...kkggggkk...","kkkkgGggGgkkkk","...kgrggrgk...","..kkggggggkk..",".k.kgGmmGgk.k.","k..kggggggk..k","...kkggggkk...","..k..kkkk..k..",".k..........k."],{g:'#6a7a3a',G:'#a8b86a',r:'#ff5a4a',m:'#2a1a12'}),
    spr([".k..k....k..k.","k..k......k..k","..k..kkkk..k..","...kkggggkk...",".kkkgGggGgkkk.","k..kgrggrgk..k","..kkggggggkk..","k..kgGmmGgk..k",".k.kggggggk.k.","...kkggggkk...",".k...kkkk...k.","k............k"],{g:'#6a7a3a',G:'#a8b86a',r:'#ff5a4a',m:'#2a1a12'})],
  tallow:[spr(["......yy......",".....yYYy.....",".....oYYo.....","......kk......","....kkwwkk....","...kwwwwwwk...","..kwwWwwwwwk..","..kwewwwwewk..",".kwwwwwwwwwwk.",".kwwwmmmmwwwk.","kwwWwwwwwwwwwk","kwwwwwwwwwwWwk","kwwwwwwwwwwwwk",".kwwkwwwwkwwk.","..kk.kkkk.kk.."],{w:'#e8dcb0',W:'#fff3c4',e:'#2a1a12',m:'#7a3a1e',y:'#f4b740',Y:'#fff3c4',o:'#e2553e'})],
  heron:[spr(["....kkk.....","...kwwwkkk..","...kwewyyyk.","...kwwwkkk..","....kwk.....","....kwk.....","...kkwkk....","..kwwwwwk...",".kwwwWwwwk..",".kwwWWwwwk..",".kwwwwwwk...","..kkwwkk....","...k..k.....","...k..k.....","...k..k.....","..kk.kk....."],{w:'#9ab0c8',W:'#d4e3f0',e:'#e2553e',y:'#f4b740'})],
  bell:[spr(["....kkkkkk....","...kbbbbbbk...","..kbbBBbbbbk..",".kbbkkkkkkbbk.",".kbkggggggkbk.",".kbkgeggegkbk.",".kbkggggggkbk.",".kbbkkkkkkbbk.","kbbbbbbbbbbbbk","kbBbbbbbbbbBbk","kkkkkkkkkkkkkk","..kddk..kddk..","..kddk..kddk..","..kkk....kkk.."],{b:'#8a6a3a',B:'#d0a85a',g:'#12303a',e:'#63d6c1',d:'#3a4a52'})],
  keeper:[["..kb..bk..","..kk..kk.."],[".kb....bk.",".kk....kk."]].map(legs=>
    spr(["...kkkk...","..kccccK..",".kccccccK.",".kcffffcK.",".kcfefefK.",".kcffffcK.","..kccccKky",".kccccccKl",".kccccccKl",".kccccccK."].concat(legs),{c:'#2a2a3a',K:'#15151f',f:'#0a0f0e',e:'#fff3c4',b:'#15151f',l:'#3a4a52',y:'#63d6c1'})),
  champ:[spr(["k........k","kk.kkkk.kk",".kkrrrrkk.",".krrrrrrk.",".krwrrwrk.",".krrrrrrk.",".krrmmrrk.","..krrrrk..","..krkkrk..","..kk..kk.."],{r:'#a8321e',w:'#fff3c4',m:'#2a1a12'})],
  mound:spr(["..kkkk..",".kddDdk.","kdDddddk","kkkkkkkk"],{d:'#3a2a22',D:'#5a4632'}),
};
/* relic icons: a gold-rimmed 7x7 token with a 3x3 mark */
function relI(pat,col){const rows=["..kkk..",".kgggk.","kg"+pat.slice(0,3)+"gk","kg"+pat.slice(3,6)+"gk","kg"+pat.slice(6,9)+"gk",".kgggk.","..kkk.."].map(r=>r.replace(/x/g,'c').replace(/o/g,'d'));return spr(rows,{g:'#f4b740',c:col,d:'#1a1204'});}
const CRI={
  twin:relI('xoxxoxxox','#ffb07a'),bell:relI('oxoxxxxox','#7fd6e8'),lens:relI('xoxoxoxox','#ffffff'),cold:relI('oxoxxxoxo','#9ab0ff'),
  iron:relI('xoxxxxoxo','#e2553e'),miser:relI('xxxoxooxo','#fff3c4'),still:relI('oooxxxooo','#63d6c1'),spurs:relI('xooxxooxx','#c9743a'),
  glass:relI('oxoxoxoxo','#b6fff0'),flame:relI('oxoxxxxxx','#ff7aa8'),thorn:relI('xoxoxoxxx','#6fae4c'),thread:relI('xoooxooox','#b79cff'),
  close:relI('oooxxxxxx','#f4b740'),lone:relI('oxooxooxo','#ffffff'),trail:relI('xxooxxoox','#e2553e'),ledger:relI('xxxxooxxx','#3fb8a4'),
};

/* ---- world-space helpers (the graphics pass only needs to re-implement these) ---- */
function cViewW(){return W/2;}                 /* half the visible width in world units */
function cViewH(){return H/2;}
function cSpr(s,x,y,flip,sc,al){if(al!==undefined)ctx.globalAlpha=al;ds(s,x,y,flip,false,sc);if(al!==undefined)ctx.globalAlpha=1;}
function cRing(x,y,r,col,al,dash,ph){ctx.globalAlpha=al;ctx.fillStyle=col;ring(x,y,r,r>12?2:1,dash||0,ph||0);ctx.globalAlpha=1;}
function cDisc(x,y,r,col,al){ctx.globalAlpha=al;ctx.fillStyle=col;disc(x,y,r);ctx.globalAlpha=1;}
/* a ring with one open arc (centre angle ga, half width gw) */
function cArc(x,y,r,col,al,ga,gw){ctx.globalAlpha=al;ctx.fillStyle=col;const n=Math.max(12,Math.ceil(r*TAU/5));ctx.beginPath();
  for(let i=0;i<n;i++){const a=i/n*TAU;let da=a-ga;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<gw)continue;ctx.rect(Math.round(x+Math.cos(a)*r)-1,Math.round(y+Math.sin(a)*r)-1,3,3);}
  ctx.fill();ctx.globalAlpha=1;}
/* a straight beam from x,y along the unit vector dx,dy; th = thickness, step = spacing of its dots */
function cBeam(x,y,dx,dy,from,len,th,col,al,step){ctx.globalAlpha=al;ctx.fillStyle=col;const h=th>>1;ctx.beginPath();for(let q=from;q<len;q+=step)ctx.rect(Math.round(x+dx*q)-h,Math.round(y+dy*q)-h,th,th);ctx.fill();ctx.globalAlpha=1;}
function cBar(x,y,w,f,col){x=Math.round(x);y=Math.round(y);ctx.fillStyle=K;ctx.fillRect(x-1,y-1,w+2,4);ctx.fillStyle=col;ctx.fillRect(x,y,Math.round(w*clamp(f,0,1)),2);}
function cNum(str,x,y,ci){drawNum(str,x,y,ci||0);}
function cMark(x,y,col){x=Math.round(x);y=Math.round(y);ctx.fillStyle=K;ctx.fillRect(x-1,y-1,5,5);ctx.fillStyle=col;ctx.fillRect(x,y,3,3);}
