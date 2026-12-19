import * as T from './vendor/three.module.min.js'
import { PI, group, box, plane, bar, material, shade, texture, printed, mesh } from './models.js'

// Cover lettering is typeset separately so small titles still resolve at desk distance.
function type(c, words, font, colour, x, baseline, width) {
  c.save()
  c.font=font
  c.fillStyle=colour
  c.translate(x,baseline)
  c.scale(width/c.measureText(words).width,1)
  c.fillText(words,0,0)
  c.restore()
}

const oysTitle='Inside the Cable Temple'

function bookJacket(art, ghost) {
  const map=texture(768,1024,(c,w,h)=>{
    const half=art.width/2
    c.drawImage(art,ghost ? half+1 : 0,0,half-2,art.height,0,0,w,h)
    if(ghost) {
      type(c,'DESIGN ARCHIVE','bold 36px Arial,sans-serif','#ff7947',55,854,245)
      type(c,'GHOST','bold 125px Times,serif','#ffefd2',321,878,398)
      type(c,'IN THE SHELL','bold 105px Times,serif','#ffefd2',52,970,665)
    } else {
      type(c,'HIDEO KOJIMA','900 103px Arial,sans-serif','#191818',46,110,669)
      type(c,'THE ART OF DEATH STRANDING','bold 28px Arial,sans-serif','#8e3019',52,154,450)
    }
    // Narrow hinge deboss just inside the spine.
    const crease=c.createLinearGradient(13,0,36,0)
    crease.addColorStop(0,'#00000000')
    crease.addColorStop(.5,'#1d0a0a4d')
    crease.addColorStop(.68,'#ffffff30')
    crease.addColorStop(1,'#ffffff00')
    c.fillStyle=crease
    c.fillRect(13,0,23,h)
  })
  map.anisotropy=8
  return printed(map,{roughness:.52})
}

function book(root,art,ghost) {
  const cover=ghost ? '#102134' : '#ebdcc5'
  const ink=ghost ? '#faf4df' : '#202020'
  const spine=texture(100,1024,(c,w,h)=>{
    c.fillStyle=cover
    c.fillRect(0,0,w,h)
    c.translate(0,h)
    c.rotate(-PI/2)
    type(c,ghost?'GHOST IN THE SHELL':'THE ART OF DEATH STRANDING',
      'bold 45px Arial',ink,50,66,780)
    c.fillStyle=ghost?'#e57146':'#b93918'
    c.fillRect(894,26,48,48)
  })

  // The rear lower corner of each binding touches the desktop.
  const volume=group(root,0,.012*Math.sin(.17),0)
  volume.rotation.x=-.17
  const pages=texture(192,192,(c,w,h)=>{
    c.fillStyle='#f5e7cc'
    c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=2){
      c.fillStyle=i%18===0 ? '#c7b69d' : '#e7d4b6'
      c.fillRect(i,0,1,h)
    }
  })
  box(volume,printed(pages),.182,.243,.019,.0005,.124,0)
  for(const side of [-1,1]) {
    box(volume,cover,.186,.248,.0026,0,.124,.0107*side,.00065)
  }
  box(volume,cover,.004,.247,.0236,-.091,.124,0,.0016)
  plane(volume,printed(spine),.021,.246,-.0931,.124,0).rotation.y=-PI/2
  plane(volume,bookJacket(art,ghost),.185,.247,0,.124,.01212)
  // Two discreet, bent-wire supports behind the books.
  const stand=0x403a33
  for(const x of [-.056,.056]){
    bar(root,stand,.0026,[x,.003,-.005],[x,.003,-.102])
    bar(root,stand,.0026,[x,.003,-.102],[x,.146,-.039])
  }
  bar(root,stand,.0026,[-.056,.146,-.039],[.056,.146,-.039])
  shade(root,0,-.022,.26,.132,.8).raycast=()=>{}
}

