import {palette} from './projection.js'
import * as T from 'three'
export function hall({scene,add,lit,flat,texture,grain,rect,rounded,black,steel,leather,carpet,gold,light,strip,screenY,screenHeight,screenWidth,film}){
  const videoMap=new T.VideoTexture(film)
  videoMap.colorSpace=T.SRGBColorSpace
  const movie=new T.Mesh(new T.PlaneGeometry(screenWidth,screenHeight),flat(0xffffff,{map:videoMap,toneMapped:false}))
  const title=texture(1280,720,(ctx,w,h)=>{
    const wash=ctx.createRadialGradient(640,330,10,640,330,650)
    wash.addColorStop(0,'#14473c');wash.addColorStop(1,'#020909')
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
    ctx.textAlign='center'
    ctx.strokeStyle='#b09c6099'
    for(const r of [235,248,297]){
      ctx.beginPath();ctx.arc(640,360,r,0,Math.PI*2);ctx.stroke()
    }
    ctx.fillStyle='#f8dfa5';ctx.font='500 34px Georgia';ctx.fillText('A V E N G E R S',640,280)
    ctx.font='bold 122px Georgia';ctx.fillText('DOOMSDAY',640,419)
    ctx.fillStyle='#b9d7c4';ctx.font='26px Arial';ctx.fillText('N O C T U R N E     /     S C R E E N   0 2',640,510)
  })
  movie.material.map=title
  movie.position.set(0,screenY,.09)
  scene.add(movie)
  const soft=texture(192,192,(c,w,h)=>{
    const g=c.createRadialGradient(96,96,0,96,96,96)
    for(const [k,a] of [[0,1],[.07,.62],[.26,.23],[.55,.058],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
  const pool=(x,y,z,w,h,color,intensity)=>{
    const obj=new T.Sprite(new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color,opacity:intensity}))
    obj.position.set(x,y,z);obj.scale.set(w,h,1);scene.add(obj)
    return obj.material
  }

  const glow=lit(0x322e30),brass=lit(0x99734b,{metalness:.42,roughness:.43})
  const ebony=lit(0x201b1b)
  const panel=flat(0xffffff,{map:texture(640,1280,(c,w,h)=>{
    c.fillStyle='#26242a';c.fillRect(0,0,w,h)
    for(let i=0;i<640;i+=12){
      c.fillStyle='#09090c';c.fillRect(i,0,4,h)
      c.fillStyle='#39363c';c.fillRect(i+4,0,2,h)
    }
    grain(c,w,h,10)
  })})
  const roof=flat(0x0a090c),rib=flat(0x100e12),cove=flat(0x0f0e11),pin=flat(0x080808)
  const stars=[]
  for(let i=0;i<850;i++)stars.push((Math.random()-.5)*11,9.47,Math.random()*20)
  const starMesh=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0x463944,size:.012}))
  scene.add(starMesh)
  add(roof,0,9.9,10,18,.15,22)
  for(let j=0;j<11;j++){
    add(rib,0,9.65,j*2,17.2,.12,.046)
    for(const x of [-6.48,-5.95,5.95,6.48])add(pin,x,9.4,j*2,.084,.024,.084)
  }
  add(black,0,4.8,-.36,18,12,.5)
  add(ebony,0,screenY,-.06,13.06,screenHeight+.42,.15)
  add(flat(0x030303),0,screenY,.03,12.98,screenHeight+.32,.06)

  add(carpet,0,-.275,10,18,.5,23)
  for(let j=0;j<3;j++){
    add(ebony,0,.16+j*.18,1.08-j*.31,16.4,.32,2.12-j*.62)
    add(strip,0,.30+j*.18,2.15-j*.62,16.4,.022,.022)
  }
  for(const side of [-1,1]){
    for(const [x,y] of [[5.68,9.64],[6.78,9.45],[7.86,9.24]]){
      add(roof,x*side,y,10,.99,.25,21)
      add(cove,(x-.497)*side,y-.08,10,.023,.044,21)
    }
    for(let i=0;i<18;i++){
      const x=6.55+i*.105,z=.16+.055*Math.cos(i*1.5)
      add(i%4===0?brass:leather,side*x,4.87,z,.092,9.6,.18)
    }
    for(let j=0;j<5;j++){
      const z=j*4+2
      add(panel,side*8.57,4.86,z,.14,9.78,3.96)
      add(black,side*8.42,4.8,z-2,.24,9.62,.21)
      add(brass,side*8.24,4.8,z-2,.045,9.42,.031)
      add(ebony,side*8.28,5.38,z,.34,2.97,.53,rounded)
      for(const k of [-1,1]){
        add(brass,side*8.07,5.38,z+k*.235,.12,2.77,.044)
        add(glow,side*8.05,5.38,z+k*.138,.065,1.62,.055,rounded)
      }
      add(glow,side*8.025,5.38,z,.082,2.47,.073,rounded)

      for(const y of [9.07,8.93,1.1+j*.63])add(strip,side*8.33,y,z,.028,.025,4)
      add(black,side*8.23,7.54,z-1.24,.47,.92,.67,rounded)
      add(ebony,side*7.985,7.54,z-1.24,.02,.81,.55)
      for(const y of [7.35,7.75]){
        const bass=new T.Mesh(new T.CircleGeometry(y<7.5?.17:.1,20),flat(0x080709))
        bass.rotation.y=-side*Math.PI/2;bass.position.set(7.97*side,y,z-1.24);scene.add(bass)
      }
    }
  }
  const back=flat(0xffffff,{map:texture(1536,768,(c,w,h)=>{
    c.fillStyle='#171214';c.fillRect(0,0,w,h)
    for(let x=0;x<w;x+=15){c.fillStyle='#09090b';c.fillRect(x,0,5,h)}
    const g=c.createRadialGradient(768,290,0,768,290,616)
    g.addColorStop(0,'#352e381c');g.addColorStop(1,'#36180b00')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.textAlign='center';c.fillStyle='#e4bf87';c.font='58px Georgia'
    c.fillText('N O C T U R N E',768,310)
    c.font='20px Arial';c.fillText('S  C  R  E  E  N        0  2',768,364)
    grain(c,w,h,11)
  })})
  add(back,0,5,20.19,18,10,.2)
  add(black,0,7.74,19.96,3,.87,.36)
  add(flat(0xf0faff),0,7.74,19.75,.185,.148,.05)
  pool(0,7.74,19.6,2.2,1.4,0xb7dbff,.84)
  const exit=flat(0xffffff,{map:texture(256,80,(c,w,h)=>{
    c.fillStyle='#123b30';c.fillRect(0,0,w,h);c.fillStyle='#abffd8';c.font='bold 57px Arial';c.textAlign='center';c.fillText('EXIT',128,62)
  })})
  for(const side of [-1,1]){
    add(carpet,0,2.7,18.95,17,.35,2.4)
    add(black,side*5.96,4.27,19.94,2.06,2.9,.25)
    add(exit,side*5.96,6.04,19.78,.94,.3,.06)
    for(const sign of [-1,1]){
      add(ebony,side*5.96+sign*.482,4.26,19.8,.944,2.76,.07)
      add(brass,side*5.96+sign*.482,4.12,19.71,.7,.055,.075)
    }
    for(let k=0;k<3;k++)add(strip,side*(7.36+k*.17),5.9,19.85,.034,4.55,.03)
  }
  // Four areas of the projection illuminate the corresponding parts of the room.
  // Values stay linear through the lighting calculation, before display conversion.
  const corners=Array.from({length:4},()=>new T.Color(0,0,0))
  function bounce(material,amount,sidewall=false){
    const prev=material.onBeforeCompile.bind(material)
    material.onBeforeCompile=shader=>{
      prev(shader)
      shader.uniforms.screenLight={value:corners}
      shader.vertexShader='varying vec3 roomCoord;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        roomCoord=(instanceMatrix * vec4(transformed,1.)).xyz;
        #include <project_vertex>`)
      shader.fragmentShader='varying vec3 roomCoord; uniform vec3 screenLight[4];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float z=max(0.,roomCoord.z);
        float brightness=1./(1.+.082*z+.009*z*z);
        float across=clamp(.5+roomCoord.x/(15.+z*.64),0.,1.);
        float down=clamp(.5+(4.9-roomCoord.y)/(9.3+z*.32),0.,1.);
        vec3 reflected=mix(mix(screenLight[0],screenLight[1],across),mix(screenLight[2],screenLight[3],across),down);
        ${sidewall?'float hot=exp(-0.083*pow(abs(roomCoord.y-4.9),2.)); outgoingLight*=.048; reflected*=mix(.085,1.,hot)*(.095+diffuseColor.r*21.)*(.58+1.07*exp(-.21*z));':''}
        outgoingLight+=reflected*brightness*${amount.toFixed(4)};
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey=()=>material.uuid
  }
  bounce(panel,.178,true)
  bounce(roof,.052)
  bounce(rib,.092)
  bounce(cove,.082)
  bounce(ebony,.035)
  bounce(brass,.108)
  bounce(glow,.068)
  bounce(carpet,.028)
  bounce(leather,.017)
  // A soft falloff immediately outside the screen frame, behind the film.
  const halo=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{tints:{value:corners}},
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 tints[4];varying vec2 coord;
    void main(){
      vec2 p=abs(coord-.5)*vec2(17.,10.);
      float edge=length(max(p-vec2(6.3,3.54),0.));
      vec3 tint=mix(mix(tints[2],tints[3],coord.x),mix(tints[0],tints[1],coord.x),coord.y);
      gl_FragColor=vec4(sqrt(tint)*.62,exp(-edge*1.22));
    }`
  })
  const haze=new T.Mesh(new T.PlaneGeometry(17,10),halo)
  haze.position.set(0,screenY,.072);scene.add(haze)
  const reflect=new T.DirectionalLight(0xd5dcff,2.05)
  reflect.position.set(0,4,-6);scene.add(reflect)
  // A soft projection cone seen from off-axis. Its two ends share the
  // physical projector and screen coordinates, including when orbiting.
  const average=new T.Color(0,0,0)
  const beam=new T.ShaderMaterial({
    side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,uniforms:{tints:{value:corners}},
    vertexShader:`varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform vec3 tints[4];varying vec2 st;
      void main(){
        float x=st.x, t=st.y;
        vec3 col=mix(mix(tints[0],tints[1],x),mix(tints[2],tints[3],x),.38);
        float profile=smoothstep(0.,.19,min(x,1.-x))*smoothstep(0.,.17,t);
        float offAxis=smoothstep(.35,4.5,abs(cameraPosition.x)+abs(cameraPosition.y-4.9-cameraPosition.z*.145));
        float shafts=.81+.12*cos(32.*x)+.07*cos(67.*x+.4);
        gl_FragColor=vec4(sqrt(col),(.013+.032*offAxis)*profile*shafts/(1.15-t));
      }`
  })
  const cone=new T.PlaneGeometry(1,1,24,1)
  const pos=cone.attributes.position,uv=cone.attributes.uv
  for(let i=0;i<pos.count;i++){
    const t=uv.getY(i),x=uv.getX(i)*2-1
    pos.setXYZ(i,x*(6.28-6.20*t),screenY+(7.74-screenY)*t,.14+t*19.46)
  }
  const shafts=new T.Mesh(cone,beam)
  scene.add(shafts)
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const end=palette.length/12-1
  const channel=(a,b,t,c)=>palette[a+c]+(palette[b+c]-palette[a+c])*t
  let last=-1
  const update=y=>{
    roof.visible=rib.visible=pin.visible=cove.visible=starMesh.visible=y<9.15
    shafts.visible=y<9.15
    movie.material.map=film.readyState>=2&&!film.error?videoMap:title
    if(film.paused&&film.readyState>=2)videoMap.needsUpdate=true
    const time=film.currentTime+(film.projectionOffset||0)
    if(film.readyState<2||time===last)return
    const dt=Math.abs(time-last)
    const blend=still.matches&&last>=0&&dt<.5?1-Math.exp(-dt*3):1
    last=time
    const frame=Math.min(end,time*24),index=Math.floor(frame),t=frame-index
    average.setRGB(0,0,0)
    for(let i=0;i<4;i++){
      const a=index*12+i*3,b=index<end?a+12:a
      const r=channel(a,b,t,0),g=channel(a,b,t,1),blue=channel(a,b,t,2)
      const gray=(.213*r+.715*g+.072*blue)*.36
      const color=corners[i]
      color.r+=(Math.max(0,r*1.36-gray)-color.r)*blend
      color.g+=(Math.max(0,g*1.36-gray)-color.g)*blend
      color.b+=(Math.max(0,blue*1.36-gray)-color.b)*blend
      average.add(color)
    }
    average.multiplyScalar(.25)
    reflect.color.copy(average)
    back.color.setRGB(.22,.21,.24).lerp(average,.5)
  }
  update.mean=average
  return update
}
