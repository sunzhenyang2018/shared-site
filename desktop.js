import { profile } from './profile.js'

const $=q=>document.querySelector(q)
const names={
  about:'About Me',research:'Research',education:'Education',teaching:'Teaching',contact:'Contact'
}

function wallpaper(c) {
  // The low-resolution landscape is drawn once at the CRT's native pixel pitch.
  let seed=441
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const sky=c.createLinearGradient(0,0,0,242)
  sky.addColorStop(0,'#07385d')
  sky.addColorStop(.47,'#136f89')
  sky.addColorStop(.77,'#4eaaaa')
  sky.addColorStop(1,'#f5c981')
  c.fillStyle=sky;c.fillRect(0,0,400,290)
  for(let i=0;i<70;i++){
    c.fillStyle='rgba(236,255,250,'+rand()*.65+')'
    c.fillRect(rand()*400|0,rand()*94|0,1,1)
  }
  const layers=['#377f8a','#205368','#123a50','#112a40']
  for(let n=0;n<4;n++){
    c.fillStyle=layers[n]
    let noise=0
    for(let x=0;x<400;x++){
      noise=(noise+rand()*3.4-1.7)*.94
      const y=Math.floor(167+23*n+noise+10*Math.cos(x*.041+1.65*n)+12*Math.sin(x*.021-1.4*n)+22*Math.sin(x/110)-.00081*(x-200)**2)
      c.fillRect(x,y,1,290-y)
      if(n>1 && rand()<.3){
        const size=(rand()*15+3)*(n===3?1.6:.45)
        for(let j=0;j<size;j++){
          const a=Math.floor(j*.19*rand()+.5)
          c.fillRect(x-a,y-Math.floor(size)+j,2*a+1,2)
        }
      }
    }
  }
}

function icon(name) {
  if(name==='about'){
    const img=new Image()
    img.src='./assets/computer.svg';img.alt=''
    return img
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const c=canvas.getContext('2d')
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const black='#1c1824',white='#fffde7'
  function frame(x,y,w,h,fill){
    rect(black,x,y,w,h);rect(fill,x+1,y+1,w-2,h-2)
  }
  if(name==='research'){
    frame(2,6,13,10,'#ffcc4e');frame(2,9,25,17,'#f7b52f')
    rect('#ffdf7c',3,9,12,2)
    frame(6,4,17,18,white)
    for(let i=0;i<4;i++)rect('#6085a7',9,7+2*i,10-i,1)
    for(let i=0;i<14;i++){
      const x=7-Math.floor(i/3)
      rect(black,x-1,13+i,25,1)
      rect(i===0?black:i===1?white:i===13?'#be7419':'#ffd554',x,13+i,23,1)
      rect('#ffeda7',x,13+i,1,1)
    }
    rect(black,2,27,25,1)
  } else if(name==='education'){
    for (const [x,y,color,shade] of [[2,20,'#3a96db','#15448c'],[5,13,'#ed6c57','#9b332f'],[3,6,'#4bc7a4','#1b7e73']]){
      frame(x,y,24,9,color)
      rect(shade,x+1,y+5,22,3)
      rect(white,x+8,y+2,14,5);rect('#c7b796',x+8,y+5,14,1)
      rect('#ffe883',x+3,y+1,1,7);rect('#ffe883',x+5,y+1,1,7)
      rect('#ffffffaa',x+1,y+1,20,1)
    }
  } else if(name==='teaching'){
    // A chalkboard with a plotted curve, on an easel.
    rect(black,6,24,3,7);rect(black,23,24,3,7)
    frame(1,4,30,21,'#b8793f');rect('#e0a864',2,5,28,1)
    frame(3,7,26,15,'#23594c')
    for(let i=0;i<9;i++)rect('#8fc7ae',6,9+i,1,1)
    rect('#8fc7ae',6,18,13,1)
    for(const [x,y] of [[7,17],[8,16],[9,14],[10,12],[11,10],[12,10],[13,11],[14,13],[15,15],[16,16],[17,17]])rect(white,x,y,1,2)
    rect('#ffd554',21,10,5,1);rect('#ffd554',21,13,4,1);rect('#ffd554',21,16,5,1)
    rect(white,20,22,5,1)
  } else {
    frame(2,7,28,20,'#ffefc8')
    rect('#cdc2ad',3,25,26,1);rect(white,3,8,26,2)
    for(let i=0;i<13;i++){
      const y=8+Math.round(i*.79)
      rect(black,3+i,y,1,2);rect(black,28-i,y,1,2)
      rect('#f2b172',3+i,y+2,1,1);rect('#f2b172',28-i,y+2,1,1)
      if(i<9){rect('#b0937b',3+i,24-i,1,2);rect('#b0937b',28-i,24-i,1,2)}
    }
    for(let i=0;i<5;i++)rect('#df4941',11+i,16+i,10-2*i,1)
    rect('#ff5b52',11,14,4,2);rect('#ff5b52',17,14,4,2)
  }
  return canvas
}

export function desktop({focus,leave,toggleMusic}) {
  const file=$('#file'),crt=$('#crt'),menu=$('#start-menu'),article=$('article')
  let current=''
  wallpaper($('#wallpaper').getContext('2d'))
  function showMenu(show){
    menu.hidden=!show
    $('#start').setAttribute('aria-expanded',show)
  }
  function showFile(id) {
    showMenu(false)
    current=id
    file.hidden=!id
    $('#files').inert=!!id
    $('#task').textContent=names[id]||''
    if(!id)return
    $('#file-title').textContent=names[id]
    $('#file-icon').replaceChildren(icon(id))
    article.innerHTML=profile(id)
    article.scrollTop=0
    article.focus({preventScroll:true})
  }
  function open(id) {
    focus('screen')
    showFile(id)
  }
  function close(){
    const old=current
    showFile('')
    if(old)$('#files [data-id="'+old+'"]').focus({preventScroll:true})
  }
  for(const container of [$('#files'),menu]){
    for(const [id,label] of Object.entries(names)){
      const button=document.createElement('button'),text=document.createElement('span')
      text.textContent=label
      button.dataset.id=id
      button.append(icon(id),text)
      container.append(button)
      button.onclick=()=>open(id)
    }
  }
  const quit=document.createElement('button')
  quit.textContent='Back to desk'
  quit.onclick=leave
  menu.append(quit)
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'})
  const tick=()=>{$('time').textContent=clock.format(new Date())}
  tick();setInterval(tick,10000)
  $('#close').onclick=close
  $('#start').onclick=()=>{
    focus('screen')
    showMenu(menu.hidden)
  }
  $('#audio-tray').onclick=toggleMusic
  crt.onclick=e=>{
    if(e.target.closest('button,a'))return
    showMenu(false)
    if(!current)focus('screen')
  }
  article.onclick=async e=>{
    const b=e.target.closest('[data-copy]')
    if(!b)return
    try{
      await navigator.clipboard.writeText(b.dataset.copy)
      b.textContent='Copied'
    }catch{
      const range=document.createRange()
      range.selectNodeContents(article.querySelector('a[href^=mailto]'))
      const s=getSelection()
      s.removeAllRanges();s.addRange(range)
      b.textContent='Selected'
    }
  }
  return {reset:()=>showFile(''),escape(){
    if(!menu.hidden)showMenu(false)
    else if(current)close()
    else return false
    return true
  }}
}