function museCover(c,w,h) {
  const ink='#221c1b'
  const light=c.createLinearGradient(0,0,0,h)
  light.addColorStop(0,'#fa8c19')
  light.addColorStop(.7,'#ffd782')
  light.addColorStop(.72,'#f59224')
  light.addColorStop(1,'#cf5915')
  c.fillStyle=light
  c.fillRect(0,0,w,h)
  type(c,'MUSE','900 133px Arial,sans-serif',ink,53,174,394)
  c.fillStyle=ink
  for(const y of [46,196]) c.fillRect(56,y,394,14)
  type(c,'ORIGIN OF SYMMETRY','bold 25px Arial,sans-serif',ink,58,249,390)
  // Isolated tuning forks on the horizon.
  for (const [x,y,size] of [[330,477,.21],[247,494,.34],[542,512,.39],[118,539,.63],[445,588,.84],[646,621,1.82]]) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    c.beginPath()
    c.moveTo(-8,0);c.lineTo(7,0);c.lineTo(-219,87);c.lineTo(-250,87)
    c.fillStyle='#953b16'
    c.fill()
    c.fillStyle=ink
    c.fillRect(-7,-136,14,137)
    c.fillRect(-49,-145,98,16)
    for(const i of [-1,1]) c.fillRect(i*42-7,-243,14,108)
    c.restore()
  }
}

function oysCover(c,w,h) {
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#e1ead0')
  sky.addColorStop(.5,'#ffd58a')
  sky.addColorStop(1,'#dd6c32')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  c.fillStyle='#f26232'
  c.beginPath()
  c.arc(450,309,109,0,2*PI)
  c.fill()
  const colours=['#ad8f67','#657e6b','#286159','#164441','#0b2b31']
  for(const [i,color] of colours.entries()){
    c.fillStyle=color
    for(let x=0;x<w;x+=5){
      const ridge=388+54*i+Math.sin(x*.009+i*5)*65+Math.cos(x*.019-3*i)*27
      const y=ridge+Math.sin(x*.122+i)*7+Math.sin(x*.85)*6
      c.fillRect(x,Math.round(y/5)*5,5,h)
    }
  }
  // A railway curve, with just the copper edge of each rail catching the sun.
  c.strokeStyle='#e2bc78'
  c.lineWidth=5
  for(const offset of [0,1]){
    c.beginPath()
    c.moveTo(40,515)
    c.bezierCurveTo(450,501+offset*18,205,669-offset*80,724,641-offset*61)
    c.stroke()
  }
  c.fillStyle='#192c29'
  for(const [x,y,size] of [[78,547,1],[137,540,.68],[180,538,.49]]) {
    c.fillRect(x,y-size*260,10*size,size*260)
    c.fillRect(x-32*size,y-size*237,75*size,9*size)
    c.fillRect(x-22*size,y-size*214,54*size,6*size)
  }
  type(c,'OMNIPOTENT','900 106px Arial,sans-serif','#0f2725',32,105,704)
  type(c,'YOUTH SOCIETY','900 96px Arial,sans-serif','#0f2725',32,188,704)
  type(c,oysTitle,'bold 55px Times,serif','#ffdfa3',80,722,608)
}

function cdInsert(oys) {
  const map=texture(768,768,(c,w,h)=>{
    if(oys) oysCover(c,w,h)
    else museCover(c,w,h)
    const shine=c.createLinearGradient(30,0,620,642)
    shine.addColorStop(0,'#ffffdd44')
    shine.addColorStop(.25,'#fffdea10')
    shine.addColorStop(.26,'#fffdea00')
    shine.addColorStop(.74,'#fffdea05')
    shine.addColorStop(1,'#fffdea2b')
    c.fillStyle=shine
    c.fillRect(0,0,w,h)
    c.lineWidth=5
    c.strokeStyle='#f9fdffd1'
    c.strokeRect(0,0,w,h)
    for(const x of [0,w-16]) for(const y of [96,603]){
      c.fillStyle='#33383766'; c.fillRect(x,y,16,62)
      c.fillStyle='#ffffe882'; c.fillRect(x,y,12,59)
    }
  })
  map.anisotropy=8
  return printed(map,{roughness:.65})
}

