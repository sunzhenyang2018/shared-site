import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

export const PI = Math.PI
export const V = (x, y, z) => new T.Vector3(x, y, z)
export const material = (color, options) => new T.MeshStandardMaterial({color, roughness: .73, ...options})
const materials = new Map()
function paint(color) {
  if (color?.isMaterial) return color
  if (!materials.has(color)) materials.set(color, material(color))
  return materials.get(color)
}
export function add(parent, obj, x=0, y=0, z=0, turn=0) {
  obj.position.set(x, y, z)
  obj.rotation.y = turn
  parent.add(obj)
  return obj
}
export const group = (parent, ...args) => add(parent, new T.Group(), ...args)
export function mesh(parent, geometry, color, ...args) {
  const obj = new T.Mesh(geometry, paint(color))
  obj.castShadow = obj.receiveShadow = true
  return add(parent, obj, ...args)
}
export function box(p, color, w,h,d, x,y,z, radius=0) {
  const geo = radius ? new RoundedBoxGeometry(w,h,d,2,radius) : new T.BoxGeometry(w,h,d)
  return mesh(p,geo,color,x,y,z)
}
export function plane(p, color, w,h, x,y,z, flat=false) {
  const obj=mesh(p,new T.PlaneGeometry(w,h),color,x,y,z)
  obj.castShadow = false
  if(flat) obj.rotation.x = -PI/2
  return obj
}
export function cyl(p, color, r,h,x,y,z, rt=r, sides=32) {
  return mesh(p,new T.CylinderGeometry(rt,r,h,sides),color,x,y,z)
}
export function cord(p, color, r, points) {
  const path = new T.CatmullRomCurve3(points.map(a=>V(...a)))
  return mesh(p, new T.TubeGeometry(path,points.length*5,r,8),color)
}
export function bar(p, color, radius, start, end) {
  const a=V(...start), b=V(...end), mid=a.clone().lerp(b,.5)
  const tube=cyl(p,color,radius,a.distanceTo(b),...mid.toArray(),radius,12)
  tube.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize())
  return tube
}
export function texture(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  const c=canvas.getContext('2d')
  draw(c,w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=4
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export const printed = (map, options={}) => material(0xffffff,{map,...options})
export function label(p, text, w,h, x,y,z, bg, fg, font='bold 68px Arial') {
  const map=texture(Math.round(100*w/h),100,(c,W,H)=>{
    c.fillStyle=bg; c.fillRect(0,0,W,H)
    c.font=font; c.textAlign='center'; c.textBaseline='middle'
    c.fillStyle=fg; c.fillText(text,W/2,52,W*.94)
  })
  return plane(p,printed(map),w,h,x,y,z)
}

let seed=121
export function random() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
}
export function surface(color, grain=0, amount=18) {
  const map=texture(1024,512,(c,w,h)=>{
    c.fillStyle=color; c.fillRect(0,0,w,h)
    const im=c.getImageData(0,0,w,h)
    const lines=Array.from({length:h*3},()=>random()-.5)
    for(let y=0; y<h; y++) for(let x=0; x<w; x++){
      const v=y+6*Math.sin(x*.007+y*.017)+2*Math.sin(x*.012-y*.03)
      const fiber=grain*(Math.sin(.22*v)*3+Math.sin(.09*v)*4+Math.cos(1.55*v)*2+lines[Math.floor(v+10)]*14)
      const n=(random()-.5)*amount+fiber
      for(let i=0;i<3;i++) im.data[(w*y+x)*4+i]+=n
    }
    c.putImageData(im,0,0)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return printed(map,{bumpMap:map,bumpScale:grain?.00075:.00026})
}

// Soft occlusion under small props complements the directional shadow map.
const halo=texture(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff'); g.addColorStop(.48,'#ffffffa8'); g.addColorStop(1,'#ffffff00')
  c.fillStyle=g; c.fillRect(0,0,w,h)
})
export function shade(p,x,z,w,d,opacity=.72,y=.0005) {
  const mat=new T.MeshBasicMaterial({map:halo,transparent:true,color:0x120802,opacity,depthWrite:false})
  return plane(p,mat,w,d,x,y,z,true)
}
export function glow(p,x,y,z,size,color,amount) {
  const mat=new T.SpriteMaterial({map:halo,color,opacity:amount,blending:T.AdditiveBlending,depthWrite:false})
  const obj=add(p,new T.Sprite(mat),x,y,z)
  obj.scale.setScalar(size)
  return obj
}

function roundPoints(w,h,r) {
  const points=[]
  for(let i=0;i<4;i++) for(let j=0;j<=8;j++){
    const angle=PI/2*(i+j/8)
    points.push([(i===0||i===3?1:-1)*(w/2-r)+r*Math.cos(angle),
      (i<2?1:-1)*(h/2-r)+r*Math.sin(angle)])
  }
  return points
}
// Four rings join the curved glass to the recessed, injection-moulded bezel.
function trim(p,color,outer,inner) {
  const points=[], indices=[]
  for(const [w,h,r,z,y] of [outer,inner]){
    for(const [u,v] of roundPoints(w,h,r)) points.push(u,v+y,z)
  }
  const n=points.length/6
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    indices.push(i,j,i+n,j,j+n,i+n)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(points.filter((_,i)=>i%3!==2).map(v=>v*2+.5),2))
  geo.setIndex(indices); geo.computeVertexNormals()
  return mesh(p,geo,color)
}

export function computer(scene) {
  const pc=group(scene)
  const shell=surface("#ded2b5",0,12), dark=0x504a3f
  shade(pc,0,-.16,.74,.62,.9)
  box(pc,0x3e3830,.36,.012,.296,0,.007,-.164,.005)
  box(pc,shell,.371,.047,.302,0,.033,-.164,.014)
  cyl(pc,0x948a76,.133,.056,0,.06,-.164)
  const face=group(pc,0,.279,0)
  face.rotation.x=-.111
  box(face,0xb2a891,.432,.331,.306,0,.003,-.27,.036)
  box(face,shell,.495,.383,.14,0,-.012,-.102,.018)
  box(face,0x958974,.49,.38,.007,0,-.012,-.106,.003)
  box(face,shell,.508,.397,.086,0,-.012,-.055,.014)
  const outside=[.505,.394,.013,-.022,-.012], rim=[.497,.386,.011,.003,-.012]
  const slot=[.453,.337,.022,.003,0], inside=[.435,.317,.023,-.009,0]
  trim(face,shell,outside,rim);trim(face,shell,rim,slot)
  trim(face,0xb4a68e,slot,inside)
  trim(face,0x262623,inside,[.427,.309,.022,-.010,0])
  box(face,0x171a1a,.434,.316,.002,0,0,-.010,.001)
  for(let i=0;i<10;i++) {
    box(face,dark,.003,.017,.001,-.116+i*.006,-.184,.0032,.00045)
  }
  for(let i=0;i<18;i++){
    box(face,0x645d4d,.004,.001,.063,(i-8.5)*.013,.1796,-.097)
  }
  box(face,0x736d60,.073,.019,.003,-.188,-.184,.004,.001)
  label(face,'TRINITRON',.069,.015,-.188,-.184,.0056,'#403d35','#f6f4da','bold 60px Arial')
  for(let i=0;i<4;i++){
    const x=.072+i*.024
    box(face,dark,.017,.01,.003,x,-.185,.004,.001)
    box(face,0xb6ac97,.015,.008,.006,x,-.185,.005,.001)
  }
  box(face,0x575345,.033,.02,.004,.207,-.184,.004,.002)
  box(face,shell,.03,.017,.007,.207,-.184,.006,.002)
  box(face,new T.MeshBasicMaterial({color:0xadff55}),.009,.004,.002,.172,-.184,.005)
  glow(face,.172,-.184,.009,.035,0xbaff33,.5)
  const note=group(face,.249,-.113,.011)
  note.rotation.z=-.116
  const paper=smiling=>texture(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#ffdf71');g.addColorStop(.34,'#fff18c');g.addColorStop(1,'#ffe582')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.strokeStyle='#403327';c.lineWidth=8;c.lineCap='round'
    c.beginPath()
    c.moveTo(93,85);c.lineTo(92,113)
    c.moveTo(163,87);c.lineTo(160,114)
    if(smiling){
      c.moveTo(64,141);c.bezierCurveTo(87,198,152,215,199,144)
    }else{
      c.moveTo(74,172);c.lineTo(184,166)
    }
    c.stroke()
  })
  const faces=[paper(true),paper(false)]
  const sticker=plane(note,printed(faces[0],{side:T.DoubleSide}),.069,.069,0,0,0)
  sticker.castShadow=true;sticker.rotation.x=-.115
  note.userData.target='note'
  note.userData.change=deadpan=>{sticker.material.map=faces[Number(deadpan)]}
  // Anchor of the accessible HTML display, in metres.
  const screen=group(face,0,0,-.0085)
  return {pc,screen,note}
}

