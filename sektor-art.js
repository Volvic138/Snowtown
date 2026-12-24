function buildYard(){
  const pi=Math.PI, steel=0x43494a, trim=0x202629, zinc=0x959892, ochre=0xe39930;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.position.set(23.4,25.3,-55);
  sun.color.set(0xffc083);sun.intensity=5.6;
  sun.shadow.camera.far=110;sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.025;
  sun.shadow.bias=-.00017;
  const ambient=S.children.find(o=>o.isHemisphereLight);
  ambient.color.set(0xb0ceef);ambient.groundColor.set(0x675951);ambient.intensity=.66;
  S.fog=new T.FogExp2(0x9daeb9,.015);
  if(roof){
    sun.position.set(36,18,-53);sun.color.set(0xff9a63);sun.intensity=1.9;
    ambient.color.set(0xbad7ed);ambient.intensity=1.22;
    S.fog=new T.FogExp2(0x35435c,.0068);
  }
  function paint(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const sky=new Image();
  sky.onload=()=>{
    const map=paint(1024,512,(g,w,h)=>{if(roof)g.filter='brightness(77%)';g.drawImage(sky,0,0,w,h)});
    map.mapping=T.EquirectangularReflectionMapping;S.environment=map;
  };
  sky.src=roof?duskSky:photos.sky;
  const loader=new T.TextureLoader(), maps={};
  function tex(id,u,v){
    const key=[id,u,v].join('/');if(maps[key])return maps[key];
    const t=loader.load(photos[id]);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.repeat.set(u,v);t.anisotropy=8;if(id.startsWith('diff'))t.colorSpace=T.SRGBColorSpace;
    return maps[key]=t;
  }
  function material(i,u,v,color,metalness=0,roughness=1){
    return new T.MeshStandardMaterial({color,metalness,roughness,map:tex('diff'+i,u,v),normalMap:tex('nor_gl'+i,u,v),roughnessMap:tex('rough'+i,u,v),normalScale:new T.Vector2(.68,.68)});
  }
  const metal=material(2,1,1,0xb2b9c2,.62), wall=material(1,7,1.5,0xe3e5df);
  const floor=solid(0,-.5,0,44,1,44,steel);floor.material=material(0,8,8,0xc3cbd0,.09,.71);
  const render=yardCamera(floor,paint);
  const plane=new T.PlaneGeometry(), tube=new T.CylinderGeometry(1,1,1,24);
  function mesh(parent,geo,mat,x,y,z,w,h,d){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);
    m.receiveShadow=true;m.castShadow=geo!==plane;return m;
  }
  function pipe(parent,x,y,z,r,h,col){
    return mesh(parent,tube,mats[col+':pipe']??=new T.MeshStandardMaterial({color:col,metalness:.52,roughness:.52}),x,y,z,r,h,r);
  }
  function panel(parent,x,y,z,w,h,map,rot=0){
    const mat=map.isMaterial?map:new T.MeshStandardMaterial({map,transparent:true,depthWrite:false});
    const m=mesh(parent,plane,mat,x,y,z,w,h,1);m.rotation.y=rot;return m;
  }
  function stencil(text,color='#efe7d6'){
    return paint(1024,256,(g,w,h)=>{
      g.fillStyle=color;g.font='900 210px Arial';g.textAlign='center';g.fillText(text,w/2,201,1000);
      for(let i=0;i<8500;i++)g.clearRect(Math.random()*w,Math.random()*h,Math.random()*5,Math.random()*3);
    });
  }
  const logo=stencil('ORBITAL'),serial=stencil('OICU  091482   7'),hazard=paint(512,64,(g,w,h)=>{
    g.fillStyle='#e8a628';g.fillRect(0,0,w,h);g.fillStyle='#1d2223';g.transform(1,0,-.7,1,0,0);
    for(let x=0;x<=w;x+=64)g.fillRect(x,0,32,h);
  });
  const glow=paint(128,128,g=>{const grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'white');grad.addColorStop(.18,'#ffffff55');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(0,0,128,128)});
  function halo(parent,x,y,z,size,color){
    const m=new T.Sprite(mats['halo'+color]??=new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false}));
    m.position.set(x,y,z);m.scale.setScalar(size);parent.add(m);return m;
  }
  const shade=new T.MeshBasicMaterial({map:paint(256,256,g=>{
    g.filter='blur(10px)';g.fillStyle='#000b';g.fillRect(22,22,212,212);
  }),transparent:true,depthWrite:false});
  function contact(x,z,w,d){panel(S,x,.014,z,w*1.23,d*1.23,shade).rotation.x=-pi/2}
  let tickRoof,depotCargo;
  const plumes=[];
  const steam=paint(256,256,g=>{
    for(let j=0;j<240;j++){
      const x=128+(Math.random()+Math.random()-1)*96,y=128+(Math.random()+Math.random()-1)*96;
      const f=g.createRadialGradient(x,y,0,x,y,12+Math.random()*40);
      f.addColorStop(0,'#ffffff38');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,256,256);
    }
  });
  function buildDepot(){
  const stripe=new T.MeshStandardMaterial({map:paint(128,512,(g,w,h)=>{
    g.fillStyle='#dfa034';g.fillRect(0,0,w,h);
    for(let i=0;i<4800;i++)g.clearRect(Math.random()*w,Math.random()*h,Math.random()*8,Math.random()*4);
  }),transparent:true,opacity:.72,depthWrite:false});
  const rubber=new T.MeshBasicMaterial({map:paint(128,1024,(g,w,h)=>{
    g.fillStyle='#141111';for(let i=0;i<12000;i++)g.fillRect(7+Math.random()*114,Math.random()*h,2,Math.random()*18);
    for(let i=1;i<5;i++)g.clearRect(24*i,0,6,h);
  }),transparent:true,opacity:.16,depthWrite:false});
  for(const s of [-1,1])for(const a of [-1,1]){
    const mark=panel(S,s*2+a*.83,.011,10,.26,18,rubber);mark.rotation.x=-pi/2;mark.rotation.z=s*.085;
  }
  const ribs=material(2,3,2,0x707f89,.32),door=material(2,1,.12,0x81898c,.43);
  const glass=new T.MeshStandardMaterial({color:0x53616c,metalness:.78,roughness:.19});
  const tungsten=new T.MeshBasicMaterial({color:new T.Color(1.8,.89,.34)});
  const worklight=new T.MeshBasicMaterial({color:new T.Color(6,3.4,1.45)});
  const grime=paint(1024,512,(g,w,h)=>{
    const fade=g.createLinearGradient(0,0,0,h);fade.addColorStop(0,'#120c06c8');fade.addColorStop(.18,'#1d171000');fade.addColorStop(.6,'#19141000');fade.addColorStop(1,'#15171ae0');
    g.fillStyle=fade;g.fillRect(0,0,w,h);
    for(let j=0;j<2100;j++){
      g.fillStyle=Math.random()<.6?'#110e0a14':'#64360c19';
      g.fillRect(Math.random()*w,0,Math.random()*7,Math.random()**3*h*.68);
    }
  });
  function cable(parent,a,b,sag,r=.026){
    const mid=a.clone().lerp(b,.5);mid.y-=sag*2;
    const path=new T.QuadraticBezierCurve3(a,mid,b);
    mesh(parent,new T.TubeGeometry(path,32,r,5,false),mats.cable??=new T.MeshStandardMaterial({color:0x181a1b}),0,0,0,1,1,1);
  }
  function vapor(origin,scale){
    for(let i=0;i<8;i++){
      const puff=new T.Sprite(new T.SpriteMaterial({map:steam,depthWrite:false,color:0xdcd8cb,rotation:i*2.4}));
      S.add(puff);plumes.push({puff,origin,scale,offset:i/8});
    }
  }
  for(const s of [-1,1]){
    for(let i=-20;i<=20;i+=4){
      panel(S,s*4,.009,i,.14,2.65,stripe).rotation.x=-pi/2;
      panel(S,s*12,.009,i,6,.09,stripe).rotation.x=-pi/2;
    }
    for(let k=0;k<2;k++){
      const x=k?s*22:0,z=k?0:s*22;
      const fence=solid(x,4,z,k?1:45,8,k?44:1,steel);fence.material=wall;
      const side=new T.Group();side.position.set(x,0,z);side.rotation.y=k?-s*pi/2:s>0?pi:0;S.add(side);
      const part=(a,b,c,w,h,d,col)=>box(a,b,c,w,h,d,col,side);
      part(0,8,.5,44,.22,.45,steel);part(0,1,.53,44,2,.07,0x465452).material=ribs;
      for(let x=-18;x<=18;x+=9)panel(side,x,4,.59,9,8,grime);
      for(let n=0;n<3;n++)cable(side,V(-21,9,.83+n*.14),V(21,9,.83+n*.14),1.04+n*.35);
      for(let j=-21;j<=21;j+=3){
        part(j,4,.56,.14,8,.14,steel);part(j,8.6,.5,.055,1.25,.055,trim);
        if(j%6===0){part(j,6,.77,1.6,.32,.52,trim);box(j,5.94,1.05,1.37,.13,.04,0xffebbd,side,true).material=worklight;halo(side,j,5.94,1.12,2.8,0xffbd6b)}
      }
      for(let y of [8.45,9.16,6.85,7.28])pipe(side,0,y,.78,y>8?.032:.15,44,y>8?trim:0x955739).rotation.z=pi/2;
      for(let j of [-12,12]){
        part(j,2.5,.68,6.1,5,.22,trim);
        for(let n=0;n<25;n++)part(j,.098+n*.187,.82,5.55,.169,.07,0x70797a).material=door;
        panel(side,j,2.34,.865,5.55,4.68,grime);
        part(j,5.06,1.04,6.6,.17,1.07,steel).material=metal;
        for(let sign of [-1,1]){part(j+sign*2.94,2.55,.82,.18,5.1,.21,ochre);panel(side,j+sign*2.94,1.3,.95,2.5,.2,hazard).rotation.z=pi/2}
        panel(side,j,3,.88,3.7,1.15,stencil('BAY  '+(j<0?'01':'02')));
      }
      panel(side,0,3.85,.72,7,2.5,stencil('09','#272f32'));
      for(let j=-24;j<=24;j+=12){
        const h=(!k&&s<0)?[17,11,12,7,8][(j+24)/12]:10+Math.random()*12;
        part(j,h/2,-11,11.85,h,10,0x647175).material=ribs;part(j,h,-11,12.1,.42,10.4,steel);
        for(let y=9;y<h-1;y+=3){
          part(j,y,-5.97,11.5,1.6,.08,trim);
          for(let n=-5;n<=5;n++)part(j+n,y,-5.88,.91,1.36,.06,steel).material=Math.random()<.17?tungsten:glass;
          part(j,y,-5.82,11.45,.06,.08,trim);part(j,y-.83,-5.86,11.64,.14,.54,steel);
        }
        for(let n=-5;n<=5;n+=2)part(j+n,h/2,-5.84,.09,h,.12,steel);
        part(j,h+.7,-9,4,1.4,3,zinc);
        for(let n=0;n<6;n++)part(j,h+.25+n*.17,-7.45,3.8,.09,.12,trim);
      }
      for(let j of (k?[-18,2,6]:[-19,-14,8])){
        const h=j===8?23:29+Math.random()*13;
        pipe(side,j,h/2,-23,1.12,h,0x8d8175).material=ribs;
        for(let n=1;n<6;n++)pipe(side,j,h-n*1.45,-23,1.14,1.44,n%2?0xab4934:0xe3ddd2);
        pipe(side,j,h,-23,1.25,.4,trim);halo(side,j,h+.3,-23,1.3,0xff3511);
        for(let y=h-12;y<h;y+=6){
          pipe(side,j,y,-23,1.63,.16,steel);pipe(side,j,y+.92,-23,1.55,.068,steel);
          for(let n=0;n<8;n++)pipe(side,j+Math.sin(n*pi/4)*1.5,y+.44,-23+Math.cos(n*pi/4)*1.5,.04,.9,steel);
        }
        if(j===8||j===2)vapor(side.localToWorld(V(j,h,-23)),1);
      }
    }
    contact(s*21.7,0,1.7,45);contact(0,s*21.7,45,1.7);
  }
  for(let x of [-22,-7,22]){
    const base=x===-7?3:8;
    pipe(S,x,(base+13)/2,-14,.105,13-base,steel);
    box(x,12.65,-14,.25,.25,2.4,steel);
    for(let n=0;n<3;n++){
      pipe(S,x,12.85,-15+n,.09,.34,trim);
      if(x<22)cable(S,V(x,13,-15+n),V(x===-22?-7:22,13,-15+n),1.65+n*.32,.029);
    }
  }
  // Floodlight towers, with service platforms and paired banks of lamps.
  for(let [x,z] of [[-24,-16],[24,4],[-16,24],[16,24]]){
    const t=new T.Group();t.position.set(x,0,z);t.rotation.y=Math.atan2(-x,-z);S.add(t);
    pipe(t,0,8.5,0,.14,17,steel);
    box(0,15.3,0,3.5,.18,1.5,trim,t);
    for(let i=-2;i<=2;i++){
      pipe(t,i*.78,16.4,0,.04,2.2,steel);
      for(let y of [16.1,17]){
        box(i*.78,y,.18,.72,.76,.47,trim,t).rotation.x=.38;
        box(i*.78,y-.11,.43,.61,.62,.04,white,t,true).material=worklight;
      }
    }
    halo(t,0,16.4,.8,7,0xffd198);
  }
  // Weeds along seams, gravel and scraps around the freight.
  const blades=paint(256,192,(g,w,h)=>{
    for(let i=0;i<190;i++){
      const x=70+Math.random()*116,y=20+Math.random()*148;
      const tip=x+(x-126)*.85+Math.random()*46-23;
      const col=g.createLinearGradient(0,y,0,h);col.addColorStop(0,i%4?'#a39455':'#d9ad6c');col.addColorStop(1,'#282b1a');
      g.fillStyle=col;g.beginPath();g.moveTo(x-3,h);g.quadraticCurveTo(x,y+12,tip,y);g.quadraticCurveTo(x+3,y+15,x+3,h);g.fill();
    }
  });
  const weed=new T.MeshStandardMaterial({map:blades,alphaTest:.42,side:T.DoubleSide,roughness:1});
  const stone=new T.DodecahedronGeometry(1),gravel=[0x49423b,0x6b655e,0x24282b].map(color=>new T.MeshStandardMaterial({color}));
  function scatter(x,z,count){
    for(let n=0;n<count;n++){
      const r=.009+.048*Math.random()**3;
      const rock=mesh(S,stone,gravel[n%3],x+Math.random()*1.6-.8,.003,z+Math.random()*1.2-.6,r,r*.53,r*.76);
      rock.rotation.y=Math.random()*pi;
    }
    if(count>22){
      const h=.16+Math.random()*.38;
      for(let n=0;n<3;n++)panel(S,x,h*.5,z,h*1.56,h,weed,pi*n/3);
    }
  }
  for(let i=0;i<42;i++)scatter(Math.random()*41-20,Math.random()*41-20,11);
  for(let s of [-1,1])for(let i=-20;i<21;i+=3){scatter(i,20.8*s,25);scatter(20.8*s,i,25)}
  // Lattice gantry beyond the perimeter
  for(const s of [-1,1]){
    const group=new T.Group();S.add(group);group.position.set(s*15,0,s*27);group.rotation.y=s>0?pi:0;
    const beam=(x,y,z,w,h,d)=>box(x,y,z,w,h,d,0xc57629,group);
    for(const a of [-1,1])for(const b of [-1,1])beam(a,12,b,.21,24,.21);
    for(let n=0;n<12;n++)for(let a of [-1,1]){
      beam(0,n*2+1,a,.13,2.82,.13).rotation.z=(-1)**n*pi/4;
      beam(a,n*2+1,0,.13,2.82,.13).rotation.x=(-1)**n*pi/4;
    }
    for(let a of [-1,1]){
      for(let y of [21,23])beam(8,y,a,34,.21,.21);
      for(let n=-8;n<25;n+=2)beam(n,22,a,.16,2.85,.16).rotation.z=(-1)**(n/2)*pi/4;
      pipe(group,21+a*.6,17,0,.028,8,trim);
    }
    box(-6,20,0,5,2,3,steel,group);beam(21,13,0,1.7,.58,.74);beam(2,20,0,3,2,2.4);box(2,20.2,0,3.03,1.16,2.43,trim,group);
  }
  const finishes=[0xf57548,0x5fa8c0,0xcdbf98].map(c=>material(2,1,1,c,.26));
  const info=paint(512,512,g=>{
    g.font='bold 52px monospace';g.fillStyle='#e1ded2';
    ['OICU  367802  2','45G1','MAX.GROSS','       30480 KG','TARE    3690 KG','NET    26790 KG','CU.CAP  76.3 M³'].forEach((s,i)=>g.fillText(s,0,49+64*i));
    g.fillStyle='#bc8d2d';g.fillRect(0,460,224,46);g.fillStyle='#161519';g.font='bold 32px monospace';g.fillText('CAUTION',38,494);
  });
  const shipping=paint(256,256,g=>{
    g.fillStyle='#c8c5b5';g.fillRect(0,0,256,256);g.fillStyle='#242525';g.font='bold 32px monospace';g.fillText('OICU // 09',13,43);
    for(let x=15;x<236;x+=5)g.fillRect(x,72,1+Math.random()*4,86);
    g.font='18px monospace';g.fillText('BDJ-009  12-06-24',20,196);g.fillRect(15,222,226,12);
  });
  function cargo(x,z,w,d,h){
    const skin=finishes[x===0||x===16?2:x<0?0:1];
    solid(x,h/2,z,w,h,d,trim).material=skin;contact(x,z,w+.28,d+.28);
    const g=new T.Group();S.add(g);g.position.set(x,0,z);if(w<d)g.rotation.y=pi/2;
    const l=Math.max(w,d),r=Math.min(w,d)/2;
    const markings=x===0?stencil('09'):x===10?stencil('NORD'):x===-3?null:logo;
    for(const s of [-1,1]){
      scatter(x+s*(w/2+.18),z+d/2+.13,32);scatter(x+d*.12,z+s*(d/2+.2),31);
      for(let i=-l/2+.32;i<l/2-.16;i+=.32)box(i,h/2,s*r,.16,h-.18,.115,trim,g).material=skin;
      box(0,s===1?h-.1:.1,0,l+.12,.18,2*r+.15,steel,g).material=metal;
      const rot=s<0?pi:0;
      panel(g,0,h/2,s*(r+.06),l,h,grime,rot);
      if(markings)panel(g,-s*l*.09,h*.59,s*(r+.069),l*.57,h*.29,markings,rot);
      panel(g,s*l*.35,h*.69,s*(r+.07),.66,.65,info,rot);
      panel(g,-s*l*.36,h*.27,s*(r+.07),.24,.22,shipping,rot);
      panel(g,s*l*.29,h*.18,s*(r+.065),l*.24,.17,serial,rot);
      for(const a of [-1,1]){
        box(s*l/2,h/2,a*r,.16,h,.16,trim,g).material=metal;
        for(const y of [.1,h-.1]){
          box(s*l/2,y,a*r,.21,.2,.21,steel,g);
          box(s*(l/2+.106),y,a*r,.012,.069,.099,trim,g);
          box(s*l/2,y,a*(r+.106),.099,.069,.012,trim,g);
          box(s*(l/2-.31),y,a*(r+.081),.25,.063,.012,0xd8b573,g);
        }
        box(s*(l/2+.016),h/2,a*r*.49,.036,h-.34,r-.08,trim,g).material=skin;
        for(const j of [.22,.79]){
          pipe(g,s*(l/2+.073),h/2,a*r*j,.039,h-.27,zinc);
          for(let y of [.35,h/2,h-.35])box(s*(l/2+.08),y,a*r*j,.11,.09,.19,steel,g);
        }
        for(let y of [.28,h-.28])box(s*(l/2+.09),y,a*r*.5,.07,.09,r-.15,trim,g);
      }
      panel(g,s*(l/2+.04),h*.72,r*.49,.65,.72,info,s*pi/2);
      panel(g,s*(l/2+.04),h*.68,-r*.49,.28,.28,shipping,s*pi/2);
      panel(g,s*(l/2+.042),h*.42,-r*.5,.59,.18,hazard,s*pi/2);
    }
  }
  depotCargo=cargo;
  }
  // Collapse repeated static details into one draw call per material and shape.
  function batch(){
    S.updateMatrixWorld(true);const sets=new Map();
    S.traverse(m=>{if(!m.isMesh||m.material.transparent)return;
      const id=m.geometry.id+':'+m.material.id;if(!sets.has(id))sets.set(id,[]);sets.get(id).push(m)});
    for(const group of sets.values()){
      if(group.length<3)continue;
      const first=group[0],inst=new T.InstancedMesh(first.geometry,first.material,group.length);
      inst.castShadow=first.castShadow;inst.receiveShadow=true;
      group.forEach((m,i)=>{inst.setMatrixAt(i,m.matrixWorld);m.removeFromParent()});S.add(inst);
    }
  }
  const shell=new T.SphereGeometry(1,24,16),ring=new T.TorusGeometry(.36,.069,10,32);
  const red=new T.MeshBasicMaterial({color:new T.Color(6,.046,.012)}),ceramic=new T.MeshStandardMaterial({color:0xc4c5bb,metalness:.4,roughness:.38});
  const armor=new T.MeshStandardMaterial({color:0x2a363f,metalness:.62,roughness:.42});
  function drone(b){
    mesh(b,shell,metal,0,0,0,.56,.38,.55);mesh(b,shell,ceramic,0,.13,-.04,.58,.29,.52);
    pipe(b,0,0,.48,.245,.17,trim).rotation.x=pi/2;
    mesh(b,shell,red,0,0,.57,.145,.145,.05);halo(b,0,0,.66,1.65,0xff3412);
    mesh(b,ring,ceramic,0,0,.57,.56,.56,.4);
    b.rotors=[];
    for(const s of [-1,1]){
      mesh(b,ring,metal,s*.73,.1,0,1,1,1).rotation.x=pi/2;
      pipe(b,s*.73,.1,0,.113,.24,ochre);
      const rotor=new T.Group();rotor.position.set(s*.73,.11,0);b.add(rotor);b.rotors.push(rotor);
      for(let n=0;n<4;n++)box(0,0,0,.67,.022,.044,steel,rotor).rotation.y=n*pi/4;
      box(s*.73,.096,.386,.21,.054,.08,0xff4321,b,true).material=red;
      box(s*.37,-.15,0,.11,.19,.48,ochre,b);box(s*.36,-.19,.26,.105,.046,.06,0xff6725,b,true);
    }
  }
  // Armed spider walker: Blender corpus (Sektor-Arachne.blend) plus gaited procedural legs and a cannon turret.
  function stalker(b){
    const finishes={Gunmetal:[0x333f4a,0x0a1015,.6,.4],Slate:[0x26303a,0x050a10,.52,.46],Amber:[0xf5a62c,0x8a550a,.4,.3],Sensor:[0x111,0x111,.2,.3]};
    const bytes=text=>Uint8Array.from(atob(text),ch=>ch.charCodeAt(0)).buffer;
    const trunk=b.trunk=new T.Group();b.add(trunk);
    for(const [name,[vertices,indices,occlusion]] of Object.entries(arachnidMesh)){
      const f=finishes[name];
      const mat=new T.MeshStandardMaterial({color:f[0],emissive:f[1],metalness:f[2],roughness:f[3]});
      const geo=new T.BufferGeometry();
      const data=new T.InterleavedBuffer(new Int16Array(bytes(vertices)),6);
      geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0,true));
      geo.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3,true));
      geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices)),1));
      if(occlusion){const vis=new Uint8Array(bytes(occlusion)),rgb=new Uint8Array(vis.length*3);for(let i=0;i<vis.length;i++)rgb.fill(vis[i],3*i,3*i+3);geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));mat.vertexColors=true;}
      const part=new T.Mesh(geo,mat);part.name=name;part.castShadow=true;part.receiveShadow=true;trunk.add(part);
      if(name==='Sensor'){part.material=new T.MeshBasicMaterial({color:new T.Color(8,.05,.01)});halo(trunk,0,1.56,.68,1.1,0xff2410);}
    }
    // Cannon turret: a prominent energy weapon that tracks, charges and recoils.
    const turret=b.turret=new T.Group();turret.position.set(-.5,1.3,.16);trunk.add(turret);
    box(0,0,0,.28,.34,.34,0x1a2228,turret);
    box(0,.15,.04,.17,.13,.28,0x232b33,turret);
    box(0,-.16,.1,.12,.14,.2,0x14191f,turret);
    const barrel=b.barrel=new T.Group();barrel.position.set(0,0,.3);turret.add(barrel);
    pipe(barrel,0,0,.26,.115,.52,0x14191f).rotation.x=pi/2;
    pipe(barrel,0,0,.5,.15,.09,0x232b33).rotation.x=pi/2;
    for(let i=0;i<3;i++){const c=pipe(barrel,0,0,.08+i*.16,.155-i*.03,.07,ochre);c.rotation.x=pi/2;}
    b.muzzle=halo(turret,0,0,.78,1.1,0xff8a2f);b.muzzle.material.transparent=true;
    b.legs=[];
    for(const s of [-1,1])for(const f of [-1,1]){
      const pivot=new T.Group();pivot.position.set(s*.38,.95,f*.36);b.add(pivot);
      const fem=box(s*.06,-.21,0,.09,.46,.11,0x232b33,pivot);fem.rotation.z=s*.3;
      const tib=box(s*.17,-.63,0,.062,.47,.08,0x1c2329,pivot);tib.rotation.z=s*.56;
      box(s*.22,-.84,f*.07,.13,.07,.16,0x1c2329,pivot);
      b.legs.push({pivot,base:f*.45,phase:s===f?0:Math.PI,side:s});
    }
  }
  if(roof)tickRoof=buildRoof({paint,panel,halo,mesh,stencil,pipe,material,hazard,contact,floor});
  else buildDepot();
  const pulse=new T.PointLight(0xff9d47,0,5),firelight=new T.PointLight(0x70deff,0,2);
  S.add(pulse);C.add(firelight);firelight.position.set(.04,-.03,-.33);
  const dust=new T.Sprite(new T.SpriteMaterial({map:steam,depthWrite:false,color:0x98948b}));
  dust.visible=false;S.add(dust);
  const ember=new T.MeshBasicMaterial({color:new T.Color(8,2.3,.18)});
  const blue=new T.MeshBasicMaterial({color:new T.Color(.38,2.8,4)});
  function spark(p){
    const a=mesh(S,shell,ember,...p,.012,.012,.08);a.castShadow=false;return a;
  }
  function impact(p,big){
    pulse.position.copy(p);pulse.intensity=big?65:5;
    dust.position.copy(p);dust.visible=true;dust.scale.setScalar(big?2:.35);dust.material.opacity=big?.86:.42;
  }
  function tracer(p,enemy,big=false){
    const radius=enemy?(big?.2:.085):.018;
    const a=mesh(S,shell,enemy?red:blue,...p,radius,radius,enemy?(big?.42:.21):.28);a.castShadow=false;
    if(enemy){const flare=halo(a,0,0,0,1,big?0xffb03c:0xff391b);flare.scale.set(big?26:14,big?26:14,1)}
    else firelight.intensity=.16;
    return a;
  }
  // Destroyed drones: flash, pressure rings, fire, smoke, embers and tumbling wreckage.
  const fx=[],blastLight=new T.PointLight(0xff8a3c,0,36,1.6);S.add(blastLight);
  const ringGeo=new T.RingGeometry(.92,1,56),chunk=new T.TetrahedronGeometry(1);
  const hot=new T.MeshBasicMaterial({color:new T.Color(5,1.1,.1)});
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const scatterDir=()=>V(rnd(-1,1),rnd(-.55,1),rnd(-1,1)).normalize();
  let shake=0;
  function sprite(map,color,additive){
    const m=new T.Sprite(new T.SpriteMaterial({map,color,depthWrite:false,transparent:true,
      blending:additive?T.AdditiveBlending:T.NormalBlending,rotation:Math.random()*6.3}));
    S.add(m);return m;
  }
  function emit(obj,ttl,update,own=true){fx.push({obj,ttl,update,own,age:0})}
  function explode(p,reach=9){
    shake=Math.min(1.2,shake+1.5/(1+C.position.distanceTo(p)*.09));
    blastLight.position.copy(p);blastLight.intensity=420;
    const flash=sprite(glow,new T.Color(14,8,3.6),true);flash.position.copy(p);
    emit(flash,.2,(f,u)=>{flash.scale.setScalar(2+13*Math.sqrt(u));flash.material.opacity=(1-u)**2});
    for(let i=0;i<3;i++){
      const mat=new T.MeshBasicMaterial({color:i===2?new T.Color(.5,3.2,4.4):new T.Color(6,2.4,.7),
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
      const wave=new T.Mesh(ringGeo,mat),size=[10,13,6][i]*reach/9;wave.position.copy(p);S.add(wave);
      if(i===1)wave.rotation.x=-pi/2;else wave.lookAt(C.position);
      if(i===2){wave.rotateX(rnd(-1,1));wave.rotateY(rnd(-1,1))}
      emit(wave,[.42,.6,.3][i],(f,u)=>{wave.scale.setScalar(.4+size*(1-(1-u)**3));mat.opacity=(1-u)**1.6});
    }
    for(let i=0;i<12;i++){
      const s=sprite(steam,new T.Color(9,3.3,.6),true),v=scatterDir().multiplyScalar(rnd(1.5,6.5)),size=rnd(1.3,2.6);
      s.position.copy(p).addScaledVector(v,.03);
      emit(s,rnd(.38,.8),(f,u,dt)=>{
        v.multiplyScalar(Math.exp(-dt*3.4));v.y+=dt*1.6;s.position.addScaledVector(v,dt);
        s.scale.setScalar(size*(.45+1.9*Math.sqrt(u)));
        s.material.color.setRGB(9*(1-u)**2+.9,3.3*(1-u)**3+.12,.6*(1-u)**4);
        s.material.opacity=Math.min(1,3.2*(1-u));s.material.rotation+=dt*.8;
      });
    }
    for(let i=0;i<9;i++){
      const s=sprite(steam,new T.Color(.085,.075,.07),false),v=scatterDir().multiplyScalar(rnd(.6,2.6)),size=rnd(1.8,3.4);
      s.position.copy(p);s.material.opacity=0;
      emit(s,rnd(1.5,2.7),(f,u,dt)=>{
        v.multiplyScalar(Math.exp(-dt*1.5));v.y+=dt*.9;s.position.addScaledVector(v,dt);
        s.scale.setScalar(size*(.5+1.6*u**.6));
        s.material.opacity=.8*Math.min(1,u*9)*(1-u)**1.4;s.material.rotation+=dt*.25;
      });
    }
    for(let i=0;i<34;i++){
      const e=mesh(S,shell,ember,p.x,p.y,p.z,.02,.02,.2),v=scatterDir().multiplyScalar(rnd(5,19));e.castShadow=false;
      emit(e,rnd(.45,1.25),(f,u,dt)=>{
        v.multiplyScalar(Math.exp(-dt*1.3));v.y-=9.81*dt;e.position.addScaledVector(v,dt);
        e.lookAt(e.position.clone().add(v));const w=.024*(1-u);e.scale.set(w,w,.03+v.length()*.022*(1-u));
      },false);
    }
    for(let i=0;i<11;i++){
      const d=mesh(S,i%3?cube:chunk,[metal,ceramic,metal,hot][i%4],p.x,p.y,p.z,rnd(.07,.3),rnd(.03,.12),rnd(.08,.34));
      const v=scatterDir().multiplyScalar(rnd(3,11)),spin=V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),base=d.scale.clone();
      emit(d,rnd(1.8,2.8),(f,u,dt)=>{
        v.y-=9.81*dt;d.position.addScaledVector(v,dt);
        if(d.position.y<.06&&v.y<0&&Math.abs(d.position.x)<22&&Math.abs(d.position.z)<22){
          d.position.y=.06;v.y*=-.36;v.x*=.6;v.z*=.6;spin.multiplyScalar(.5);
        }
        d.rotation.x+=spin.x*dt;d.rotation.y+=spin.y*dt;d.rotation.z+=spin.z*dt;
        d.scale.copy(base).multiplyScalar(Math.min(1,(1-u)*5));
      },false);
    }
  }
  function tickFx(dt){
    shake*=Math.exp(-dt*6);blastLight.intensity*=Math.exp(-dt*11);
    for(let i=fx.length-1;i>=0;i--){
      const f=fx[i];f.age+=dt;const u=f.age/f.ttl;
      if(u>=1){f.obj.removeFromParent();if(f.own)f.obj.material.dispose();fx.splice(i,1)}
      else f.update(f,u,dt);
    }
  }
  function clearFx(){
    for(const f of fx){f.obj.removeFromParent();if(f.own)f.obj.material.dispose()}
    fx.length=0;shake=0;blastLight.intensity=0;
  }
  let counter,lastNumber,lens,studio,edition=1,plasma;
  let mag,magA,magB,magC,readout;
  let step=0,pace=0,lift=0;
  const modelScale=.72, glassHeight=.219;
  const zoomPose=V(0,-glassHeight*modelScale,-.595);
  function finish(group){
    const grain=paint(512,512,(g,w,h)=>{
      g.fillStyle='#a2a6aa';g.fillRect(0,0,w,h);
      for(let i=0;i<95000;i++){
        g.fillStyle=Math.random()>.5?'#ffffff30':'#00000036';
        g.fillRect(Math.random()*w,Math.random()*h,1,1);
      }
      g.fillStyle='#ffffff47';for(let i=0;i<150;i++)g.fillRect(Math.random()*w,Math.random()*h,Math.random()*35,.6);
    });
    const graphite=new T.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.00028,metalness:.55,roughness:.37,color:0x738ca0,emissive:0x14202a});
    const rubber=graphite.clone();rubber.color.set(0x2d333b);rubber.emissive.set(0x0a1117);rubber.roughness=.71;rubber.metalness=.06;
    group.scale.setScalar(modelScale);
    const prop=new T.Group(),versions=[new T.Group(),new T.Group(),new T.Group()];
    group.add(prop);prop.add(...versions);
    // Sektor-Aurora.blend: local packed data keeps file:// play independent of fetch.
    const finishes={
      'Midnight ceramic':[0x577184,0x111b24,.51,.36],
      'Blue titanium':[0x94afbf,0x1a2933,.63,.34],
      'Satin silver':[0xcad9db,0x24333b,.69,.28],
      'Charcoal':[0x2d353c,0x080c10,.25,.56],
      'Solar enamel':[0xffbc33,0xa2630b,.41,.31],
      'Black glass':[0x08141b,0x061214,.34,.22],
      'Polar light':[0x9effff,0x68eeff,.1,.22],
      'Carbon weave':[0x414b57,0x080f18,.33,.52],
      'Porcelain':[0xfffdf3,0x444440,.17,.29],
      'Alpine':[0xc6d6dc,0x243340,.49,.31],
      'Glacier':[0x14657b,0x0a495b,.36,.24],
      'Saffron':[0xffb526,0xbb600a,.27,.3],
      'Blue plasma':[0x63f6ff,0x00d6ff,.1,.18],
      'Amber LED':[0xff9a2f,0xff5f09,.13,.26]
    };
    function bytes(text){return Uint8Array.from(atob(text),ch=>ch.charCodeAt(0)).buffer}
    // Separate shaded enamel with hairline scuffs, and a tighter weave on the dark panels.
    const satin=paint(1024,1024,(g,w,h)=>{
      g.fillStyle='#e4e5e6';g.fillRect(0,0,w,h);
      for(let i=0;i<67000;i++){
        g.fillStyle=i%3?'#33384413':'#ffffff6c';g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*8,.7);
      }
      for(let i=0;i<140;i++){
        const x=Math.random()*w,y=Math.random()*h;
        g.strokeStyle='#3d414330';g.lineWidth=.7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*21,y+Math.random()*10);g.stroke();
      }
    });
    const weave=paint(256,256,(g,w,h)=>{
      g.fillStyle='#7b818a';g.fillRect(0,0,w,h);g.fillStyle='#afb7be';
      for(let j=0;j<h;j+=4)for(let i=-8;i<w;i+=12)g.fillRect(i+(j%12),j,7,3);
    });
    weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,4);
    for(const [id,asset] of [auroraMesh,auroraII].entries())for(const [name,[vertices,indices,occlusion]] of Object.entries(asset)){
      const [color,emissive,metalness,roughness]=finishes[name];
      const mat=graphite.clone();mat.color.set(color);mat.emissive.set(emissive);
      mat.metalness=metalness;mat.roughness=roughness;
      if(name==='Porcelain'||name==='Alpine'||name==='Saffron'){
        mat.map=mat.bumpMap=satin;mat.bumpScale=.00012;
      }
      if(name==='Carbon weave')mat.map=mat.bumpMap=weave;
      if(name==='Blue plasma')plasma=mat;
      const geo=new T.BufferGeometry();
      const data=new T.InterleavedBuffer(new Int16Array(bytes(vertices)),6);
      geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0,true));
      geo.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3,true));
      if(occlusion){
        const visibility=new Uint8Array(bytes(occlusion));
        const rgb=new Uint8Array(visibility.length*3);
        for(let i=0;i<visibility.length;i++)rgb.fill(visibility[i],3*i,3*i+3);
        geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));mat.vertexColors=true;
      }
      geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices)),1));
      const pos=geo.attributes.position,uv=new Float32Array(pos.count*2);
      for(let i=0;i<pos.count;i++){
        uv[i*2]=.81+pos.getZ(i)*.92+pos.getX(i)*.21;
        uv[i*2+1]=.36+pos.getY(i)*1.26-pos.getX(i)*.85;
      }
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));
      const part=new T.Mesh(geo,mat);part.name=name;part.receiveShadow=true;versions[id].add(part);
    }
    const insignia=paint(768,156,(g,w,h)=>{
      g.fillStyle='#202933';g.font='900 105px Arial';g.fillText('A // 09',18,122);
      for(let j=0;j<12;j++)g.fillRect(410+j*28,27,j%3===0?16:8,94);
    });
    const operator=paint(512,128,g=>{
      g.fillStyle='#1c2933';g.font='900 94px Arial';g.fillText('ORBITAL',6,102,499);
    });
    for(const side of [-1,1]){
      panel(versions[1],side*.0785,.062,-.681,.112,.026,insignia,side*pi/2);
      panel(versions[1],side*.143,.063,.132,.071,.016,operator,side*pi/2);
    }
    // Live graphics sit over the dark glass surfaces of the Blender asset.
    counter=paint(512,240,()=>{});
    readout=panel(prop,0,.068,.287,.19,.081,new T.MeshBasicMaterial({map:counter,color:new T.Color(1.1,1.29,1.22)}));readout.rotation.x=-.28;
    const optic=new T.Group();optic.position.set(0,glassHeight,-.016);prop.add(optic);
    const opticMap=paint(512,512,(g,w,h)=>{
      const glass=g.createRadialGradient(256,256,20,256,256,255);
      glass.addColorStop(0,'#78ddec06');glass.addColorStop(.5,'#13859310');glass.addColorStop(.87,'#00607445');glass.addColorStop(1,'#002831dd');
      g.fillStyle=glass;g.fillRect(0,0,w,h);
      g.strokeStyle='#a1ffff87';g.lineWidth=4;g.beginPath();g.arc(256,256,236,3.45,4.95);g.stroke();
      g.translate(256,256);g.lineWidth=4;g.strokeStyle='#ff5136';g.beginPath();g.arc(0,0,24,0,Math.PI*2);g.stroke();
      g.fillStyle='#ff3916';g.fillRect(-4,-4,8,8);g.fillStyle='#14252ab8';
      for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillRect(118,-2,138,4);for(let j=0;j<4;j++)g.fillRect(124+j*25,-8,3,16)}
    });
    const disc=new T.CircleGeometry(.076,64);
    mesh(optic,disc,new T.MeshBasicMaterial({map:opticMap,transparent:true,depthWrite:false}),0,0,.067,1,1,1);
    lens=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{alpha:{value:1},clock:{value:0},tint:{value:1}},
      vertexShader:`varying vec2 st;varying vec3 view;
        void main(){vec4 p=modelViewMatrix*vec4(position,1.);st=uv*2.-1.;
        view=normalize(normalize(-p.xyz)*mat3(modelViewMatrix));gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 st;varying vec3 view;uniform float alpha,tint,clock;
        void main(){
          vec2 q=st+view.xy*.41;
          float a=dot(q,vec2(.58,.82))+.14*sin(clock*.7);
          float r=length(st);
          vec3 c=mix(vec3(.009,.074,.108),vec3(.008,.19,.23),tint);
          c*=.22+1.05*pow(max(0.,r),3.);
          c+=vec3(.02,.29,.49)*exp(-9.*abs(a-.28));
          c+=vec3(.16,.72,1.)*exp(-75.*abs(a-.38))*.42;
          c+=vec3(.63,.18,.07)*exp(-7.*abs(a+.62));
          c+=vec3(.04,.85,.94)*exp(-45.*abs(r-.92))*max(0.,st.y-.5*st.x);
          gl_FragColor=vec4(c,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    mesh(optic,disc,lens,0,0,.065,1,1,1);
    optic.traverse(o=>o.castShadow=false);
    studio=createStudio(group,prop,versions,id=>{
      edition=id;weapon=id;lastNumber=-1;lens.uniforms.tint.value=Math.min(1,id);
      optic.visible=readout.visible=id<2;
    },{
      buttonIds:['classic','modern','phalanx'],
      names:['AURORA','AURORA II','PHALANX'],
      finishes:['Titanblau  /  Gold','Polarkeramik  /  Bernstein','Schwarz  /  Lava'],
      holder:[[0,-.081,.253],[0,-.081,.313],[0,.048,.050]],
      scale:[1,1,.82]
    });
    // Textured glove, cuff and fabric folds in camera space.
    const cloth=paint(256,256,(g,w,h)=>{
      g.fillStyle='#787975';g.fillRect(0,0,w,h);
      for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){
        g.fillStyle=`rgba(230,224,203,${Math.random()*.7})`;g.fillRect(x,y,3,2);
      }
    });
    cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(2,2);
    const fabric=new T.MeshStandardMaterial({map:cloth,bumpMap:cloth,bumpScale:.0004,color:0x777e82,emissive:0x0b131c,roughness:.83});
    const sleeve=fabric.clone();sleeve.color.set(0x72818e);
    const pad=(x,y,z,w,h,d,m,a=0)=>{
      const part=mesh(group,shell,m,x,y,z,w,h,d);part.rotation.z=a;return part;
    };
    // Tailor the sleeve along a curved centre line. The folds tighten at the cuff.
    const arm=new T.CatmullRomCurve3([V(-.51,-.393,.12),V(-.382,-.269,-.033),V(-.263,-.168,-.139),V(-.159,-.091,-.208)]);
    const rows=56,cols=40,frame=arm.computeFrenetFrames(rows,false);
    function wrapArm(start,end,material,radius,folds=false){
      const points=[],uv=[],faces=[];
      for(let j=start;j<=end;j++){
        const t=j/rows,p=arm.getPointAt(t);
        for(let i=0;i<=cols;i++){
          const a=i/cols*pi*2,ring=frame.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frame.binormals[j],Math.sin(a));
          const ripple=folds?.006*Math.sin(j*.99+Math.sin(3*a+j*.11)*1.6)+.002*Math.cos(5*a-j*.49):0;
          const r=radius(t)+ripple;
          points.push(...p.clone().addScaledVector(ring,r));uv.push(i/cols,t);
          if(i<cols&&j<end){const k=(j-start)*(cols+1)+i;faces.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)}
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(faces);geo.computeVertexNormals();
      const ring=new T.Mesh(geo,material);ring.receiveShadow=true;group.add(ring);
    }
    const goldBand=new T.MeshStandardMaterial({map:satin,color:0xf29d23,emissive:0x562605,metalness:.21,roughness:.45});
    const shellMat=new T.MeshStandardMaterial({map:satin,color:0x899da7,emissive:0x141c20,roughness:.4,metalness:.49});
    wrapArm(0,42,sleeve,t=>.136-.04*t,true);
    wrapArm(34,48,rubber,t=>.111-.011*Math.cos((t*rows-34)*pi/7));
    wrapArm(38,44,graphite,()=>.123);
    wrapArm(39,40,goldBand,()=>.124);
    wrapArm(43,44,shellMat,()=>.124);
    pad(-.205,-.126,-.166,.083,.089,.109,fabric,.74);
    pad(-.155,-.101,-.194,.13,.078,.099,fabric,.66);
    pad(-.118,-.054,-.208,.087,.098,.106,fabric,.67);
    for(let n=0;n<4;n++){
      const z=-.289+n*.041;
      pad(-.076,-.035+n*.006,z,.046,.084,.025,fabric,-.36);
      pad(-.11,-.068+n*.005,z,.036,.034,.023,rubber);
    }
    pad(-.13,.012,-.17,.04,.081,.039,fabric,.47).rotation.x=-.6;
    pad(-.108,.068,-.214,.036,.032,.065,rubber,.33).rotation.x=.33;
    pad(-.148,.027,-.145,.027,.045,.026,graphite,.47).rotation.x=-.59;
    for(let j=0;j<3;j++){
      const guard=pad(-.199-j*.012,-.043-j*.017,-.176+j*.023,.016,.053,.038,graphite,.82);
      guard.rotation.x=-.44;
    }
    // ---- Fitted grips + per-pistol magazines ----
    const diamond=paint(256,256,(g,w,h)=>{
      g.fillStyle='#212a33';g.fillRect(0,0,w,h);
      g.strokeStyle='#4d6776';g.lineWidth=4;
      for(let y=-64;y<h+64;y+=32)for(let x=-64;x<w+64;x+=32){
        g.beginPath();g.moveTo(x,y-14);g.lineTo(x+14,y);g.lineTo(x,y+14);g.lineTo(x-14,y);g.closePath();g.stroke();
      }
      g.fillStyle='#0b1016aa';g.fillRect(0,210,256,46);
    });
    diamond.wrapS=diamond.wrapT=T.RepeatWrapping;diamond.repeat.set(2,3);
    const gripBase=graphite.clone();gripBase.emissive.set(0x0a1219);gripBase.metalness=.5;gripBase.roughness=.45;
    const titaniumGrip=gripBase.clone();titaniumGrip.color.set(0x2b3945);titaniumGrip.map=titaniumGrip.bumpMap=diamond;titaniumGrip.bumpScale=.0011;
    const porcelainGrip=gripBase.clone();porcelainGrip.color.set(0x35404a);porcelainGrip.map=porcelainGrip.bumpMap=weave;porcelainGrip.bumpScale=.0011;
    const screwMat=graphite.clone();screwMat.color.set(0x14191f);screwMat.metalness=.72;screwMat.roughness=.28;
    function gripKit(id){
      const mat=id?porcelainGrip:titaniumGrip;
      const accent=graphite.clone();accent.color.set(id?0xffb026:0xd9a63c);accent.emissive.set(id?0x6a3c06:0x4a2704);accent.metalness=.24;accent.roughness=.4;
      const grip=new T.Group();versions[id].add(grip);
      for(const s of [-1,1]){
        mesh(grip,cube,mat,s*.134,-.058,-.14,.03,.135,.175);
        mesh(grip,cube,accent,s*(.134+.016),-.003,-.14,.004,.02,.17);
        for(const [y,z] of [[-.118,-.093],[-.062,-.162],[-.118,-.166]]){
          const scr=mesh(grip,tube,screwMat,s*(.134+.016),y,z,.012,.02,.012);scr.rotation.z=pi/2;
        }
      }
      mesh(grip,cube,accent,0,-.123,-.055,.264,.03,.012);
      const mz=new T.Group();
      mesh(mz,cube,mat,0,-.28,-.155,.12,.31,.105);
      mesh(mz,cube,accent,0,-.436,-.155,.126,.016,.11);
      mesh(mz,cube,screwMat,0,-.123,-.155,.132,.012,.112);
      mesh(mz,cube,accent,0,-.29,-.155,.05,.004,.112);
      return mz;
    }
    // PHALANX v2 — Blender corpus (Sektor-Phalanx.blend) plus a procedural drum magazine.
    function buildPhalanx(){
      const g=versions[2];
      const finishes={
        Gunmetal:[0x435667,0x0a1219,.62,.36],
        Slate:[0x27313d,0x05090f,.58,.42],
        Charcoal:[0x161b22,0x020406,.3,.6],
        Steel:[0x9db2c0,0x0e161d,.85,.26],
        Amber:[0xff8c22,0xff5a06,.26,.32],
        Grip:[0x223340,0x050b10,.42,.58]
      };
      const bytes=text=>Uint8Array.from(atob(text),ch=>ch.charCodeAt(0)).buffer;
      for(const [name,[vertices,indices,occlusion]] of Object.entries(phalanxMesh)){
        const f=finishes[name];
        let mat;
        if(name==='Grip'){mat=titaniumGrip.clone();mat.color.set(f[0]);mat.emissive.set(f[1]);mat.metalness=f[2];mat.roughness=f[3];}
        else mat=new T.MeshStandardMaterial({color:f[0],emissive:f[1],metalness:f[2],roughness:f[3]});
        const geo=new T.BufferGeometry();
        const data=new T.InterleavedBuffer(new Int16Array(bytes(vertices)),6);
        geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0,true));
        geo.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3,true));
        geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices)),1));
        if(occlusion){const vis=new Uint8Array(bytes(occlusion)),rgb=new Uint8Array(vis.length*3);for(let i=0;i<vis.length;i++)rgb.fill(vis[i],3*i,3*i+3);geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));mat.vertexColors=true;}
        const pos=geo.attributes.position,uv=new Float32Array(pos.count*2);
        for(let i=0;i<pos.count;i++){
          uv[i*2]=.81+pos.getZ(i)*.92+pos.getX(i)*.21;
          uv[i*2+1]=.36+pos.getY(i)*1.26-pos.getX(i)*.85;
        }
        geo.setAttribute('uv',new T.BufferAttribute(uv,2));
        const part=new T.Mesh(geo,mat);part.name=name;part.receiveShadow=true;g.add(part);
      }
      halo(g,0,.078,-1.075,.55,0xff8a2f);
    }
    function phalanxDrum(){
      const mz=new T.Group(),cy=-.245,cz=-.335;
      const bright=new T.MeshStandardMaterial({color:0x9db2c0,emissive:0x0e161d,metalness:.85,roughness:.26});
      const slate=new T.MeshStandardMaterial({color:0x2c3743,emissive:0x05090f,metalness:.58,roughness:.42});
      const charc=new T.MeshStandardMaterial({color:0x161b22,emissive:0x020406,metalness:.3,roughness:.6});
      const lava=graphite.clone();lava.color.set(0xff8c22);lava.emissive.set(0xff5a06);lava.metalness=.26;lava.roughness=.32;
      const disc=(r,len,x,mat)=>{const m=mesh(mz,tube,mat,x,cy,cz,r,len,r);m.rotation.z=pi/2;return m};
      disc(.15,.2,0,graphite);disc(.158,.056,0,slate);
      for(const s of [-1,1]){
        disc(.133,.012,s*.102,bright);disc(.07,.01,s*.11,lava);disc(.046,.02,s*.116,slate);
        disc(.016,.012,s*.126,bright);disc(.007,.01,s*.133,charc);
        for(let i=0;i<6;i++){
          const a=i*pi/3+pi/6,bolt=mesh(mz,tube,bright,s*.112,cy+Math.sin(a)*.1,cz+Math.cos(a)*.1,.0105,.014,.0105);bolt.rotation.z=pi/2;
        }
        for(let i=0;i<3;i++){
          const a=i*pi*2/3,pip=mesh(mz,tube,lava,s*.111,cy+Math.sin(a)*.082,cz+Math.cos(a)*.082,.0065,.012,.0065);pip.rotation.z=pi/2;
        }
      }
      return mz;
    }
    mag=new T.Group();prop.add(mag);
    magA=gripKit(0);magB=gripKit(1);magC=phalanxDrum();mag.add(magA,magB,magC);
    buildPhalanx();
    group.traverse(m=>m.castShadow=false);
  }
  function draw(now,dt){
    firelight.intensity*=Math.exp(-dt*48);pulse.intensity*=Math.exp(-dt*16);
    if($('menu').hidden){
      tickFx(dt);
      if(mode==='play'&&shake>.003){
        const s=shake*shake;
        C.rotation.x+=Math.sin(now*.071)*.02*s;C.rotation.z+=Math.sin(now*.093)*.028*s;
        C.position.y+=Math.sin(now*.11)*.03*s;
      }
    }
    if(dust.visible){
      dust.scale.addScalar(dt*1.7);dust.position.y+=dt*.52;dust.material.opacity*=Math.exp(-dt*3.5);
      if(dust.material.opacity<.01)dust.visible=false;
    }
    for(const bot of bots)if(bot.rotors)bot.rotors.forEach((rotor,i)=>{rotor.rotation.y=now*(i?-.033:.033)});
    const number=rounds??24;
    if(lastNumber!==number){
      const g=counter.image.getContext('2d');lastNumber=number;
      g.fillStyle='#07181c';g.fillRect(0,0,512,240);g.fillStyle=number>5?'#9bfafa':'#ff7240';
      g.font='900 212px Arial';g.fillText(String(number).padStart(2,'0'),10,193,235);
      g.font='bold 38px monospace';g.fillText(['09','MK II','PHALANX'][edition]+' / '+magSizes[edition],274,58,215);
      for(let n=0;n<6;n++){g.globalAlpha=n*4<number?1:.14;g.fillRect(274+n*37,91,27,104)}
      g.globalAlpha=.07;g.fillStyle='#051015';for(let y=0;y<240;y+=5)g.fillRect(0,y,512,2);
      g.globalAlpha=1;counter.needsUpdate=true;
    }
    lens.uniforms.clock.value=now*.001;
    lens.uniforms.alpha.value=gun.visible?.88*(1-zoom):1;
    plasma.emissiveIntensity=1.42+.45*Math.sin(now*.003);
    // Magazine swap: drop during the first half of the reload, reseat in the last.
    if(mag){
      magA.visible=edition===0;magB.visible=edition===1;magC.visible=edition===2;
      let oy=0,roll=0;
      if(reload>0&&mode==='play'){
        const e=reloadDuration-reload,drop=reloadDuration*.42,rise=reloadDuration*.58;
        if(e<drop){const k=e/drop,s=k*k*(3-2*k);oy=-.62*s;roll=.5*s;}
        else if(e>rise){const k=(e-rise)/(reloadDuration-rise),s=k*k*(3-2*k);oy=-.62*(1-s)-.05*Math.sin(k*10)*(1-k);roll=.5*(1-s);}
        else{oy=-.62;roll=.5;}
      }
      mag.position.set(0,oy,0);mag.rotation.x=roll;
    }
    if($('menu').hidden)studio(now,dt);
    if(gun.visible){
      const rest=1-zoom;
      const speed=ground?Math.min(1,Math.hypot(vel.x,vel.z)/8):0;
      pace=T.MathUtils.damp(pace,speed,10,dt);
      lift=T.MathUtils.damp(lift,vel.y*.005,9,dt);
      step+=(7+pace*4)*dt;
      const swing=Math.sin(step)*pace,bob=Math.sin(step*2)*pace;
      const breath=.0034*Math.sin(time*2.1);
      const dip=Math.sin(Math.max(0,reload)*Math.PI/reloadDuration);
      gun.position.set((edition?.235:.245)+swing*.014-dip*.048,(edition?-.281:-.307)+breath+bob*.008-lift-dip*.23,(edition?-.627:-.652)+kick*.46);
      gun.rotation.set((lift+breath+dip*.24)*rest,((edition?.328:.285)-dip*.61+swing*.023)*rest,
        ((edition?-.062:0)+swing*.03+dip*.52)*rest,'YXZ');
      gun.position.lerp(zoomPose,zoom);
    }
    if(tickRoof)tickRoof(now);
    for(const {puff,origin,scale,offset} of plumes){
      const u=(now*.000065+offset)%1;
      puff.position.copy(origin).add(V(-u*u*21,u*15,0).multiplyScalar(scale));
      puff.scale.setScalar((3+u*14)*scale);puff.material.opacity=.33*Math.sin(Math.PI*u)**.6;
      puff.material.rotation=offset*7+u;
    }
    render(now,dt);
    if(!$('menu').hidden)studio(now,dt);
  }
  return {batch,cargo:depotCargo,drone,stalker,finish,draw,spark,impact,tracer,explode,clearFx};
}
