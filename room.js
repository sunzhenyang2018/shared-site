import * as T from './vendor/three.module.min.js'
import { PI, V, group, add, box, plane, cyl, bar, cord, label, material, shade, surface, texture, printed, random } from './models.js'

const walnut=surface('#81462a',1.35), trim=surface('#53331f',1)
const graphite=0x2a2822
const calendarPaper='#ede2c4'

function drawCalendar(canvas,date) {
  const c=canvas.getContext('2d'), w=canvas.width
  const year=date.getFullYear(), month=date.getMonth(), today=date.getDate()
  const offset=new Date(year,month,1).getDay()
  const days=new Date(year,month+1,0).getDate()
  const ink='#262623', red='#a02d1c'
  c.fillStyle=calendarPaper
  c.fillRect(0,0,w,canvas.height)

  // Keep today's number visible above the lamp even in the last week of a month.
  c.textAlign='left'
  c.fillStyle=ink
  c.font='bold 55px Arial'
  c.fillText(date.toLocaleString('en-US',{month:'long'}).toUpperCase(),25,88,359)
  c.font='bold 33px Georgia'
  c.fillText(String(year),27,129)
  c.font='bold 26px Arial'
  c.fillText(date.toLocaleString('en-US',{weekday:'long'}).toUpperCase(),124,128)
  c.textAlign='right'
  c.fillStyle=red
  c.font='bold 108px Arial'
  c.fillText(String(today),w-24,128,122)
  c.fillRect(25,145,w-50,5)

  const col=(w-50)/7, row=375/Math.ceil((offset+days)/7)
  const center=i=>25+(i%7+.5)*col
  c.textAlign='center'
  c.font='bold 25px Arial'
  for(const [i,label] of ['SUN','MON','TUE','WED','THU','FRI','SAT'].entries()){
    c.fillStyle=i===0?red:ink
    c.fillText(label,center(i),184)
  }
  c.font='bold 39px Georgia'
  for(let n=1;n<=days;n++){
    const cell=offset+n-1, x=center(cell), y=200+Math.floor(cell/7)*row
    c.fillStyle='#9e9075'
    c.fillRect(x-col/2+3,y,col-6,2)
    c.fillStyle=cell%7===0?red:ink
    c.fillText(String(n),x,y+row/2+13)
  }
  const cell=offset+today-1, x=center(cell), y=200+(Math.floor(cell/7)+.5)*row
  c.strokeStyle='#cc190c'
  c.lineWidth=8
  c.lineCap='round'
  c.beginPath()
  c.moveTo(x+20,y-23)
  c.bezierCurveTo(x-18,y-45,x-51,y+13,x-17,y+26)
  c.bezierCurveTo(x+19,y+41,x+54,y-28,x+10,y-30)
  c.stroke()
}

function notes(scene) {
  const p=group(scene,-.615,.446,-.672)
  box(p,trim,.924,.594,.038,0,0,0,.004)
  const cork=surface('#926344',0,89)
  cork.map.repeat.set(2,2)
  box(p,cork,.891,.561,.012,0,0,.022)
  const sheet=(x,y,w,h,angle,color,draw)=>{
    const node=group(p,x,y,.029+random()*.003)
    node.rotation.z=angle
    const map=texture(540,Math.round(540*h/w),(c,W,H)=>{
      c.fillStyle=color; c.fillRect(0,0,W,H)
      draw?.(c,W,H)
    })
    plane(node,printed(map),w,h,0,0,0).castShadow=true
    cyl(node,random()<.6?0x9c3024:0x354d50,.006,.008,0,h*.46,.004).rotation.x=PI/2
    return map
  }
  sheet(-.024,.022,.286,.395,.043,'#e2dabd',(c,w,h)=>{
    c.fillStyle='#282725';c.font='bold 48px Times';c.fillText('NEUROGLIA',30,67)
    c.fillRect(30,84,w-60,3)
    function branch(x,y,a,n){
      if(!n)return
      let xx=x+Math.cos(a)*n*7,yy=y+Math.sin(a)*n*7
      c.lineWidth=n*.87;c.strokeStyle='#343635'
      c.beginPath(); c.moveTo(x,y);c.quadraticCurveTo(x+random()*14-7,y,xx,yy);c.stroke()
      branch(xx,yy,a+random()-.54,n-1)
      if(random()>.23)branch(xx,yy,a+random()*1.83-.95,n-1)
    }
    for(let i=0;i<14;i++)branch(w/2,338,i*.45,6)
    c.beginPath();c.arc(270,338,12,0,2*PI);c.fill()
    for(let i=0;i<13;i++)for(let k=0;k<2;k++)c.fillRect(30+k*245,570+11*i,170+random()*58,4)
  })
  const calendar=sheet(.29,.089,.195,.25,-.105,calendarPaper)
  let lastDay
  function updateCalendar(date=new Date()) {
    const day=date.toDateString()
    if(lastDay===day)return false
    drawCalendar(calendar.image,date)
    calendar.needsUpdate=true
    lastDay=day
    return true
  }
  updateCalendar()
  sheet(.086,-.098,.092,.088,.14,'#ffdd78',(c,w,h)=>{
    c.fillStyle='#382a22';c.font='italic 80px cursive'
    c.fillText('lab meeting',31,157,475); c.fillText('4 PM !!',111,316)
    c.fillRect(112,359,255,6)
  })
  sheet(-.306,.022,.202,.293,-.066,'#273938',(c,w,h)=>{
    c.fillStyle='#f2e7cb';c.font='bold 42px monospace';c.fillText('SOUND / 04',23,59)
    for(let i=0;i<60;i++){
      c.beginPath()
      for(let j=0;j<450;j++){
        const y=241+7*i-Math.sin(j*.04+i*.48)*Math.exp(-((j-225)**2)/14000)*86
        c.lineTo(45+j,y)
      }
      c.strokeStyle='#e7b277';c.lineWidth=2;c.stroke()
    }
  })
  return updateCalendar
}