export function lamp(scene) {
  const p=group(scene,-.665,0,-.38)
  const enamel=material(0x32463b,{roughness:.33,metalness:.25}), brass=material(0xad7841,{metalness:.5})
  shade(p,0,0,.29,.26)
  cyl(p,0x181b17,.091,.012,0,.008,0)
  cyl(p,enamel,.091,.024,0,.025,0,.072)
  cyl(p,brass,.025,.04,0,.053,0)
  const joints=[[0,.058,0],[-.072,.324,.042],[.194,.502,.07]]
  for(let i=0;i<2;i++){
    const [a,b]=joints.slice(i,i+2)
    bar(p,enamel,.009,a,b)
    bar(p,enamel,.005,[a[0]-.019,a[1],a[2]],[b[0]-.019,b[1],b[2]])
  }
  for (const joint of joints) cyl(p,brass,.018,.038,...joint).rotation.x=PI/2
  const head=group(p,.209,.468,.082)
  head.rotation.z=.42;head.rotation.x=-.32
  cyl(head,enamel,.039,.065,0,.01,0,.03)
  cyl(head,brass,.043,.008,0,-.02,0)
  cyl(head,enamel,.097,.082,0,-.062,0,.04,48)
  cyl(head,enamel,.098,.016,0,-.108,0,.097,48)
  const diffuser=cyl(head,material(0xffe2ad),.095,.002,0,-.117,0)
  const light=add(head,new T.PointLight(0xffbc69,1,.94,1.65),0,-.15,0)
  const bloom=glow(head,0,-.15,0,.32,0xffb243,.37)
  light.castShadow=true
  light.shadow.mapSize.set(512,512)
  light.shadow.camera.near=.018
  light.shadow.camera.far=1.05
  light.shadow.bias=-.00024
  light.shadow.normalBias=.0012
  function set(on){
    light.intensity=on?.52:0
    diffuser.material.emissive.setHex(on?0xffe2a2:0)
    bloom.visible=on
  }
  set(true)
  return {p,set}
}