// The two broad diffraction bands follow the eye as the camera turns.
const discMaterial=new T.ShaderMaterial({
  transparent:true,
  vertexShader:`
    varying vec2 p;
    varying vec3 eye;
    void main(){
      p=position.xy/.060;
      eye=cameraPosition-modelMatrix[3].xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }
  `,
  fragmentShader:`
    varying vec2 p;
    varying vec3 eye;
    void main(){
      float r=length(p);
      float angle=atan(p.y,p.x)+atan(eye.x,eye.z);
      float sweep=sin(2.*angle+.7);
      float bands=.5+.5*cos(2.*angle-1.1);
      float glare=pow(bands,16.);
      float groove=.05*sin(260.*r)+.03*sin(62.*r);
      vec3 silver=vec3(.61,.61,.65)*(.75+.35*sweep+groove);
      vec3 spectrum=.59+.44*cos(vec3(.0,2.094,4.188)+5.2*sweep+1.3*r);
      vec3 col=mix(silver,spectrum,.73*pow(abs(sweep),1.9))+.58*glare;
      float alpha=1.;
      if(r<.32) col*=.62;
      if(r<.295) col=vec3(.67,.63,.55);
      if(r<.264) col=vec3(.12,.14,.15);
      if(r<.24) {col=silver;alpha=.48;}
      if(r<.14 || (r>.209&&r<.22)) {col=vec3(.83);alpha=.87;}
      if(r>.97) col=silver*.75;
      if(r>.99) col=vec3(.88);
      gl_FragColor=vec4(col,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
})

function album(root,oys) {
  const rim=material(0xbcc5c8,{roughness:.18,metalness:.37})
  const insert=oys?'OMNIPOTENT YOUTH SOCIETY    '+oysTitle:'MUSE    ORIGIN OF SYMMETRY'
  box(root,rim,.142,.010,.125,0,.005,0,.0012)
  box(root,0x242428,.141,.006,.1253,0,.005,0)
  const spine=texture(768,42,(c,w,h)=>{
    c.fillStyle=oys?'#233e37':'#f49923'
    c.fillRect(0,0,w,h)
    type(c,insert,'bold 29px Arial,sans-serif',oys?'#f1dfad':'#211e16',35,32,oys?698:574)
  })
  plane(root,printed(spine),.124,.006,.007,.005,.06276)
  plane(root,cdInsert(oys),.123,.121,.007,.01016,0,true)
  const ridges=texture(64,512,(c,w,h)=>{
    c.fillStyle='#262528';c.fillRect(0,0,w,h)
    c.fillStyle='#606165'
    for(let i=0;i<w;i+=4)c.fillRect(i,0,2,h)
    c.fillStyle='#ccd1d7'
    for(const y of [8,492]) c.fillRect(0,y,w,11)
  })
  plane(root,printed(ridges),.014,.121,-.063,.01017,0,true)
  shade(root,0,0,.211,.185,.79).raycast=()=>{}

  const centre=oys?[.56,.254]:[.462,.217]
  const dir=root.rotation.y, dx=centre[0]-root.position.x, dz=centre[1]-root.position.z
  const disc=group(root,dx*Math.cos(dir)-dz*Math.sin(dir),oys?.0016:0,dx*Math.sin(dir)+dz*Math.cos(dir),oys?.74:-.2)
  const face=mesh(disc,new T.RingGeometry(.0075,.060,96),discMaterial,0,.0014,0)
  face.rotation.x=-PI/2
  face.castShadow=false
  mesh(disc,new T.CylinderGeometry(.060,.060,.0013,96,1,true),rim,0,.00065,0)
  shade(disc,0,0,.148,.148,.55,.00024).raycast=()=>{}
}

export function makeCollection(scene, artwork) {
  const kojima=group(scene,.527,0,-.178,-.24)
  const ghost=group(scene,.721,0,-.174,-.41)
  const muse=group(scene,.454,0,.084,.145)
  const oys=group(scene,.608,0,.105,-.29)
  book(kojima,artwork,false)
  book(ghost,artwork,true)
  album(muse,false)
  album(oys,true)
  return {kojima,ghost,muse,oys}
}
