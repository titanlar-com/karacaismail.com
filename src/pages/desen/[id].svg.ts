import {Orbit} from '../../motion/Orbit'
export function getStaticPaths(){return [0,1,2].map(n=>({params:{id:String(n)}}))}
export function GET({params}:{params:{id:string}}){
 const mode=Number(params.id)
 const lines=Array.from({length:42},(_,i)=>'<path d="'+Orbit.line(i/20.5-1,mode)+'" stroke-opacity="'+(.32+i/65)+'"/>').join('')
 return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-270 -260 540 520" fill="none" stroke="#f1c79a">'+lines+'</svg>',{headers:{'Content-Type':'image/svg+xml'}})
}
