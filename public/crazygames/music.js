'use strict';
/* MUSIC: a small generated soundtrack, no audio files.
   MUSIC.start(audioContext) once after the first click; then setMode('camp' | 'run' | 'boss' | 'off'),
   setIntensity(0..1) as a run gets deeper, setVolume(0..1), and duck(true/false) for pauses and ads. */
const MUSIC=(()=>{
  let ac=null,out=null,filt=null,mode='off',want='off',inten=0,vol=.6,ducked=false,nextT=0,step=0,timer=0,noiseBuf=null;
  const BPM={camp:66,run:88,boss:112},midi=n=>440*Math.pow(2,(n-69)/12);
  // chords as scale roots (D minor): four bars, two steps of harmony each
  const PROG={camp:[[50,57,62,65],[46,53,58,62],[53,57,60,65],[48,55,60,64]],
              run:[[50,57,62,65],[46,53,58,62],[41,53,57,60],[48,55,60,64]],
              boss:[[50,57,62,65],[50,56,62,65],[43,55,58,62],[45,57,61,64]]};
  const ARP=[0,2,1,3,2,1,3,2];
  function env(g,t,a,peak,d){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  function voice(type,f,t,a,peak,d,dest,det){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(det)o.detune.setValueAtTime(det,t);env(g,t,a,peak,d);o.connect(g);g.connect(dest||filt);o.start(t);o.stop(t+a+d+.05);}
  function noise(t,peak,d,hp){const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=noiseBuf;f.type='highpass';f.frequency.value=hp;env(g,t,.002,peak,d);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+d+.05);}
  function kick(t,peak){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(38,t+.14);env(g,t,.003,peak,.22);o.connect(g);g.connect(out);o.start(t);o.stop(t+.3);}
  function schedule(){
    if(!ac||mode==='off')return;const spb=60/BPM[mode]/2; // eighth notes
    while(nextT<ac.currentTime+.25){
      const t=nextT,bar=(step>>3)%4,s=step&7,ch=PROG[mode][bar],k=mode==='camp'?0:inten;
      if(s===0){ // pad: the whole chord, slow swell
        for(let i=0;i<ch.length;i++){voice('triangle',midi(ch[i]),t,spb*2,.045,spb*7,filt,i%2?6:-6);}
        voice('sine',midi(ch[0]-12),t,.02,.12,spb*6,out);}
      if(mode!=='camp'||s%2===0){ // plucked arpeggio; busier as the run deepens
        const play=mode==='boss'||s%2===0||k>.45;if(play){const n=ch[ARP[(s+bar)%8]%ch.length]+12+(k>.7&&s===6?12:0);voice('square',midi(n),t,.004,.028+.02*k,spb*.9,filt);}}
      if(mode!=='camp'){
        if(s===4||(k>.5&&s===2)||(mode==='boss'&&s%2===0))voice('sawtooth',midi(ch[0]-12),t,.005,.05+.03*k,spb*.8,filt);
        if(k>.2||mode==='boss'){if(s===0||(s===4&&k>.6)||(mode==='boss'&&s===4))kick(t,.22+.1*k);if(s===2||s===6)noise(t,.035+.03*k,.07,5000);}
        if((k>.55||mode==='boss')&&s%2===1)noise(t,.014,.03,8000);}
      nextT+=spb;step++;
      if(want!==mode&&(step&7)===0){mode=want;if(mode==='off')return;}
    }
  }
  function level(){if(out)out.gain.setTargetAtTime((ducked?.25:1)*vol*.55,ac.currentTime,.15);}
  return{
    start(ctx){if(ac||!ctx)return;ac=ctx;out=ac.createGain();out.gain.value=0;out.connect(ac.destination);filt=ac.createBiquadFilter();filt.type='lowpass';filt.frequency.value=1400;filt.Q.value=.6;filt.connect(out);
      const n=ac.sampleRate*.5|0;noiseBuf=ac.createBuffer(1,n,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      level();timer=setInterval(schedule,60);},
    setMode(m){if(!PROG[m]&&m!=='off')return;want=m;if(!ac)return;if(mode==='off'&&m!=='off'){mode=m;nextT=ac.currentTime+.08;step=0;}
      if(filt)filt.frequency.setTargetAtTime(m==='boss'?2600:m==='run'?1500+900*inten:1100,ac.currentTime,.6);},
    setIntensity(v){inten=Math.max(0,Math.min(1,v));if(filt&&mode==='run')filt.frequency.setTargetAtTime(1500+900*inten,ac.currentTime,1);},
    setVolume(v){vol=Math.max(0,Math.min(1,v));if(ac)level();},
    duck(v){ducked=!!v;if(ac)level();},
    get mode(){return want;}
  };
})();
window.MUSIC=MUSIC;
