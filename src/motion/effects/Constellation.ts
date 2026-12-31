import {Effect} from '../Effect'
import {Orbit} from '../Orbit'

export class Constellation extends Effect {
 protected build(){
  const canvas=this.root.querySelector('canvas')!
  const brush=canvas.getContext('2d')
  if(!brush)return
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const button=this.root.querySelector('button')!
  const css=getComputedStyle(this.root)
  const colors=['--branch','--paper','--tide'].map(name=>css.getPropertyValue(name).trim())
  const dust=Array.from({length:520},(_,i)=>[Math.random()*6.28,110+Math.random()*183,.32+Math.random()*.95,i%3])
  let paused=false, visible=false, frame=0, time=0, previous=0, tx=0,ty=0,x=0,y=0
  const draw=(now:number)=>{
   frame=0
   if(motion.matches||paused||!visible||document.hidden)return
   if(now-previous<32){frame=requestAnimationFrame(draw);return}
   time+=Math.min(now-previous,50)*.00035
   previous=now
   x+=(tx-x)*.075
   y+=(ty-y)*.075
   const scale=canvas.width/540
   brush.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
   brush.clearRect(-270,-270,540,540)
   brush.save()
   brush.translate(x*10,y*12+Math.max(-20,-scrollY*.044))
   brush.rotate(.1*Math.sin(time)+.08*x)
   for(const [a,r,s,c] of dust){
    const ang=a+time*(.05+s*.06)
    brush.globalAlpha=.34+.27*Math.sin(time*2+a*3)
    brush.fillStyle=colors[c]
    brush.fillRect(Math.cos(ang)*r,Math.sin(ang)*r,s,s)
   }
   for(let j=0;j<=60;j++){
    const v=j/30-1
    brush.fillStyle=colors[j<12?2:j%9===0?1:0]
    const path=new Path2D()
    for(let i=0;i<320;i++){
     const u=i*Math.PI/160+time*.12
     const [a,b,z]=Orbit.point(u,v,time*.64+x*.23)
     const k=1+z*.09
     const size=(1.13+z*.43)*(i%37===0?1.8:1)
     const px=a*k,py=b*k+z*y*14
     if(i===0)path.moveTo(px,py)
     else path.lineTo(px,py)
     brush.globalAlpha=.58+.27*z
     brush.fillRect(px,py,size,size)
    }
    path.closePath()
    brush.strokeStyle=colors[j<12?2:0]
    brush.lineWidth=.65
    brush.globalAlpha=j%5===0?.52:.19
    brush.stroke(path)
   }
   brush.restore()
   this.root.dataset.live=''
   frame=requestAnimationFrame(draw)
  }
  const update=()=>{
   cancelAnimationFrame(frame)
   button.hidden=motion.matches
   if(motion.matches)delete this.root.dataset.live
   else if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  const pointer=(e:PointerEvent)=>{
   if(e.pointerType!=='mouse')return
   tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1
  }
  const toggle=()=>{
   paused=!paused
   button.textContent=paused?'Hareketi başlat':'Hareketi durdur'
   update()
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()})
  observer.observe(canvas)
  button.addEventListener('click',toggle)
  motion.addEventListener('change',update)
  document.addEventListener('visibilitychange',update)
  window.addEventListener('pointermove',pointer,{passive:true})
  update()
  this.onDestroy(()=>{
   observer.disconnect();cancelAnimationFrame(frame);button.removeEventListener('click',toggle)
   window.removeEventListener('pointermove',pointer);motion.removeEventListener('change',update)
   document.removeEventListener('visibilitychange',update)
  })
 }
}
