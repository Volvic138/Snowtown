// Wet concrete, mirrored yard, and a linear-light camera pipeline.
function yardCamera(floor, paint){
  const supported=renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  const target=(depth=true)=>new T.WebGLRenderTarget(1,1,{
    type:supported?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth
  });
  const scene=target(), reflection=target(), glow=target(false), blur=target(false);
  scene.depthTexture=new T.DepthTexture(1,1);
  const mirror=new T.PerspectiveCamera(), projection=new T.Matrix4();
  const clock={value:0}, lightDir=sun.position.clone().normalize();
  const sky=new T.Mesh(new T.SphereGeometry(132,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,
    defines:roof?{DUSK:1}:{},
    uniforms:{skyMap:{value:new T.TextureLoader().load(roof?duskSky:photos.sky,t=>{t.colorSpace=T.SRGBColorSpace})},sunDir:{value:lightDir}},
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:`uniform sampler2D skyMap;uniform vec3 sunDir;varying vec3 direction;
      void main(){
        vec3 ray=normalize(direction);
        vec2 st=vec2(atan(ray.z,ray.x)*.15915494,asin(ray.y)*.31830989)+.5;
        #ifdef DUSK
        st.x=fract(st.x+.282);
        st.y=clamp(st.y-.02,.502,1.);
        vec3 cloud=texture2D(skyMap,st).rgb;
        float luminance=dot(cloud,vec3(.32,.52,.16));
        float rim=exp(-abs(ray.y-.076)*14.)*pow(max(0.,dot(normalize(vec3(.66,.11,-1.)),ray)),2.);
        float cover=smoothstep(.38,.86,luminance);
        vec3 c=mix(vec3(.012,.026,.048),vec3(.086,.168,.25),pow(luminance,1.3));
        c*=1.+.32*sin(7.*ray.x+1.)-.19*cover;
        c+=vec3(1.,.154,.027)*rim*pow(luminance,2.)*1.66;
        c+=vec3(.42,.059,.015)*exp(-abs(ray.y-.045)*19.);
        #else
        vec3 c=texture2D(skyMap,st).rgb;
        float d=length(ray-sunDir);
        vec3 sunColor=vec3(1.,.58,.21);
        c=pow(c,vec3(1.45))*1.25+sunColor*(.34*exp(-4.*d)+2.6*exp(-28.*d)+8.*exp(-155.*d));
        #endif
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-5;S.add(sky);

  // Several scales of filtered noise give the puddles irregular, feathered edges.
  const mask=paint(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#808080';ctx.fillRect(0,0,w,h);
    for(let i=8;i<=w;i*=2){
      const tile=document.createElement('canvas');tile.width=tile.height=i;
      const g=tile.getContext('2d'),data=g.createImageData(i,i);
      for(let j=0;j<data.data.length;j+=4){
        data.data[j]=data.data[j+1]=data.data[j+2]=Math.random()*255;data.data[j+3]=255;
      }
      g.putImageData(data,0,0);ctx.globalAlpha=.8*Math.pow(8/i,.45);ctx.drawImage(tile,0,0,w,h);
    }
  });
  mask.colorSpace=T.NoColorSpace;
  if(supported)floor.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{yard:{value:reflection.texture},pools:{value:mask},mirrorVP:{value:projection},seconds:clock});
    shader.vertexShader='varying vec3 ground;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      ground=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=`uniform sampler2D yard,pools;uniform mat4 mirrorVP;uniform float seconds;varying vec3 ground;\n`+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec4 clip=mirrorVP*vec4(ground,1.);
        vec2 screen=clip.xy/clip.w*.5+.5;
        vec2 st=ground.xz/44.+.5;
        vec2 grain=texture2D(normalMap,vNormalMapUv).xy-.5;
        float height=texture2D(pools,st).r+.06*grain.x;
        float pool=smoothstep(.515,.56,height);
        float angle=abs(normalize(cameraPosition-ground).y);
        float fresnel=.065+.87*pow(1.-angle,4.);
        vec2 ripples=texture2D(normalMap,vNormalMapUv*1.9+seconds*.002).rg-.5;
        vec2 reflected=screen+grain*mix(.085,.002,pool)+ripples*.006;
        vec2 dy=vec2(.001,.014)*(1.-pool);
        vec3 sheen=texture2D(yard,reflected).rgb*.5+.25*(texture2D(yard,reflected+dy).rgb+texture2D(yard,reflected-dy).rgb);
        outgoingLight*=mix(.68,.24,pool);
        outgoingLight+=sheen*mix(.18,1.,pool)*fresnel;
        #include <opaque_fragment>`);
  };

  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;
  const pixel={value:new T.Vector2()}, solar={value:new T.Vector3()};
  const uniforms={pixel,solar,studio:{value:false},source:{value:scene.texture},depthMap:{value:scene.depthTexture},
    bloom:{value:glow.texture},bright:{value:blur.texture},seconds:clock,range:{value:new T.Vector2(C.near,C.far)}};
  function pass(code){
    return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
      vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform sampler2D source,depthMap,bloom,bright;
        uniform vec2 pixel,range;uniform vec3 solar;uniform float seconds;varying vec2 st;
        float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
        float distanceAt(vec2 p){return range.x*range.y/(range.y-texture2D(depthMap,p).r*(range.y-range.x));}
        ${code}`});
  }
  const lightPass=pass(`void main(){
    vec3 color=vec3(0.);
    for(int i=-2;i<=2;i++){
      vec3 c=texture2D(source,st+vec2(float(i)*pixel.x*3.,0.)).rgb;
      color+=min(vec3(5.),max(c-.42,vec3(0.)))*.2;
    }
    vec2 delta=solar.xy-st;
    float dist=length(delta*vec2(pixel.y/pixel.x,1.));
    if(solar.z>0. && dist<.72){
      float visibility=0.;float noise=hash(gl_FragCoord.xy);
      for(int i=0;i<16;i++){
        vec2 sampleUV=st+delta*(float(i)+noise)/16.;
        visibility+=step(.99999,texture2D(depthMap,sampleUV).r);
      }
      color+=vec3(1.,.58,.26)*visibility*.125*exp(-dist*6.)*(1.-smoothstep(.34,.72,dist));
    }
    gl_FragColor=vec4(color,1.);
  }`);
  const blurPass=pass(`void main(){
    vec3 sum=vec3(0.);
    for(int i=-3;i<=3;i++)sum+=texture2D(bright,st+vec2(0.,pixel.y*3.*float(i))).rgb*(4.-abs(float(i)));
    gl_FragColor=vec4(sum/16.,1.);
  }`);
  const grade=pass(`uniform bool studio;
  void main(){
    if(studio){
      vec3 backdrop=vec3(0.);
      for(int i=0;i<12;i++){
        float a=float(i)*2.4;
        vec2 p=st+vec2(sin(a),cos(a))*pixel*sqrt(float(i))*1.8;
        backdrop+=min(texture2D(source,p).rgb,vec3(.78))/12.;
      }
      float sky=smoothstep(.05,.88,st.x);
      vec2 v=(st-vec2(.718,.5))*vec2(2.4,1.82);
      float focus=exp(-dot(v,v)*2.8);
      vec3 bg=vec3(.005,.012,.023)+backdrop*(.026+.18*sky);
      bg+=vec3(.011,.044,.063)*focus;
      bg*=1.-.6*smoothstep(.04,.57,abs(st.y-.5));
      gl_FragColor=vec4(bg,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)*.023;
      return;
    }
    float z=distanceAt(st),ao=0.;
    float noise=hash(gl_FragCoord.xy);
    // Paired horizons cancel on sloping surfaces; only darken nearby joints.
    if(z<45.){
      float radius=clamp(.34/z,4.*pixel.y,30.*pixel.y);
      for(int i=0;i<5;i++){
        float k=float(i)+noise;
        vec2 off=vec2(cos(k*2.4)*pixel.x/pixel.y,sin(k*2.4))*radius*(.17+.166*k);
        float a=z-distanceAt(st+off),b=z-distanceAt(st-off);
        float r=max(.004,length(off)*z);
        float h=a/sqrt(a*a+r*r)+b/sqrt(b*b+r*r);
        ao+=max(h-.06,0.)*(1.-smoothstep(.05,.8,max(abs(a),abs(b))));
      }
    }
    vec3 c=texture2D(source,st).rgb;
    vec3 left=texture2D(source,st-vec2(pixel.x,0.)).rgb;
    vec3 right=texture2D(source,st+vec2(pixel.x,0.)).rgb;
    vec3 up=texture2D(source,st+vec2(0.,pixel.y)).rgb;
    vec3 down=texture2D(source,st-vec2(0.,pixel.y)).rgb;
    vec2 edge=abs(vec2(up.g-down.g,left.g-right.g));
    float weight=smoothstep(.04,.35,length(edge)/(.12+c.g));
    vec3 filtered=mix(up+down,left+right,edge.x/(edge.x+edge.y+.0001))*.5;
    c=mix(c,filtered,.32*weight)*max(.46,1.-.099*ao);
    vec2 uv=st-.5;
    c+=texture2D(bloom,st).rgb*.24;
    c*=1.-.56*dot(uv,uv);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.91);
    c*=mix(vec3(.81,.96,1.09),vec3(1.08,1.,.94),smoothstep(.03,.62,c.g));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(hash(gl_FragCoord.xy+floor(seconds*24.))-.5)*.021;
  }`);
  function draw(material,out){quad.material=material;renderer.setRenderTarget(out);renderer.render(quad,ortho)}
  const size=new T.Vector2(),dir=V();
  let scale=1,slow=0,backdropTime=-Infinity;
  function render(now,dt){
    clock.value=now*.001;
    if(!supported){renderer.render(S,C);return}
    // Keep the internal resolution affordable on integrated GPUs.
    uniforms.studio.value=!$('menu').hidden;
    if(!uniforms.studio.value&&dt>.033)slow++;else slow=Math.max(0,slow-2);
    if(slow>45 && scale>.72){scale*=.85;slow=0}
    renderer.getDrawingBufferSize(size);
    const w=Math.max(1,Math.floor(size.x*scale)),h=Math.max(1,Math.floor(size.y*scale));
    if(scene.width!==w||scene.height!==h){
      scene.setSize(w,h);reflection.setSize(Math.ceil(w*.5),Math.ceil(h*.5));
      glow.setSize(Math.ceil(w/4),Math.ceil(h/4));blur.setSize(glow.width,glow.height);
      pixel.value.set(1/w,1/h);
      backdropTime=-Infinity;
    }
    if(uniforms.studio.value && now-backdropTime<260){draw(grade,null);return}
    backdropTime=uniforms.studio.value?now:-Infinity;
    C.updateMatrixWorld();C.getWorldDirection(dir);
    solar.value.copy(lightDir).multiplyScalar(100).add(C.position).project(C).multiplyScalar(.5).addScalar(.5);
    solar.value.z=roof?-1:dir.dot(lightDir);
    mirror.projectionMatrix.copy(C.projectionMatrix);mirror.projectionMatrixInverse.copy(C.projectionMatrixInverse);
    mirror.position.copy(C.position);mirror.position.y*=-1;dir.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(C.quaternion);mirror.up.y*=-1;
    mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const visible=gun.visible;gun.visible=false;floor.visible=false;
    renderer.setRenderTarget(reflection);renderer.render(S,mirror);
    gun.visible=visible;floor.visible=true;
    renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(scene);renderer.render(S,C);
    renderer.shadowMap.autoUpdate=true;
    if(!uniforms.studio.value){draw(lightPass,blur);draw(blurPass,glow)}
    draw(grade,null);
  }
  return render;
}
