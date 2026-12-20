// Test fixture only. Stays outside public/. Decide using only the ordinary flap input.
import {start,step,SCALE} from '../public/flight.js'
export function fly(r,aim=true,offset=0,ahead=.08){
  const s=start(),taps=[]
  const points=r.gates.map(g=>{
    const x=g.x+g.w/2,ring=r.rings.find(q=>q.x===x)
    const middle=g.top===27?g.bottom-66:(g.top+g.bottom)/2
    return {x,y:!ring?middle:aim?ring.y:ring.y+(middle>ring.y?41:-41)}
  })
  while(s.status==='flying'){
    const x=s.x/SCALE,y=s.y/SCALE
    const to=points.findIndex(g=>g.x>x+r.speed*ahead)
    let target=points.at(-1).y
    if(to!==-1){
      const a=points[to-1]||{x:0,y:190},b=points[to]
      const v=Math.max(0,Math.min(1,(x+r.speed*ahead-a.x)/(b.x-a.x)))
      target=a.y+(b.y-a.y)*v
    }
    const flap=s.tick===0||y>=target+13+offset
    if(flap)taps.push(s.tick)
    step(r,s,flap)
  }
  return {s,taps}
}
