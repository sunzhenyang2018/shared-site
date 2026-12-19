import * as T from './vendor/three.module.min.js'
import { lightPass } from './light-pass.js'
import { V, add, bar, cord, shade, computer, lamp } from './models.js'
import { room, lighting, speakers, coffee, poster } from './room.js'
import { makeKeyboard, makeMouse } from './input.js'
import { makeSynth, makePedal } from './instruments.js'
import { makeBass } from './bass.js'

function equipment(scene) {
  const keyboard=add(scene, makeKeyboard(), -.038,.004,.234)
  shade(scene,-.038,.235,.657,.272,.9,.0045)
  cord(scene,0x948872,.003,[[-.038,.017,.145],[-.038,.021,.112],[-.14,.021,.092],[-.213,.004,.054],[-.224,.004,-.333]])
  const mouse=add(scene,makeMouse(),.276,.004,.241,-.13)
  shade(scene,.276,.241,.119,.17,.78,.0045)
  cord(scene,0x998d75,.0025,[[.283,.017,.189],[.29,.014,.117],[.228,.007,.073],[.188,.006,.012],[.213,.003,-.324]])
  const synth=add(scene,makeSynth(),-.525,.001,-.083,.177)
  shade(synth,0,0,.736,.45,.92,0)
  const drive=add(scene,makePedal('drive'),-.537,.001,.199,.08)
  const delay=add(scene,makePedal('delay'),-.403,.001,.22,-.098)
  for(const pedal of [drive,delay])shade(pedal,0,0,.15,.2,.81,0)
  cord(scene,0x241f18,.004,[[-.582,.022,.184],[-.614,.02,.185],[-.638,.008,.126],[-.724,.004,.123],[-.766,.004,.048],[-.731,.004,-.215],[-.543,.033,-.274],[-.525,.068,-.19]])
  cord(scene,0x151412,.0038,[[-.493,.022,.177],[-.48,.021,.157],[-.457,.01,.16],[-.445,.022,.197]])
  cord(scene,0x23201c,.0038,[[-.357,.022,.205],[-.327,.012,.193],[-.347,.01,.151],[-.461,.01,.117],[-.48,.007,.044],[-.581,.003,-.27]])
  const bass=add(scene,makeBass(),-.976,-.008,-.505,.145)
  bass.rotation.z=-.109; bass.rotation.x=-.08
  // A padded wall hanger supports the neck just below the tuning machines.
  const mount=bass.localToWorld(V(0,.932,-.065))
  bar(scene,0x262322,.012,[mount.x,mount.y,-.688],mount.toArray())
  bar(bass,0x282625,.009,[-.032,.932,-.065],[.032,.932,-.065])
  for(const x of [-.032,.032]){
    bar(bass,0x282625,.009,[x,.932,-.065],[x,.932,.031])
    bar(bass,0x282625,.009,[x,.932,.031],[x,.946,.043])
  }
  return {keyboard,mouse,synth,drive,delay,bass}
}

const focusPositions={
  screen:[[0,.328,.441],[0,.28,-.008],.486],
  synth:[[-.411,.353,.441],[-.498,.018,.046],.76],
  bass:[[-1.066,.569,.372],[-.923,.552,-.498],.56],
  books:[[.404,.301,.449],[.616,.112,-.178],.535],
  records:[[.438,.456,.325],[.529,.005,.146],.49],
  window:[[.55,.473,.118],[.599,.357,-.74],.809],
  poster:[[.84,.30,-.16],[1.4,.30,-.16],.47]
}

// Project the monitor's four corners with the exact scene camera. This keeps text
// native and selectable, even when the physical glass is seen at an angle.
function projectDisplay(display, camera, anchor, width, height) {
  const transform=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    .multiply(anchor.matrixWorld)
    .multiply(new T.Matrix4().makeScale(.427/800,-.309/580,1))
    .multiply(new T.Matrix4().makeTranslation(-400,-290,0))
  const m=transform.elements
  for(let i=0;i<16;i+=4){
    m[i]=(m[i]+m[i+3])*width*.5
    m[i+1]=(m[i+3]-m[i+1])*height*.5
    m[i+2]=i===8?1:0
  }
  display.style.transform='matrix3d('+m.join(',')+')'
  // Keep the explore button and drag instruction clear of the taskbar.
  const leftW=m[7]*580+m[15],rightW=leftW+m[3]*800
  // Hide the display unless all four corners are in front of the camera.
  display.style.visibility=Math.min(m[15],m[15]+m[3]*800,leftW,rightW)>.02?'visible':'hidden'
  const baseX=m[4]*580+m[12],baseY=m[5]*580+m[13]
  const bottom=Math.max(baseY/leftW,(baseY+m[1]*800)/rightW)
  const overHints=baseX/leftW<width/2+265 && (baseX+m[0]*800)/rightW>0
  display.classList.toggle('low-screen',bottom>height-90 && overHints)
}

