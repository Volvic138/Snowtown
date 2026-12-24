// Skyline: a roof above the civic district at blue hour.
function buildRoof({paint,panel,halo,mesh,stencil,pipe,material,hazard,contact,floor}){
  const pi=Math.PI, tau=2*pi, trim=0x222b36, grey=0x718094, yellow=0xe4a526;
  const steel=material(2,2,1,0x8e9caa,.52), concrete=material(1,2,1,0xd0c8ba);
  const glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)});
  const amber=glow(4,1.9,.063),red=glow(8,.012,.005),cool=glow(1.5,2.9,4.1);
  const slab=(x,y,z,w,h,d,mat)=>{
    const m=box(x,y,z,w,h,d,trim);m.material=mat;m.castShadow=!mat.isMeshBasicMaterial;return m;
  };
  let seed=901;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  floor.material.normalScale.set(.37,.37);floor.material.roughness=.53;
  // Floor markings meet the edge lights at the same radius.
  const marking=paint(1536,1536,(g,w,h)=>{
    g.translate(w/2,h/2);g.strokeStyle='#f9bb31';g.lineWidth=18;
    for(let r of [710,680]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
    g.strokeStyle='#d0d2c2';g.lineWidth=9;g.setLineDash([24,18]);g.beginPath();g.arc(0,0,584,0,tau);g.stroke();
    g.fillStyle='#d3d1ba';for(let x of [-250,132])g.fillRect(x,-320,118,640);g.fillRect(-156,-62,315,124);
    g.font='bold 86px Arial';g.textAlign='center';g.fillText('09',0,480);
    for(let i=0;i<65000;i++)g.clearRect(random()*w-768,random()*h-768,random()*6,random()*3);
  });
  const sign=panel(S,0,.018,2,16,16,marking);sign.rotation.x=-pi/2;sign.material.opacity=.76;
  for(let i=0;i<76;i++){
    const a=i*tau/76,x=Math.sin(a)*7.83,z=2+Math.cos(a)*7.83;
    box(x,.019,z,.48,.036,.155,trim).rotation.y=a;
    slab(x,.044,z,.36,.018,.095,amber).rotation.y=a;
    if(i%2===0)halo(S,x,.067,z,.76,0xffad18);
  }
  for(let n=-5;n<=5;n++){
    box(n*4,.003,0,.019,.005,44,trim);box(0,.003,n*4,44,.005,.019,trim);
  }
  for(let s of [-1,1]){
    for(let z of [-14,15]){
      box(s*3,.011,z,.1,.013,10,yellow);
      for(let i=-4;i<=4;i+=2)slab(s*3.22,.036,z+i,.072,.041,.47,amber);
    }
    for(let k=0;k<2;k++){
      const p=(a,b,y,w,h,d,c)=>box(k?b:a,y,k?a:b,k?d:w,h,k?w:d,c);
      // A low parapet keeps the view open. Only the player is contained above it.
      solid(k?21.8*s:0,.22,k?0:21.8*s,k?.4:44,.44,k?44:.4,grey).material=concrete;
      p(0,21.83*s,.48,44,.09,.42,trim);
      for(let y of [.74,1.11])p(0,21.66*s,y,44,.05,.05,grey);
      for(let a=-21;a<=21;a+=3){
        p(a,21.66*s,.77,.072,.75,.072,trim);
        if(a%6===0){
          const x=k?21.66*s:a,z=k?a:21.66*s;
          slab(x,1.18,z,.14,.125,.14,red);halo(S,x,1.22,z,1.32,0xff270c);
        }
      }
    }
  }
  // Buildings use emissive facade atlases rather than individual light objects.
  function facade(index){
    const tex=paint(768,1024,(g,w,h)=>{
      g.fillStyle=['#263141','#353c46','#3e3d40','#444753','#303645'][index];g.fillRect(0,0,w,h);
      const step=index%2?48:64;
      for(let y=0;y<1024;y+=64){
        const dark=random()<.18;
        g.fillStyle='#0f151e';g.fillRect(0,y,w,4);g.fillStyle='#7c706b';g.fillRect(0,y+5,w,2);
        for(let x=0;x<w;x+=step){
          const on=!dark&&random()>.45;
          const l=on?['#ffce85','#ffc782','#e5d5b4','#f2a459','#94c9e1'][Math.floor(random()*5)]:'#263444';
          g.fillStyle='#131927';g.fillRect(x+3,y+12,step-6,44);
          g.fillStyle=l;g.globalAlpha=on?.48+random()*.52:.78;g.fillRect(x+6,y+15,step-12,36);
          g.globalAlpha=1;g.fillStyle='#20212b';g.fillRect(x+step/2,y+13,2,40);
          g.fillStyle='#090f1b99';g.fillRect(x+5,y+15,step-10,Math.floor(random()*23));
          if(random()>.55)g.fillRect(x+9,y+42,step*.42,9);
        }
      }
    });
    return new T.MeshBasicMaterial({map:tex,color:new T.Color(1.45,1.34,1.24)});
  }
  const faces=Array.from({length:5},(_,i)=>facade(i));
  function building(x,z,w,d,top){
    const h=top+28,skin=faces[Math.floor(random()*faces.length)];
    slab(x,top-h/2,z,w,h,d,skin);
    box(x,top,z,w+.36,.41,d+.36,0x303444).castShadow=false;
    box(x,top+.64,z,w*.6,1.26,d*.55,0x373e48).castShadow=false;
    for(let side of [-1,1]){
      for(let a of [-1,1])box(x+side*w*.49,top-h/2,z+a*d*.5,.31,h,.32,0x48515c).castShadow=false;
      if(top>3){
        box(x,top-.51,z+side*d*.502,w,.14,.21,0xded6b5).castShadow=false;
        for(let a of [-.25,0,.25])box(x+a*w,top+.96,z+side*d*.28,.97,1.9,.88,0x48515c).castShadow=false;
      }
    }
    if(random()>.48){
      const height=2+random()*5;
      box(x,top+height/2,z,.09,height,.09,trim);
      slab(x,top+height,z,.14,.17,.14,red);halo(S,x,top+height,z,1.7,0xff2512);
    }
  }
  for(let s of [-1,1])for(let i=-3;i<=3;i++){
    const x=15*i;
    building(x,76*s,14,12,random()*12-3);
    building(74*s,x,12,14,random()*21-4);
    if(s>0||i<-2||i>0)building(x,53*s,13,13,random()*14-5);
    building(48*s,x,13,12,random()*16-3);
  }
  for(let s of [-1,1]){
    building(s*32,-12,12,15,9+random()*5);building(s*33,17,15,16,6);
    building(s*25,-36,12,10,4);building(s*12,34,15,14,11);
  }
  for(let i=-6;i<=6;i++)building(11*i,-96,9,10,3+random()*12);
  for(let j=0;j<4;j++)building(-4+j*7,-46,6.8,8,2+random()*4);
  const trees=new T.IcosahedronGeometry(1,1),leaves=new T.MeshStandardMaterial({color:0x304e36,roughness:1});
  for(let x=-28;x<=5;x+=3)for(let z=-26;z>=-62;z-=4){
    if(x>-20&&x<-12)continue;
    const tree=mesh(S,trees,leaves,x+random(),-22,z+random(),2,2+random()*2.8,2);
    tree.castShadow=false;
  }
  // Illuminated central avenue and stone spire on the skyline.
  box(0,-26,0,170,1,170,0x10191d);
  for(let x of [-22,-18,-14,-10,-6,-2,2,6,10,14,18,22]){
    slab(x,-25.25,-52,.053,.06,55,amber);
    for(let z=-26;z>-76;z-=3){
      slab(x,-24.8,z,.21,.28,.21,amber);
      if(random()>.56)slab(x+1,-25,z,.14,.06,.41,random()>.5?red:cool);
    }
  }
  const stone=new T.MeshStandardMaterial({color:0xf5d9b3,emissive:0xffda93,emissiveIntensity:.84,flatShading:true});
  const monument=mesh(S,new T.CylinderGeometry(1.68,3.26,49,4),stone,-29,.5,-61,1,1,1);
  monument.rotation.y=.48;
  mesh(S,new T.ConeGeometry(1.68,3.5,4),stone,-29,26.75,-61,1,1,1).rotation.y=.48;
  halo(S,-29,11,-61,16,0xffad53);
  for(let i=0;i<4;i++){
    const a=pi*.25+.48+i*pi*.5;
    box(-29+1.22*Math.sin(a),24.5,-61+1.22*Math.cos(a),.42,.33,.08,trim).rotation.y=a;
  }
  const beaconLights=[];
  function beacon(x,y,z,size){
    pipe(S,x,y-.16,z,.19,.25,trim);slab(x,y,z,.21,.25,.21,red);
    const aura=halo(S,x,y+.11,z,size*1.65,0xff0a08);aura.material=aura.material.clone();
    aura.material.color.setRGB(3.6,.018,.006);
    const streak=halo(S,x,y+.11,z,size,0xff2710);streak.scale.set(size*2.65,size*.064,1);
    streak.material=aura.material;
    beaconLights.push(aura.material);
  }
  function mast(x,z,h){
    const r=.67;
    for(let a of [-1,1])for(let b of [-1,1])pipe(S,x+a*r,h/2,z+b*r,.06,h,grey);
    for(let i=0;i<h/2;i++)for(let a of [-1,1]){
      box(x,i*2+1,z+a*r,.07,2.42,.07,grey).rotation.z=(-1)**i*.59;
      box(x+a*r,i*2+1,z,.07,2.42,.07,grey).rotation.x=(-1)**i*.59;
      box(x,i*2,z,1.5,.09,1.5,trim);
    }
    box(x,h,z,2,.16,2,trim);pipe(S,x,h+1.2,z,.055,2.4,grey);
    for(let y of [h*.5,h]){
      box(x,y,z,2.96,.13,2.96,trim);
      for(let a of [-1,1]){
        for(let k=-1;k<=1;k++)pipe(S,x+k*1.39,y+.47,z+a*1.39,.032,.94,grey);
        box(x,y+.96,z+a*1.39,2.85,.048,.045,grey);
        box(x+a*1.39,y+.96,z,.045,.048,2.85,grey);
      }
    }
    for(let s of [-1,1])box(x+s*.82,h-1,z,.37,2,.31,0xd4d4d0);
    beacon(x,h+2.43,z,6);beacon(x,h,z,4);
  }
  mast(3,-19,10);mast(-18,1,12);mast(17,18,10);
  const light=new T.PointLight(0xff1b0a,21,9);light.position.set(3,10.6,-17.8);S.add(light);
  const fill=new T.PointLight(0x84d4ff,35,15);fill.position.set(-6,5,10);S.add(fill);
  const rim=new T.PointLight(0xff4125,31,12);rim.position.set(9,3.6,10);S.add(rim);
  const wall=material(1,1,1,0x9ca8b4),stripe=stencil('R – 09');
  function unit(x,z,w,d,h){
    solid(x,h/2,z,w,h,d,grey).material=wall;contact(x,z,w+.3,d+.2);
    slab(x,h,z,w+.19,.14,d+.18,steel);
    for(let s of [-1,1]){
      slab(x+s*w*.5,h*.83,z,.055,.28,d,steel);
      box(x,h*.8,z+s*d/2,w,.23,.065,yellow);
      for(let a of [-1,1])box(x+a*w*.49,h/2,z+s*d/2,.095,h,.105,trim);
      const rot=s<0?pi:0;
      panel(S,x-s*w*.23,h*.55,z+s*(d/2+.04),w*.35,.39,stripe,rot);
      slab(x+s*w*.22,h*.44,z+s*(d/2+.02),w*.39,h*.53,.08,steel);
      for(let i=0;i<9;i++)box(x+s*w*.22,h*(.22+i*.053),z+s*(d/2+.074),w*.36,h*.023,.068,trim);
      panel(S,x,h*.105,z+s*(d/2+.045),w*.89,.12,hazard,rot);
      slab(x-s*w*.29,h*.84,z+s*(d/2+.075),.5,.065,.06,cool);
      halo(S,x-s*w*.29,h*.84,z+s*(d/2+.125),1.1,0x64ebff);
    }
    for(const a of [-1,1]){
      pipe(S,x+a*w*.23,h+.14,z,Math.min(w*.19,d*.39),.16,trim);
      for(let j=0;j<6;j++)box(x+a*w*.23,h+.24,z,Math.min(w*.37,d*.78),.026,.065,grey).rotation.y=j*pi/6;
    }
  }
  for(const args of [[-11,10,5,3,2.5],[12,7,6,4,3.25],[-12,-3,5,4,2],[12,-10,6,4,2],[-5,-13,5,3,1.65],[3, -16,4,2,1.44],[-14,18,6,3,2],[16,16,5,3,1.8]])unit(...args);
  // Utility penthouse and blue-banded cylindrical tanks flank the pad.
  for(let s of [-1,1]){
    const x=s*18,z=s*9;
    solid(x,2.44,-z,5,4.88,6,grey).material=concrete;
    slab(x,4.96,-z,5.4,.28,6.35,steel);
    for(let side of [-1,1]){
      box(x,2.93,-z+3*side,5,.32,.04,0x983126);
      slab(x,1.5,-z+3.05*side,1.85,3,.12,steel);
      slab(x,3.22,-z+3.13*side,1.93,.13,.18,cool);
      panel(S,x,1.61,-z+3.16*side,1.25,.4,stencil('09'),side<0?pi:0);
    }
    beacon(x,5.23,-z,3.5);
    const tx=s*17.6,tz=s>0?-1:-16;
    pipe(S,tx,2.35,tz,2.18,4.7,0xe1dcd1);
    pipe(S,tx,3.27,tz,2.2,.72,0x2663a2);
    for(let y of [.22,2.5,4.7])pipe(S,tx,y,tz,2.23,.115,trim);
    pipe(S,tx,4.81,tz,.7,.27,grey);
    walls.push(new T.Box3(V(tx-1.96,0,tz-1.96),V(tx+1.96,4.8,tz+1.96)));
    beacon(tx,5.12,tz,3.6);
  }
  return now=>{
    const pulse=.58+.42*Math.pow(.5+.5*Math.sin(now*.004),5);
    for(const mat of beaconLights)mat.opacity=pulse;
    light.intensity=58*pulse;
  };
}
