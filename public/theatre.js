import {hall} from './hall.js'
import {perspective} from './acoustics.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {seats} from './shows.js'

const v=(...args)=>new T.Vector3(...args)
const lerp=T.MathUtils.lerp
const limit=T.MathUtils.clamp
const ease=x=>x*x*x*(x*(x*6-15)+10)
const screenWidth=12.6, screenHeight=screenWidth*9/16
const screenY=1.35+screenHeight/2
function texture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  return map
}
function grain(ctx,w,h,power){
  const pix=ctx.getImageData(0,0,w,h)
  for(let i=0;i<pix.data.length;i+=4){
    const n=(Math.random()-.5)*power
    for(let k=0;k<3;k++)pix.data[i+k]+=n
  }
  ctx.putImageData(pix,0,0)
}
// Share vertices across adjacent triangles. Bend the backrest normals
// analytically so the upholstery keeps smooth highlights with a lighter mesh.
function cushion(radius,bend=false){
  const src=new RoundedBoxGeometry(1,1,1,1,radius).attributes
  const pos=[],norm=[],uv=[],index=[],seen=new Map()
  for(let i=0;i<src.position.count;i++){
    const x=src.position.getX(i),y=src.position.getY(i),z=src.position.getZ(i)
    const u=src.uv.getX(i),v=src.uv.getY(i)
    const key=[x,y,z,u,v].join(',')
    if(!seen.has(key)){
      seen.set(key,pos.length/3)
      const n=new T.Vector3().fromBufferAttribute(src.normal,i)
      if(bend){
        pos.push(x*(.96+.065*y),y-.088*x*x,z-.56*x*x)
        n.x=(n.x+.176*x*n.y+1.12*x*n.z)/(.96+.065*y+.01144*x*x)
        n.y-=.065*x*n.x
        n.normalize()
      }else pos.push(x,y,z)
      norm.push(n.x,n.y,n.z)
      uv.push(u,v)
    }
    index.push(seen.get(key))
  }
  return new T.BufferGeometry().setIndex(index)
    .setAttribute('position',new T.Float32BufferAttribute(pos,3))
    .setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    .setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}