export async function studio(canvas,display) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const render=lightPass(renderer)
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(45,1,.009,16)
  const photo=new T.TextureLoader().loadAsync('./assets/toronto.jpg')
  const sheet=new T.TextureLoader().loadAsync('./assets/poster-cns2026.jpg')
  const {win,view,updateCalendar}=room(scene)
  const {pc,screen,note}=computer(scene)
  const lampModel=lamp(scene)
  const dust=lighting(scene)
  const objects={window:win,view,pc,note,lamp:lampModel.p,speaker:speakers(scene),coffee:coffee(scene),...equipment(scene)}
  const artwork=new Image()
  artwork.src='./assets/artwork.jpg'
  const [{makeCollection},sky,posterMap]=await Promise.all([import('./collection.js'),photo,sheet,artwork.decode()])
  view.material.map=sky
  sky.colorSpace=T.SRGBColorSpace
  sky.wrapS=sky.wrapT=T.ClampToEdgeWrapping
  Object.assign(objects,makeCollection(scene,artwork),{poster:poster(scene,posterMap)})
  for(const [key,obj] of Object.entries(objects)) obj.userData.target=key
  const picker=new T.Raycaster()
  const ray=new T.Vector2()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const coarse=matchMedia('(any-pointer: coarse)')
  let w=1,h=1,aspect=1, focus='', pan=0,tilt=0, desiredHeight=1
  let px=0,py=0,position=V(),aim=V(),height=1,initial=true, dirty=true,steady=false
  const toPos=V(),toAim=V()
  function size(){
    w=canvas.clientWidth; h=canvas.clientHeight; aspect=w/h
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7,1950/w,1550/h))
    renderer.setSize(w,h,false)
    camera.aspect=aspect
    initial=true;dirty=true
  }
  size()
  window.addEventListener('resize',size)
  const nameOf=mesh=>{
    while(mesh && !mesh.userData.target)mesh=mesh.parent
    return mesh?.userData.target
  }
  function hit(x,y) {
    if(!Number.isFinite(x+y))return null
    ray.set(x/w*2-1, 1-y/h*2)
    picker.setFromCamera(ray,camera)
    for(const pick of picker.intersectObjects(scene.children,true)){
      if(pick.object.isSprite || pick.object.isPoints || !pick.object.material.depthWrite)continue
      const id=nameOf(pick.object)
      if(id && (focus!=='bass' || id==='bass')){
        return {id:id==='view'?'window':id,mesh:pick.object,point:pick.point}
      }
      break
    }
    // In the room, real hits on other props take priority over the bass margin.
    if(!focus || focus==='bass'){
      const pixels=focus ? (coarse.matches ? 48 : 36) : 16
      const margin=pixels*height/h
      const point=objects.bass.userData.edgePoint(picker.ray,margin)
      if(point)return {id:'bass',mesh:objects.bass,point}
    }
    return null
  }
  // The computer clock is in Toronto. The paper calendar follows this device.
  // Check even when the camera is resting or reduced motion is enabled.
  let last=0,rendered=0,nextDateCheck=0
  document.addEventListener('visibilitychange',()=>{nextDateCheck=0})
  renderer.shadowMap.needsUpdate=true
  function draw(now) {
    if(now>=nextDateCheck) {
      if(updateCalendar())dirty=true
      nextDateCheck=now+1000
    }
    const delta=Math.min(.06,(now-last)/1000)
    last=now
    if(focus) {
      const [pos,target,span]=focusPositions[focus]
      toPos.set(...pos);toAim.set(...target)
      desiredHeight=Math.max(span/aspect,focus==='screen' ? .37 : focus==='bass' ? 1.30 : focus==='window' ? .586 : focus==='poster' ? .70 : .52)
    } else {
      const vertical=aspect<1.20
      const lean=vertical ? .011 : .023
      toPos.set(px*lean+pan*.17,.50-py*.011,1.045)
      toAim.set(px*.031+pan,.208-py*.021+tilt,0)
      desiredHeight=vertical ? Math.max(.98,.635/aspect) : Math.max(.715,Math.min(.998,1.6/aspect))
    }
    const k=(initial||reduced.matches)?1:1-Math.exp(-delta*8.5)
    if(steady&&!initial&&!focus){
      toPos.copy(position)
      toAim.copy(aim)
    }
    const moving=position.distanceToSquared(toPos)+aim.distanceToSquared(toAim)>1e-9 || Math.abs(height-desiredHeight)>.00002
    if(!moving&&!dirty&&!initial&&(reduced.matches||focus||now-rendered<95))return
    position.lerp(toPos,k);aim.lerp(toAim,k)
    height+=(desiredHeight-height)*k
    // Keep the natural centre of the photograph in frame in the close-up.
    const atWindow=focus==='window'
    const skyX=atWindow ? .76 : aspect<1.2 && !focus ? .506 : 1.022
    view.position.x+=(skyX-view.position.x)*k
    view.position.y+=((atWindow ? .05 : .173)-view.position.y)*k
    view.scale.setScalar(view.scale.x+((atWindow ? 1.57 : 1)-view.scale.x)*k)
    camera.position.copy(position);camera.lookAt(aim)
    camera.fov=2*Math.atan(height*.5/position.distanceTo(aim))*180/Math.PI
    camera.updateProjectionMatrix()
    if(!reduced.matches){
      dust.position.set(Math.sin(now*.00016)*.045,Math.sin(now*.00028)*.04,Math.cos(now*.00013)*.05)
    }
    render(scene,camera)
    projectDisplay(display,camera,screen,w,h)
    initial=false;dirty=false;rendered=now
  }
  draw(0)
  renderer.setAnimationLoop(draw)
  return {objects,hit,
    light(on){lampModel.set(on);dirty=true},
    focus(id){focus=id;steady=false;px=py=0;pan=tilt=0;dirty=true},
    point(x,y,overObject){
      // A narrow target must not keep moving out from under the pointer.
      steady=overObject && Math.abs(height-desiredHeight)<.001

      if(!focus&&!reduced.matches) {px=x/w*2-1;py=y/h*2-1}
    },
    turn(dx,dy){
      if(focus)return
      steady=false
      pan=T.MathUtils.clamp(pan-dx*.0016,-.94,.87)
      tilt=T.MathUtils.clamp(tilt+dy*.0016,-.3,.34)
    },
    refresh(){dirty=true}
  }
}