function windowFrame(scene) {
  const wall=surface('#928969',0,38)
  wall.map.repeat.set(4,2)
  box(scene,wall,3.24,5,.1,-1.50,.64,-.753)
  box(scene,wall,2.9,1,.1,1.57,-.38,-.753)
  box(scene,wall,2.9,1.84,.1,1.57,2.22,-.753)
  box(scene,wall,4,5,.1,-1.20,.64,-.2).rotation.y=PI/2
  box(scene,wall,4,5,.1,1.45,.64,1.27).rotation.y=PI/2
  const win=group(scene,0,0,-.70)
  const cream=0xc3b79d
  box(win,cream,1.33,.034,.194,.748,.126,.05,.004)
  box(win,trim,1.30,.032,.066,.75,.097,.05)
  for(const x of [.138,.997,1.377]){
    box(win,cream,.047,1.17,.10,x,.725,.014,.002)
    box(win,0x433e36,.056,1.17,.026,x,.725,-.037)
  }
  box(win,0x52483e,1.26,.03,.066,.77,.162,.008)
  // Close the top of the opening behind the blind's headrail.
  box(win,cream,1.31,.068,.13,.75,1.311,.015,.003)
  box(win,0xcaba97,1.30,.062,.082,.75,1.324,.096,.004)
  for(let i=0;i<15;i++) {
    const slat=box(win,0xd5c9a9,1.29,.005,.066,.75,.655+.045*i,.084,.001)
    slat.rotation.x=-.44
  }
  for(const x of [.225,.889,1.147]){
    bar(win,cream,.002,[x,.631,.114],[x,1.314,.114])
  }
  bar(win,cream,.0014,[.84,.699,.107],[.84,.328,.107])
  cyl(win,trim,.006,.034,.84,.321,.107,.003)
  const sky=new T.MeshBasicMaterial({fog:false})
  sky.color.multiplyScalar(1.24)
  // Show the photograph once. Extend its outer edges to cover oblique views
  // while keeping the centre of the skyline and the CN Tower at their scale.
  const panorama=new T.PlaneGeometry(2.4,1.52,20,20)
  const {position,uv}=panorama.attributes
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const left=Math.max(0,(.1-u)/.1),right=Math.max(0,(u-.7)/.3)
    position.setX(i,position.getX(i)-left*1.1+right*right*1.45)
    if(v===1)position.setY(i,2.9)
    if(v===0)position.setY(i,-1.4)
  }
  const view=add(scene,new T.Mesh(panorama,sky),1.022,.173,-2.63)
  return {win,view}
}

export function room(scene) {
  scene.background=new T.Color(0xc2b39e)
  const {win,view}=windowFrame(scene)
  const updateCalendar=notes(scene)
  const desk=group(scene)
  box(desk,walnut,1.83,.056,1.055,.13,-.028,-.119,.01)
  box(desk,trim,1.812,.012,1.042,.13,-.058,-.119,.004)
  for(const x of [-.623,.849]){
    box(desk,trim,.28,.66,.90,x,-.388,-.118,.01)
    for(let i=0;i<3;i++){
      box(desk,walnut,.265,.198,.02,x,-.174-i*.21,.334,.003)
      box(desk,graphite,.09,.013,.024,x,-.136-i*.21,.36,.004)
    }
  }
  box(scene,trim,3,.02,4,0,-.732,0)
  // An old desk blotter with an inset leather border.
  const pad=surface('#353632',0,22)
  box(desk,pad,.706,.004,.274,.022,.002,.241,.002)
  for(let s of [-1,1]){
    box(desk,0x584e3e,.69,.0003,.001,.022,.0042,.241+s*.128)
    box(desk,0x584e3e,.001,.0003,.256,.022+s*.345,.0042,.241)
  }
  // A stack of manuals and old tape cases.
  const library=group(scene,-.23,.001,-.525,.08)
  for(let i=0;i<9;i++) {
    const h=.18+random()*.104
    const binder=group(library,-.202+i*.023,h/2,random()*.021)
    const color=[0x623e28,0x263630,0xb9966f,0x4c5144,0x762d1d][i%5]
    box(binder,color,.022,h,.145,0,0,0,.001)
    box(binder,0xd6cead,.017,.064,.002,0,h*.23,.073)
    for(let j=0;j<3;j++) box(binder,0x423421,.011,.002,.002,0,h*.23+.015-j*.005,.074)
  }
  return {win,view,updateCalendar}
}

