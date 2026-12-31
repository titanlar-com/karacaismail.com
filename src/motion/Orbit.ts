/** A single surface for the static engraving and the animated point cloud. */
export class Orbit {
 static point(u:number,v:number,phase=0){
  const bend=2*u+phase
  const r=157+35*Math.cos(bend)+v*54*Math.cos(u+phase*.21)
  const x=r*Math.cos(u)
  const y=r*Math.sin(u)*.81+v*45*Math.sin(u+phase*.21)+44*Math.sin(bend)
  return [x*.9+y*.43,y*.9-x*.43,Math.cos(bend+u)]
 }
 static line(v:number,mode:number){
  return Array.from({length:161},(_,i)=>{
   const u=i*Math.PI/80
   const [x,y]=this.point(u,v)
   const xy=mode===0?[x,y]:mode===1?[(167+v*48)*Math.cos(u),125*Math.sin(u)+67*v*Math.cos(u*2)]:[195*Math.cos(u)+28*v,125*Math.sin(u+v*.95)+62*v]
   return (i?'L':'M')+xy.map(n=>Math.round(n)).join(' ')
  }).join('')
 }
}
