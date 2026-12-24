// The sounds are synthesized once into short stereo samples and reused in play.
function synthSample(kind,rate=48000){
  const duration={arc:.56,drone:.45,blast:2.35,step:.22,alert:.9,stalkerFire:.6,magOut:.14,magIn:.28,scatter:.5}[kind];
  const n=Math.ceil(rate*duration),channels=[new Float32Array(n),new Float32Array(n)];
  const {sin,exp,tanh,PI}=Math,tau=PI*2;
  let seed=8071;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
  const fade=(x,limit)=>Math.min(1,Math.max(0,x/limit));
  // Integrated exponential glide: phase is continuous even through a fast sweep.
  function sweep(low,high,length){
    const k=Math.log(high/low)/length;
    const end=(high-low)/k;
    return t=>tau*(t<length?low*Math.expm1(k*t)/k:end+(t-length)*high);
  }
  const rise=sweep(52,2360,.142),air=sweep(107,3870,.125),sub=sweep(43,102,.15);
  const enemy=sweep(960,95,.177),boom=sweep(118,37,.195);
  const stepSweep=sweep(92,34,.11),alertSweep=sweep(700,1500,.14),alert2=sweep(820,1700,.13),fireSweep=sweep(140,30,.4);
  for(let ch=0;ch<2;ch++){
    const buf=channels[ch],sign=ch?1:-1;
    let lo=0,body=0,edge=0,click=0,drift=0;
    const a=Math.round(rate*(.073+sign*.009)),b=Math.round(rate*(.146-sign*.017));
    for(let i=0;i<n;i++){
      const t=i/rate,white=noise(),dt=48000/rate;
      lo+=(white-lo)*.012*dt;body+=(white-body)*.052*dt;edge+=(white-edge)*.43*dt;
      let sample;
      if(kind==='arc'){
        const f=rise(t),bass=sub(t),s=air(t)*(1+sign*.004);
        // The sub and its second harmonic stay underneath the climbing FM voice.
        const kick=(1.03*sin(bass)+.32*sin(2*bass))*exp(-t*12)*(1-fade(t-.108,.06));
        const glide=sin(f+.57*sin(2.01*f)*exp(-t*15))+.24*sin(2*f+.4);
        const envelope=(1-fade(t-.108,.058))*(.78-.45*fade(t,.12));
        const laser=glide*envelope+.19*sin(s)*exp(-t*8)*(1-fade(t-.10,.048));
        const snap=(edge*.48+body*1.15)*exp(-t*92);
        sample=.77*tanh(1.38*(kick+laser+snap))+.054*sin(s*.5)*exp(-t*9);
      }else if(kind==='drone'){
        const p=enemy(t);
        sample=.41*exp(-t*14)*(sin(p+1.18*sin(p*1.49))+.31*sin(p*.503)+edge*.27);
      }else if(kind==='blast'){
        // Breakup, deep impact, a second pressure pulse and a stereo debris tail.
        const p=boom(t),q=Math.max(0,t-.077);
        drift+=(lo-drift)*.004*dt;
        const impact=(sin(p)+.21*sin(2*p)+.18*sin(p*3))*exp(-t*5.9);
        const roll=(lo-drift)*6.5*(.8+.21*sin(31*t)+.13*sin(49*t))*exp(-t*2.2);
        const rumble=sin(tau*(44*q+3.4*(1-exp(-14*q))))*fade(q,.012)*exp(-q*3.3);
        const crack=(body*2.7+edge*.75)*exp(-t*10)+edge*1.4*exp(-t*97);
        if(noise()>.9993)click=.43;
        click*=exp(-dt*.008);
        sample=.88*tanh(impact+roll+.42*rumble+crack+click*(white-edge)*exp(-t*1.9));
      }else if(kind==='step'){
        // Heavy industrial stomp: a low thud with a metallic clank that drops in pitch.
        const p=stepSweep(t);
        const thud=(sin(p)+.4*sin(2*p))*exp(-t*10);
        const clank=(sin(tau*(2300*exp(-t*22)+90)*t)*.16+edge*.3)*exp(-t*26);
        sample=.82*tanh(thud*1.15)+clank;
      }else if(kind==='alert'){
        // Robotic double-chirp with a low attention thump.
        let blip=0;
        if(t<.16)blip=Math.sin(alertSweep(t))*(.5+.5*Math.sign(Math.sin(60*t)))*exp(-t*7);
        if(t>.17&&t<.34)blip=Math.sin(alert2(t-.17))*exp(-(t-.17)*7);
        const thump=Math.sin(sweep(80,40,.05)(Math.min(t,.05)))*exp(-t*40);
        sample=.55*(blip+thump);
      }else if(kind==='magOut'){
        // Magazine release: a crisp tick with a short high-pitched metal clink.
        sample=tanh(edge*.55*exp(-t*130)+Math.sin(tau*(2600*exp(-t*55)+900)*t)*.22*exp(-t*30))*.9;
      }else if(kind==='magIn'){
        // Magazine seating: a low thunk with a firm clack.
        const th=Math.sin(sweep(230,88,.06)(Math.min(t,.06)))*exp(-t*28);
        sample=tanh(th+.45*edge*exp(-t*95)+Math.sin(tau*1500*t)*.12*exp(-t*40))*.85;
      }else if(kind==='scatter'){
        // Scattergun: a sharp short blast — low punch plus a noisy crack.
        const p=sweep(170,62,.07)(Math.min(t,.07));
        sample=Math.tanh(Math.sin(p)*.9*exp(-t*18)+.3*Math.sin(2*p)*exp(-t*22)+(body*3+edge*1.7)*exp(-t*34))*.9;
      }else{
        // Stalker discharge: deep charging boom with a noisy crack.
        const p=fireSweep(t);
        sample=Math.tanh(.95*(Math.sin(p)*.95*exp(-t*4)+.3*Math.sin(2*p)*exp(-t*6)+(body*2.4+edge)*exp(-t*13)));
      }
      const echo=(i>a?buf[i-a]*.13:0)+(i>b?buf[i-b]*.09:0);
      buf[i]=(sample*fade(t,.0016)+echo)*fade(duration-t,.065);
    }
  }
  return channels;
}

