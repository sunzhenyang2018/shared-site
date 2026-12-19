import { StudioAudio } from './audio.js'
import { desktop } from './desktop.js'

const $=selector=>document.querySelector(selector)
const canvas=$('#room'),crt=$('#crt'),hint=$('#hint'),quick=$('#quick'),back=$('#return')
const cursor=$('#reticle'),caption=$('#caption')
const sound=new StudioAudio()
const touch=matchMedia('(pointer:coarse)').matches
let world,focusId='',lit=true,captionTimer,coffeeCount=0,selected='',drag,experiment=false
const labels={
  note:'Sticky note',screen:'Computer',synth:'Synthesizer',bass:'Bass guitar',
  books:'Art books',records:'CDs',window:'Toronto',poster:'Conference poster',
  speaker:'Studio monitor',coffee:'Coffee',lamp:'Desk lamp',
  drive:'Overdrive',delay:'Tape echo',
  kojima:'Hideo Kojima',ghost:'Ghost in the Shell',
  oys:'Omnipotent Youth Society',muse:'Muse'
}
const library={
  poster:{title:'Universal rules for growing artificial astrocytes',url:'./assets/poster-cns2026.pdf',action:'Open PDF',hint:'Open the full poster'},
  kojima:{title:'The Art of Death Stranding',url:'https://titanbooks.com/70207-the-art-of-death-stranding-ultra-limited-edition/'},
  ghost:{title:'Ghost in the Shell · Archives',url:'https://comic.mag-garden.co.jp/mgnbooks/mediamix_books/ghostintheshell-archives/'},
  oys:{title:'Omnipotent Youth Society · Inside the Cable Temple',url:'https://music.apple.com/us/album/1545534900'},
  muse:{title:'Muse · Origin of Symmetry',url:'https://music.apple.com/us/album/origin-of-symmetry/992088658'}
}
const target=id=>({pc:'screen',keyboard:'screen',mouse:'screen',kojima:'books',ghost:'books',muse:'records',oys:'records'})[id]||id
const name=id=>labels[id]||''
const pc=desktop({focus,leave,toggleMusic})
function tell(words,ms=3800){
  clearTimeout(captionTimer)
  caption.textContent=words
  if(words)captionTimer=setTimeout(()=>caption.textContent='',ms)
}
function syncMusic(){
  for(const b of [$('#music'),$('#audio-tray')]){
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z"/>'+
      (sound.playing?'<path d="M16 8Q20 12 16 16 M19 5Q26 12 19 19"/>':'<path d="M16 9L22 15M16 15L22 9"/>')+'</svg>'
    b.title=b.ariaLabel=sound.playing?'Pause music':'Play music'
    b.setAttribute('aria-pressed',sound.playing)
  }
}
function toggleMusic(){
  sound.setMusic(!sound.playing)
  syncMusic()
}
function navigation(){
  const screen=focusId==='screen'
  document.body.classList.toggle('playing-bass',focusId==='bass')
  back.hidden=!focusId
  back.textContent='Back to desk'
  back.title='Esc'
  document.body.classList.toggle('reading',screen)
  document.body.classList.toggle('away',!!focusId&&!screen)
  crt.inert=!!focusId&&!screen
  hint.hidden=document.body.classList.contains('flat')||!!focusId&&!library[selected]
  if(library[selected]){
    hint.textContent=library[selected].title+' · '+(library[selected].action||(focusId==='records'?'Listen':'Publisher'))
    hint.title=library[selected].hint||(focusId==='records'?'Listen on Apple Music':'View book')
  }else{
    hint.title='Choose an object'
    hint.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>Explore the desk'
  }
}
function focus(id,object=''){
  if(!world)return
  if(id===focusId&&object===selected)return
  focusId=id
  selected=object
  quick.hidden=true;cursor.hidden=true
  canvas.style.cursor='default'
  world.focus(id)
  navigation()
  tell('')
  if(id==='synth')tell('Play the keys or use A S D F G H J K.')
  if(id==='bass')tell('Click the strings or use A S D F G H J K.')
  if(id==='window')tell('Toronto carried on, quite unaware it had been clicked.')
  if(id==='books'&&!selected)tell('Pick a book.')
  if(id==='records'&&!selected)tell('Pick a record.')
  if(experiment)finishExperiment(id)
}
function leave(){
  pc.reset()
  if(!world)return
  focusId=selected=''
  world.focus('')
  navigation()
  tell('')
  quick.hidden=true;cursor.hidden=true
  canvas.style.cursor='default'
}
$('#fullscreen').title='Full screen'
for(const id of ['screen','poster','window','synth','bass','books','records']){
  const button=document.createElement('button')
  button.textContent=name(id)
  button.onclick=()=>focus(id,id==='poster'?id:'')
  quick.append(button)
}
navigation()
syncMusic()
$('#music').onclick=toggleMusic
$('#fullscreen').hidden=!document.fullscreenEnabled
$('#fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{tell('Full screen unavailable.')}
}
document.addEventListener('fullscreenchange',()=>{
  $('#fullscreen').ariaLabel=document.fullscreenElement?'Exit full screen':'Full screen'
  $('#fullscreen svg path').setAttribute('d',document.fullscreenElement?'M9 3V9H3M21 9H15V3M3 15H9V21M15 21V15H21':'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
})
hint.onclick=()=>{
  if(library[selected])window.open(library[selected].url,'_blank','noopener,noreferrer')
  else{
    quick.hidden=!quick.hidden
    if(!quick.hidden)quick.querySelector('button').focus()
  }
}
back.onclick=leave

const pressed=new Map()
function play(index,kind='synth',key=null){
  sound.note(index,kind,key?.userData.black)
  if(kind==='bass')return
  if(!key)key=world.objects.synth.children.find(o=>o.userData.key===index&&!o.userData.black)
  if(!key)return
  if(!pressed.has(key))key.position.y-=.003
  clearTimeout(pressed.get(key))
  world.refresh()
  pressed.set(key,setTimeout(()=>{
    key.position.y+=.003;pressed.delete(key);world.refresh()
  },155))
}
// The note starts a small, optional experiment. The next choice is the result.
function stickyNote(){
  experiment=!experiment
  world.objects.note.userData.change(experiment)
  world.refresh()
  tell(experiment
    ? 'A simple test of free will. Whatever you do, do not click the coffee.'
    : 'The ethics committee withdrew the experiment.',6000)
}
function finishExperiment(id){
  experiment=false
  world.objects.note.userData.change(false)
  world.refresh()
  const answers={
    coffee:'Just as predicted. He would have to tell the coffee it was in the control group.',
    screen:'The visitor chose to read. Nobody had thought to put that on the form.',
    window:'The entire city of Toronto had also managed not to click the coffee.',
    lamp:'An ingenious way to hide the evidence.',
    synth:'The results were inconclusive, but they were in tune.',
    bass:'The bass had not consented to participate.'
  }
  tell(answers[id]||'One participant, one success. He decided to stop collecting data.',4800)
}
function nearby(id){
  return (focusId==='synth'&&['delay','drive'].includes(id)) ||
    (['books','records'].includes(focusId)&&!!library[id])
}
function activate(pick){
  if(!quick.hidden){quick.hidden=true;return}
  const id=pick?.id, place=target(id)
  if(focusId && place!==focusId && !nearby(id)){
    leave();return
  }
  if(!pick){leave();return}
  if(id==='note'){stickyNote();return}
  if(id==='lamp'){
    lit=!lit
    world.light(lit)
    tell(lit?'He decided to work after all.':'The lamp had finished its work for the day.')
  }else if(id==='coffee'){
    const lines=[
      'The coffee was cold. It had been a long calculation.',
      'He checked again. Still cold.',
      'A third observation would surely satisfy the reviewers.'
    ]
    tell(lines[Math.min(coffeeCount++,2)])
  }else if(id==='speaker')toggleMusic()
  else if(['drive','delay'].includes(id)){
    const on=!sound.effects[id]
    sound.setEffect(id,on)
    world.objects[id].userData.led.material.emissiveIntensity=on?2.4:.035
    world.refresh();sound.note(2)
    tell(name(id)+(on?' on':' off'),1500)
  }else if(id==='synth'){
    if(!focusId)focus(id)
    else if(pick.mesh.userData.key==null){
      sound.setEffect('chorus',!sound.effects.chorus)
      tell(sound.effects.chorus?'Chorus on':'Chorus off',1500)
    }
    if(pick.mesh.userData.key!=null)play(pick.mesh.userData.key,id,pick.mesh)
  }else if(id==='bass'){
    const local=world.objects.bass.worldToLocal(pick.point.clone())
    const spacing=.019-.009*Math.max(0,Math.min(1,(local.y-.066)/.864))
    const string=Math.max(0,Math.min(3,Math.round(local.x/spacing+1.5)))
    play(Math.min(13, [2,5,8,11][string]+Math.floor(Math.max(0,local.y-.4)*5)),'bass')
    if(!focusId)focus(id)
  }else focus(place,library[id]?id:'')
  if(experiment)finishExperiment(id)
}
canvas.onpointerdown=e=>{
  if(!world||e.button!==0||!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,moved:false}
  if(focusId==='bass'){
    const pick=world.hit(e.clientX,e.clientY)
    if(pick?.id==='bass')drag.bassPick=pick
  }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!world)return
  const x=e.clientX,y=e.clientY
  if(drag&&!focusId){
    const dx=x-drag.x,dy=y-drag.y
    if(drag.moved||Math.hypot(dx,dy)>5){
      world.turn(dx,dy)
      drag={x,y,moved:true}
      cursor.hidden=true;canvas.style.cursor='grabbing'
    }
    return
  }
  if(touch)return
  const id=world.hit(x,y)?.id
  world.point(x,y,!!id)
  const available=id&&(!focusId||focusId===target(id)||nearby(id))
  cursor.hidden=!available||!quick.hidden||!!focusId&&focusId===id
  canvas.style.cursor=available?'pointer':focusId?'zoom-out':'grab'
  if(!cursor.hidden){
    cursor.textContent=name(target(id)==='screen'?'screen':id)
    cursor.style.left=Math.max(8,Math.min(x+14,innerWidth-cursor.offsetWidth-8))+'px'
    cursor.style.top=Math.min(y+19,innerHeight-40)+'px'
  }
}
canvas.onpointerleave=()=>{cursor.hidden=true}
canvas.onpointercancel=()=>{drag=null}
canvas.onpointerup=e=>{
  if(!drag)return
  if(!drag.moved)activate(drag.bassPick ?? world.hit(e.clientX,e.clientY))
  drag=null
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!quick.hidden){quick.hidden=true;hint.focus()}
    else if(!pc.escape())leave()
    return
  }
  if(!world||e.metaKey||e.ctrlKey||e.altKey)return
  if(['synth','bass'].includes(focusId)){
    const index='asdfghjkl'.indexOf(e.key.toLowerCase())
    if(index!==-1&&!e.repeat)play(index,focusId)
  }else if(!focusId){
    const direction={ArrowLeft:[85,0],ArrowRight:[-85,0],ArrowUp:[0,65],ArrowDown:[0,-65]}[e.key]
    if(direction){world.turn(...direction);e.preventDefault()}
    if(e.key==='Home')leave()
  }
})

try {
  const {studio}=await import('./scene.js')
  world=await studio(canvas,crt)
}catch(error){
  // Keep the academic desktop available if WebGL is disabled or unavailable.
  console.warn('Using the two-dimensional desktop.',error)
  document.body.classList.add('flat')
  canvas.hidden=true
  hint.hidden=true
  function size(){crt.style.setProperty('--scale',Math.min(innerWidth/810,innerHeight/660,1.3))}
  size();window.addEventListener('resize',size)
}finally{
  $('#loading').hidden=true
}