export function createRoom(stage,onSeat,onHover){
  const canvas=stage.querySelector('canvas')
  const film=stage.querySelector('#film')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
  renderer.setClearColor(0x090708)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(51,1,.025,85)
  const batches=new Map(),rect=new T.BoxGeometry(),dummy=new T.Object3D()
  const lit=(color,options={})=>new T.MeshLambertMaterial({color,map:options.map||null})
  const flat=(color,props={})=>new T.MeshBasicMaterial({color,...props})
  const gold=flat(0x94643c),light=flat(0xb38257),strip=flat(0x392820)
  const black=lit(0x161214),leather=lit(0x201617),steel=lit(0x80705a,{metalness:.4})
  const felt=texture(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#ddd2cb';ctx.fillRect(0,0,w,h);grain(ctx,w,h,62)
  })
  const projected=new T.Color(.04,.05,.06)
  const velvet=lit(0xffffff,{map:felt,roughness:.93})
  // Edge sheen on the pile and a softer shadow near each cushion seam.
  velvet.onBeforeCompile=shader=>{
    shader.uniforms.projected={value:projected}
    shader.vertexShader='varying vec3 localSeat;\nvarying vec3 house;\n'+shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      localSeat=position;
      house=(instanceMatrix*vec4(position,1.)).xyz;`)
    shader.fragmentShader='uniform vec3 projected; varying vec3 localSeat;\nvarying vec3 house;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);
      float edge=pow(1.-facing,3.);
      float aisle=exp(-.5*pow(abs(abs(house.x)-3.95),2.));
      float fill=.82+.24*cos(house.x*.71)+.18*cos(house.z*1.12);
      outgoingLight*=mix(.34,1.34,smoothstep(-.52,.5,localSeat.y))*fill;
      float depth=1./(1.+.007*house.z*house.z);
      float rim=smoothstep(.18,.5,localSeat.y);
      float selected=step(.19,vColor.g);
      outgoingLight+=vec3(1.,.47,.17)*aisle*.006*rim;
      outgoingLight+=edge*vec3(.035,.022,.02)*(.5+localSeat.y);
      outgoingLight+=projected*depth*(.011+rim*.176+edge*.385)*(.53+diffuseColor.rgb);
      outgoingLight+=selected*vec3(.37,.17,.028)*(.8+localSeat.y);

      #include <opaque_fragment>`)
  }

  const carpet=lit(0x271b1e,{map:felt})
  const rounded=cushion(.165),shell=cushion(.23,true)
  let seatBase=null
  function add(material,x,y,z,w,h,d,geometry=rect,color=0xffffff,tilt=0){
    const key=geometry.uuid+material.uuid
    if(!batches.has(key))batches.set(key,{geometry,material,parts:[]})
    dummy.position.set(x,y,z);dummy.rotation.set(tilt,0,0)
    dummy.scale.set(w,h,d);dummy.updateMatrix()
    const matrix=dummy.matrix.clone()
    if(seatBase)matrix.premultiply(seatBase.matrix)
    batches.get(key).parts.push({matrix,color:new T.Color(color),id:seatBase?.name})
  }
  const ambient=new T.HemisphereLight(0xefdaea,0x492c2c,.225)
  scene.add(ambient)
  const keyLight=new T.DirectionalLight(0xffbca3,.18)
  keyLight.position.set(-3,7,-6);scene.add(keyLight)
  const bounce=new T.DirectionalLight(0xebe1ff,.14)
  bounce.position.set(1,3,5);scene.add(bounce)
  const spill=hall({scene,add,lit,flat,texture,grain,rect,rounded,black,steel,leather,carpet,gold,light,strip,screenY,screenHeight,screenWidth,film})
  function seatNumber(ctx,w,h){
    ctx.fillStyle='#38231d';ctx.fillRect(0,0,w,h)
    ctx.strokeStyle='#b79762';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8)
  }
  const seatPick=[],numbers=[],shade=flat(0x0d090a)
  for(const [r,row] of [...'ABCDEFGHIJ'].entries()){
    const y=r*.32, z=4.8+r*1.32+(r>=8?.5:0)
    const start=z-.98-(r===8?.5:0),end=z+.34
    add(carpet,0,y-.2,(start+end)/2,17,.4,end-start+.02)
    for(const side of [-1,1]){
      for(const axis of [3.98,7.56]){
        add(strip,axis*side,y+.012,start+.015,.77,.018,.038)
        add(light,axis*side,y+.014,start+.015,.42,.022,.029)
        add(carpet,axis*side,y-.18,start-.16,.86,.17,.32)
        add(strip,axis*side,y-.094,start-.31,.72,.011,.019)
      }
      const label=texture(128,96,(ctx,w,h)=>{
        seatNumber(ctx,w,h);ctx.fillStyle='#ffd698';ctx.font='bold 65px Arial';ctx.textAlign='center';ctx.fillText(row,64,72)
      })
      const mark=new T.Mesh(new T.PlaneGeometry(.48,.36),flat(0xffffff,{map:label}))
      mark.position.set(side*7.39,y+.2,z-.45);mark.rotation.x=-1.12;scene.add(mark)
    }
  }
  const badge=texture(1024,1024,(ctx,w,h)=>{
    ctx.fillStyle='#261c1b';ctx.fillRect(0,0,w,h)
    ctx.textAlign='center';ctx.font='bold 38px Arial';ctx.fillStyle='#f8d190';ctx.lineWidth=3;ctx.strokeStyle='#ae7846'
    for(let i=0;i<seats.length;i++){
      const x=i%8*128,y=Math.floor(i/8)*60
      ctx.strokeRect(x+4,y+3,120,54)
      ctx.fillText(seats[i].id,x+64,y+44)
    }
  })
  const labels=[]
  const cup=new T.CylinderGeometry(1,1,1,10)
  for(const s of seats){
    seatBase=new T.Object3D()
    seatBase.name=s.id
    seatBase.position.set(s.x,s.y,s.z);seatBase.rotation.y=s.x*.038;seatBase.updateMatrix()
    const wide=s.r>7, w=wide?1.12:.826, height=wide?1.18:1.06
    const fabric=[0x832032,0x842133,0x93263a,0x9b2b3b,0xa62e3b,0x9e2734,0x832333,0x862333,0x681b2c,0x681b2c][s.r]
    add(shade,0,.007,-.13,w,.01,1)
    add(black,0,.22,-.12,w*.74,.41,.59)
    add(velvet,0,.5,-.195,w*.84,.19,.65,rounded,fabric)
    add(velvet,0,.725,.18,w*.94,height-.29,.23,shell,fabric,-.105)
    add(velvet,0,.73,.047,w*.74,.49,.09,shell,fabric,-.105)
    add(velvet,0,height-.02,.218,w*.97,.302,.31,shell,fabric,-.085)
    add(velvet,0,height-.018,.063,w*.71,.211,.075,shell,fabric,-.085)
    add(leather,0,height-.172,.207,w*.885,.019,.28,rect,0xffffff,-.085)
    add(leather,0,.706,.306,w*.805,.388,.052,shell,0xffffff,-.104)
    add(velvet,0,.712,.323,w*.76,.346,.038,shell,fabric,-.105)
    add(leather,0,.43,.245,w*.8,.105,.06)
    labels.push(seatBase.matrix.clone())
    for(const sign of [-1,1]){
      const arm=sign*(w*.5-.059)
      add(black,arm,.378,-.1,.103,.56,.52)
      add(leather,arm,.686,-.088,.119,.108,.67,rounded)
      add(steel,arm,.742,-.307,.057,.013,.057,cup)
      add(shade,arm,.75,-.307,.047,.012,.047,cup)
      add(velvet,sign*w*.407,.78,.13,.068,.51,.18,rect,fabric,-.12)
    }
    if(wide)add(velvet,0,.315,-.536,w*.8,.32,.17,rounded,fabric)
    seatPick.push(s)
  }
  seatBase=null
  const labelMesh=new T.InstancedMesh(new T.PlaneGeometry(.201,.094),flat(0xffffff,{map:badge}),labels.length)
  labelMesh.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      float idx=float(gl_InstanceID);
      vMapUv=vec2((mod(idx,8.)+uv.x)/8.,1.-(floor(idx/8.)+1.-uv.y)*60./1024.);`)
  }
  labels.forEach((mat,i)=>labelMesh.setMatrixAt(i,mat.multiply(new T.Matrix4().makeTranslation(0,.748,.358))))
  scene.add(labelMesh)
  let pickMesh
  const fabrics=[]
  for(const {geometry,material,parts} of batches.values()){
    const mesh=new T.InstancedMesh(geometry,material,parts.length)
    parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    if(material===velvet)fabrics.push({mesh,parts})
    scene.add(mesh)
  }
  pickMesh=new T.InstancedMesh(rect,shade,seats.length)
  seatPick.forEach((s,i)=>{
    dummy.position.set(s.x,s.y+.66,s.z-.006);dummy.rotation.set(0,s.x*.038,0)
    dummy.scale.set(s.r>=8?1.11:.823,1.04,.77);dummy.updateMatrix();pickMesh.setMatrixAt(i,dummy.matrix)
  })
  const ray=new T.Raycaster()
  let selected=[],booked=[],hover=null,mode='overview',focus=null,move=null,drag=null
  let width=1,height=1,yaw=0,pitch=0
  let scheduled=false
  function invalidate(){
    if(scheduled||move)return
    scheduled=true
    requestAnimationFrame(()=>{
      scheduled=false
      if(!move&&!document.hidden)draw()
    })
  }
  function repaint(){
    for(const {mesh,parts} of fabrics){
      parts.forEach(({id,color},i)=>mesh.setColorAt(i,booked.includes(id)?new T.Color(0x39363e):selected.includes(id)?new T.Color(0xffcb5c):hover===id?new T.Color(0xff8254):color))
      mesh.instanceColor.needsUpdate=true
    }
    invalidate()
  }
  const look=v(0,2.8,3)
  function pose(kind,s){
    const ratio=width/height
    if(kind==='seat'){
      const pos=v(s.x,s.y+1.19,s.z-.025)
      return [pos,v(0,screenY,0),limit(2*Math.atan((8.45+Math.abs(s.x)*.25)/(Math.hypot(pos.x,pos.z)*ratio))*180/Math.PI,55,105)]
    }
    if(kind==='orbit')return [v(-6.17,6.55,16.1),v(0,2.5,8.4),65]
    if(kind==='map')return [v(0,22,11.25),v(0,1.25,10.35),Math.max(46,2*Math.atan(.435/ratio)*180/Math.PI)]
    if(kind==='stage')return [v(-1.62,3.25,1.34),v(0,2.65,12.1),Math.max(54,2*Math.atan(.78/ratio)*180/Math.PI)]
    if(kind==='side')return [v(6.98,4.14,13.05),v(-.7,3.09,3.15),68]
    return [v(0,6.92,19.45),v(0,2.69,5.32),Math.max(53,2*Math.atan(.63/ratio)*180/Math.PI)]
  }
  function snap(kind,s){
    const [p,t,f]=pose(kind,s)
    camera.position.copy(p);look.copy(t);camera.fov=f;draw()
  }
  function draw(){
    camera.aspect=width/height;camera.updateProjectionMatrix()
    camera.lookAt(look)
    camera.rotation.order='YXZ'
    camera.rotation.y+=yaw
    camera.rotation.x=limit(camera.rotation.x+pitch,-1.565,1.48)
    camera.updateMatrixWorld()
    perspective(camera.position.x,camera.rotation.y)
    spill(camera.position.y)
    projected.copy(spill.mean)
    const mapGain=limit((camera.position.y-10)/10,0,1)
    ambient.intensity=.235+.81*mapGain
    bounce.intensity=.14+.38*mapGain
    keyLight.intensity=.18+.95*mapGain
    renderer.render(scene,camera)
    for(const {el,s} of numbers){
      const p=v(s.x,s.y+1.32,s.z+.2).project(camera)
      el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%'
      el.hidden=mode==='seat'||!!move||p.z>1||p.z<0
    }
  }
  // Budget the canvas from measured animation intervals. Never change the
  // canvas on every frame, and keep native layout and picking coordinates.
  let scale=1, renderRatio=1, slowMs=0,fastMs=0,previous=0
  function budget(time){
    const gap=time-previous
    previous=time
    if(film.paused||gap>120||gap<2||document.hidden)return
    slowMs=gap>24?slowMs+gap:Math.max(0,slowMs-gap)
    fastMs=gap<19?fastMs+gap:0
    const next=slowMs>330?Math.max(.74,scale-.13):fastMs>3500?Math.min(1,scale+.13):scale
    if(next!==scale){
      scale=next
      slowMs=fastMs=0
      renderer.setPixelRatio(renderRatio*scale)
    }
  }
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight
    renderRatio=Math.min(2,devicePixelRatio,1700/width,Math.sqrt(1500000/(width*height)))
    renderer.setPixelRatio(renderRatio*scale)
    renderer.setSize(width,height,false)
    if(!move)snap(mode,focus)
    else move.to=pose(mode,focus)
  }
  let imageTime=-1
  const project=()=>{
    if(!document.hidden&&!scheduled&&!move&&imageTime!==film.currentTime&&film.readyState>=2){
      imageTime=film.currentTime
      draw()
    }
    if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(project)
    else requestAnimationFrame(project)
  }
  if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(project)
  else requestAnimationFrame(project)
  function animate(time){
    const m=move
    if(!m)return
    const t=limit((time-m.start)/m.ms,0,1),a=ease(t)
    budget(time)
    if(m.track){
      // Ramp speed gently at both ends, with a constant pace in the aisle.
      const u=t-Math.sin(t*2*Math.PI)*.46/(2*Math.PI)
      m.track.getPoint(u,camera.position)
      const settle=T.MathUtils.smootherstep(u,0,.35)
      look.lerpVectors(m.t,m.to[1],settle)
      look.y-=Math.sin(Math.PI*u)*.58
      camera.fov=lerp(m.f,m.to[2],a)+Math.sin(Math.PI*u)*3
    }else{
      camera.position.lerpVectors(m.p,m.to[0],a)
      camera.position.y+=Math.sin(a*Math.PI)*m.lift
      camera.position.x+=Math.sin(a*Math.PI)*m.arc
      look.lerpVectors(m.t,m.to[1],a);camera.fov=lerp(m.f,m.to[2],a)
    }
    yaw=m.yaw*(1-a);pitch=m.pitch*(1-a)
    if(t===1)move=null
    draw()
    if(move)requestAnimationFrame(animate)
    else m.done?.()
  }
  function walk(s,done){
    if(!s)return
    go('seat',s)
    const m=move,side=s.x<0?-1:1,aisle=side*3.98
    const row=s.z-.46
    const points=[m.p]
    if(m.p.z<16||m.p.y>10)points.push(v(0,6.92,19.1))
    points.push(v(aisle*.64,5.62,18.82),v(aisle,4.62,18.18),
      v(aisle,4.31,16.38),v(aisle,3.96,14.53),v(aisle,3.59,12.84),
      v(aisle*.96,s.y+1.64,row+.12),v(aisle*.61,s.y+1.61,row),
      v(s.x,s.y+1.52,row+.08),m.to[0])
    m.track=new T.CatmullRomCurve3(points,false,'centripetal')
    m.done=done
    m.ms=matchMedia('(prefers-reduced-motion:reduce)').matches?1:6550
  }
  function go(kind,s){
    if(kind==='seat'&&!s)return
    const distance=camera.position.distanceTo(pose(kind,s)[0])
    if(typeof stopInertia==='function')stopInertia()
    mode=kind;focus=s;hover=null
    const pending=!!move
    move={p:camera.position.clone(),t:look.clone(),f:camera.fov,yaw,pitch,to:pose(kind,s),arc:kind==="seat"?limit(-s.x*.13,-.72,.72):kind==="stage"?-.8:0,lift:Math.min(distance*.128,1.65),start:performance.now(),ms:matchMedia('(prefers-reduced-motion:reduce)').matches?1:limit(710+distance*43,685,1500)}
    if(!pending)requestAnimationFrame(animate)
    onHover(null)
  }
  function pick(e){
    if(mode==='seat'||move)return
    const b=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((e.clientX-b.left)/width*2-1,1-(e.clientY-b.top)/height*2),camera)
    const hit=ray.intersectObject(pickMesh,false)[0]
    return hit&&seatPick[hit.instanceId]
  }
  const fingers=new Map()
  let inertia,velocityX=0,velocityY=0,pinch=null
  function stopInertia(){cancelAnimationFrame(inertia);velocityX=0;velocityY=0}
  const span=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  function orbit(dx,dy){
    const center=v(0,2.53,10.45)
    const diff=camera.position.clone().sub(center)
    const phi=Math.atan2(diff.x/7.54,diff.z/8.45)+dx
    const rise=limit(camera.position.y+dy*8,4.4,8.48)
    camera.position.set(Math.sin(phi)*7.54,rise,10.45+Math.cos(phi)*8.45)
    look.copy(center)
  }
  function turn(dx,dy){
    if(mode==='orbit')orbit(dx,dy)
    else{
      yaw=(yaw+dx+Math.PI*3)%(Math.PI*2)-Math.PI
      pitch=limit(pitch+dy,-1.28,1.44)
    }
    invalidate()
  }
  function glide(){
    if(move||drag)return
    velocityX*=.81;velocityY*=.81
    if(Math.abs(velocityX)+Math.abs(velocityY)<.0005)return
    turn(velocityX,velocityY);inertia=requestAnimationFrame(glide)
  }
  canvas.onpointerdown=e=>{
    if(move)return
    stopInertia()
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===2){
      pinch={base:Math.max(1,span()),fov:camera.fov}
      drag=null
    }else if(fingers.size===1)drag={x:e.clientX,y:e.clientY,shift:false}
  }
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size>=2&&pinch){
      camera.fov=limit(pinch.fov*pinch.base/Math.max(1,span()),27,108);invalidate();return
    }
    if(drag){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(Math.abs(dx)+Math.abs(dy)>4)drag.shift=true
      if(drag.shift){
        const gain=mode==='orbit'?3.7:2.3
        velocityX=limit(dx/width*gain,-.12,.12);velocityY=limit(dy/height*1.65,-.09,.09)
        turn(dx/width*gain,dy/height*1.65)
        drag.x=e.clientX;drag.y=e.clientY;drag.time=performance.now()
        onHover(null)
      }
      return
    }
    if(e.pointerType!=='mouse')return
    const s=pick(e)
    if(hover!==s?.id){hover=s?.id;repaint()}
    canvas.style.cursor=s?'pointer':'grab'
    onHover(s,e)
  }
  canvas.onpointerleave=()=>{hover=null;onHover(null);repaint()}
  canvas.onpointercancel=()=>{drag=null;pinch=null;fingers.clear();stopInertia()}
  canvas.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(fingers.size<2)pinch=null
    if(drag&&!drag.shift){
      const s=pick(e)
      if(s)onSeat(s)
    }else if(drag&&performance.now()-drag.time<85&&!matchMedia('(prefers-reduced-motion:reduce)').matches)inertia=requestAnimationFrame(glide)
    drag=null
  }
  canvas.ondblclick=()=>{if(!move)go(mode,focus)}
  canvas.onkeydown=e=>{
    if(move)return
    const steps={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]}
    if(steps[e.key]){e.preventDefault();turn(...steps[e.key])}
    if(e.key==='Home')go(mode,focus)
    if(['+','-','='].includes(e.key)){camera.fov=limit(camera.fov+(e.key==='-'?5:-5),26,110);invalidate()}
  }
  canvas.onwheel=e=>{
    if(move)return
    e.preventDefault()
    camera.fov=limit(camera.fov+e.deltaY*.025,26,110);invalidate()
  }
  canvas.addEventListener('webglcontextrestored',()=>{imageTime=-1;resize()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)invalidate()})
  new ResizeObserver(resize).observe(stage);resize()
  function locate(id){
    const s=seats.find(s=>s.id===id)
    if(!s)return null
    const p=v(s.x,s.y+1,s.z+.18).project(camera)
    const b=canvas.getBoundingClientRect()
    return [b.left+(p.x+1)*width*.5,b.top+(1-p.y)*height*.5]
  }
  return {go,draw,walk,locate,get tint(){return spill.mean.toArray().map(c=>Math.min(235,Math.round(55+174*Math.sqrt(c)))).join(",")},get moving(){return !!move},get mode(){return mode},
    mark(ids,taken){
      selected=ids;booked=taken
      numbers.splice(0).forEach(n=>n.el.remove())
      for(const id of selected){
        const el=document.createElement('span');el.className='marker';el.textContent=id
        stage.append(el);numbers.push({el,s:seats.find(s=>s.id===id)})
      }
      repaint()
    }}
}