// The conference poster hangs on the right-hand wall, whose surface is x = 1.4.
export function poster(scene,map) {
  const h=.56,w=h*map.image.width/map.image.height
  const p=group(scene,1.3975,.325,-.16,-PI/2)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  box(p,0xf2efe6,w,h,.002,0,0,0)
  plane(p,printed(map,{roughness:.6}),w,h,0,0,.0015)
  for(const x of [-1,1])for(const y of [-1,1]){
    const tape=plane(p,material(0xe6d7a4,{transparent:true,opacity:.8}),.05,.017,x*(w/2+.002),y*(h/2+.002),.003)
    tape.rotation.z=-x*y*PI/4
  }
  // A little bounce light, so the sheet stays legible on the shaded wall.
  add(p,new T.PointLight(0xfff0d8,.62,1.5,1.2),0,.12,.62)
  return p
}

export function speakers(scene) {
  const speaker=group(scene,.353,.002,-.376,-.208)
  shade(speaker,0,0,.29,.32)
  box(speaker,trim,.168,.278,.167,0,.141,0,.007)
  box(speaker,0x272623,.155,.266,.012,0,.141,.083,.004)
  for(const [y,r] of [[.097,.067],[.223,.031]]){
    const driver=group(speaker,0,y,.092)
    driver.rotation.x=PI/2
    cyl(driver,0x171615,r,.008,0,0,0)
    cyl(driver,0x5a554b,r*.93,.002,0,.005,0)
    cyl(driver,0x292927,r*.89,.003,0,.007,0,r*.74)
    cyl(driver,0x383836,r*.73,.004,0,.008,0,r*.35)
    cyl(driver,0x161514,r*.34,.008,0,.013,0,r*.24)
    for(let i=0;i<4;i++){
      const angle=PI/4+i*PI/2
      cyl(driver,0x9d947c,.002,.005,Math.cos(angle)*r*.95,.005,Math.sin(angle)*r*.95)
    }
  }
  label(speaker,'MONITOR   5',.048,.01,0,.019,.09,'#191817','#dfd6bd')
  return speaker
}

export function coffee(scene) {
  const p=group(scene,.34,0,-.039,.12)
  const ceramic=material(0xf1e6c8,{roughness:.23})
  shade(p,0,0,.16,.14)
  const cup=new T.LatheGeometry([[0,0],[.037,0],[.041,.004],[.044,.097],[.043,.1],[.040,.1],[.039,.096],[.038,.014]].map(([x,y])=>new T.Vector2(x,y)),64)
  const vessel=new T.Mesh(cup,ceramic)
  vessel.castShadow=vessel.receiveShadow=true
  p.add(vessel)
  cyl(p,0x361c10,.039,.001,0,.091,0)
  cord(p,ceramic,.007,[[.038,.024,0],[.061,.027,0],[.072,.055,0],[.063,.079,0],[.04,.079,0]])
  const crest=texture(512,256,(c,w,h)=>{
    c.fillStyle='#f1e6c8';c.fillRect(0,0,w,h)
    c.fillStyle='#16375e';c.textAlign='center'
    c.font='bold 144px Times'; c.fillText('U of T',w/2,170)
    c.fillRect(67,189,378,4)
  })
  const band=new T.CylinderGeometry(.04365,.0424,.036,48,1,true,-.875,1.75)
  add(p,new T.Mesh(band,printed(crest)),0,.054,0)
  return p
}

export function lighting(scene) {
  const sun=add(scene,new T.DirectionalLight(0xffd6a1,2.97),2.45,1.61,-3.35)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-1.33,right:1.33,top:1.22,bottom:-1.22,near:.15,far:6})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.0015
  sun.shadow.bias=-.00016
  sun.shadow.radius=2
  add(scene,new T.HemisphereLight(0xffe5c0,0xa698a0,.46))
  add(scene,new T.DirectionalLight(0xdde7ff,.38),-.6,1.45,2.7)
  add(scene,new T.PointLight(0xffd395,.58,1.74,1.44),.844,.633,-.283)
  add(scene,new T.PointLight(0x98e7fa,.077,.67,1.5),0,.209,.077)
  const key=add(scene,new T.SpotLight(0xffe4bd,2.51,3.55,1.14,.87,1.63),.93,1.19,.86)
  key.target.position.set(.094,.12,-.24)
  scene.add(key.target)
  key.castShadow=true
  key.shadow.mapSize.set(1536,1536)
  key.shadow.camera.near=.135
  key.shadow.camera.far=3
  key.shadow.normalBias=.0013
  key.shadow.bias=-.00006
  key.shadow.focus=.65
  const dust=[]
  for(let i=0;i<150;i++)dust.push(random()*1.5-.73,random()*.788,random()*.78-.55)
  const geom=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3))
  return add(scene,new T.Points(geom,new T.PointsMaterial({size:.0015,color:0xffebae,transparent:true,opacity:.33,depthWrite:false})))
}