function createSoundscape(ctx){
  const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-9;limiter.knee.value=7;limiter.ratio.value=6;
  limiter.attack.value=.003;limiter.release.value=.16;
  limiter.connect(master).connect(ctx.destination);
  const samples={};
  for(const kind of ['arc','drone','blast','step','alert','stalkerFire','magOut','magIn','scatter']){
    const data=synthSample(kind),buffer=ctx.createBuffer(2,data[0].length,48000);
    data.forEach((channel,i)=>buffer.copyToChannel(channel,i));samples[kind]=buffer;
  }
  const auditions=new Set();
  function play(kind,point=null,delay=0,preview=false){
    const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=samples[kind];
    src.playbackRate.value=preview?1:1+(Math.random()-.5)*.085;
    const distance=point?C.position.distanceTo(point):0;
    const base={blast:1.12,drone:.65,arc:.6,step:.5,alert:.5,stalkerFire:.95,magOut:.5,magIn:.55,scatter:1.05};
    gain.gain.value=base[kind]/(1+distance*.021);
    src.connect(gain);
    if(point){
      const pan=ctx.createStereoPanner();
      pan.pan.value=point.clone().sub(C.position).normalize().applyQuaternion(C.quaternion.clone().invert()).x*.84;
      gain.connect(pan).connect(limiter);
    }else gain.connect(limiter);
    if(preview){auditions.add(src);src.onended=()=>auditions.delete(src)}
    src.start(ctx.currentTime+delay);
  }
  function cancelPreview(){for(const src of auditions)src.stop();auditions.clear()}
  function preview(){
    cancelPreview();
    for(const t of [0,.68,.785,.89])play('arc',null,t,true);
    play('blast',null,1.14,true);
  }
  function volume(value){master.gain.setTargetAtTime(value,ctx.currentTime,.015)}
  master.gain.value=0;
  return {play,volume,preview,cancelPreview,input:limiter};
}
