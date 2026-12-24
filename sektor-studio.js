// The turntable and the player share the same object, display and materials.
function createStudio(parent,model,versions,onSelect,opts={}){
  const stage=new T.Scene(),pivot=new T.Group(),holder=new T.Group();
  const camera=new T.PerspectiveCamera(25,1,.05,12);
  stage.add(pivot);pivot.add(holder);holder.position.set(0,-.081,.313);
  stage.add(new T.HemisphereLight(0xd2e8ff,0x394354,1.1));
  function lamp(color,amount,x,y,z){
    const light=new T.DirectionalLight(color,amount);light.position.set(x,y,z);stage.add(light);
  }
  lamp(0xe6f1ff,2.35,-2,3,2);
  lamp(0x5adfff,2.7,1,1,-2);
  lamp(0xffb06d,2.1,2,.65,.2);
  const area=$('turntable');
  let version=1,azimuth=1.02,elevation=.265,turn=azimuth,tilt=elevation;
  let drag=null,switched=0;
  const buttonIds=opts.buttonIds,names=opts.names,finishes=opts.finishes;
  const holdPos=opts.holder||[[0,-.081,.253],[0,-.081,.313],[0,-.081,.313]];
  const holdScale=opts.scale||[1,1,1];
  function select(id){
    version=id;
    versions.forEach((item,i)=>{
      item.visible=i===id;
      const btn=buttonIds[i]?$(buttonIds[i]):null;
      if(btn){btn.classList.toggle('active',item.visible);btn.setAttribute('aria-pressed',String(item.visible));}
    });
    $('modelTitle').textContent=names[id];
    $('finishName').textContent=finishes[id];
    holder.position.set(...holdPos[id]);holder.scale.setScalar(holdScale[id]);
    switched=performance.now();onSelect(id);
    try{localStorage.setItem('sektor09.design',String(id))}catch{}
  }
  try{const saved=parseInt(localStorage.getItem('sektor09.design')||'1',10);if(!isNaN(saved)&&saved>=0&&saved<versions.length)version=saved}catch{}
  select(version);
  buttonIds.forEach((bid,i)=>{const el=$(bid);if(el)el.onclick=()=>select(i);});
  function rotate(dx,dy){turn+=dx;tilt=T.MathUtils.clamp(tilt+dy,-1.3,1.3)}
  area.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId};area.setPointerCapture(e.pointerId);
  };
  area.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    rotate((e.clientX-drag.x)*.009,(e.clientY-drag.y)*.008);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  area.onlostpointercapture=()=>drag=null;
  area.ondblclick=()=>{turn=1.02;tilt=.265};
  area.onkeydown=e=>{
    const step={ArrowUp:[0,-.14],ArrowDown:[0,.14],ArrowLeft:[-.19,0],ArrowRight:[.19,0]}[e.key];
    if(step){e.preventDefault();rotate(...step)}
  };
  return function drawStudio(now,dt){
    if($('menu').hidden){if(model.parent!==parent)parent.add(model);return}
    if(model.parent!==holder)holder.add(model);
    const bounds=area.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    azimuth=T.MathUtils.damp(azimuth,turn,16,dt);
    elevation=T.MathUtils.damp(elevation,tilt,16,dt);
    const idle=drag?0:Math.sin(now*.00078)*.052;
    pivot.rotation.set(elevation,azimuth+idle,-.048,'XYZ');
    const pop=T.MathUtils.clamp(1-(now-switched)/330,0,1);
    pivot.scale.setScalar(1-.075*pop*pop);
    pivot.position.y=Math.sin(now*.0014)*.008;
    stage.environment=S.environment;
    camera.aspect=bounds.width/bounds.height;
    const height=Math.max(.76+Math.abs(Math.sin(elevation))*.29,1.49/camera.aspect);
    camera.position.z=height/(2*Math.tan(camera.fov*Math.PI/360));camera.updateProjectionMatrix();
    renderer.autoClear=false;renderer.clearDepth();
    renderer.setViewport(bounds.left,innerHeight-bounds.bottom,bounds.width,bounds.height);
    renderer.render(stage,camera);
    renderer.setViewport(0,0,innerWidth,innerHeight);renderer.autoClear=true;
  };
}
