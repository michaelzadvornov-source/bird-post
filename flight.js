// One source of truth for the browser and the server. Units are 1/1200 pixel.
export const VERSION='post-1', HZ=120, SCALE=1200, BX=48, TOP=27, FLOOR=358
export const RX=7, RY=6
// [name, speed, gate spacing, base opening, vertical centres, pattern, hint]
// Negative centres denote an obstacle that can be cleared from above.
const plans = [
 ['Деревня на рассвете',60,146,153,[-192,-167,174,-201,193,-156,169],'meadow','Пролетай над трубами и сквозь кольца'],
 ['Яблоневый сад',64,140,145,[-196,156,188,216,169,143,188,215],'grove','Ныряй под ветви яблонь'],
 ['Ветряные мельницы',67,136,135,[170,131,170,213,181,146,175,216,175],'wave','Лови ритм плавных волн'],
 ['Крыши города',71,132,129,[-139,216,141,219,153,222,142,215,167],'roofs','Чередуй высокие и низкие пролёты'],
 ['Морской порт',74,130,123,[202,202,140,140,211,211,161,161,204,195],'pairs','Проходи мачты парами'],
 ['Пески пустыни',77,125,118,[214,174,128,175,214,178,133,173,221,182,144],'dunes','Следуй за изгибами дюн'],
 ['Снежные горы',79,128,101,[190,163,140,146,181,205,225,199,164,147,178],'tunnel','Держись в узких ледяных коридорах'],
 ['Ночной лес',82,122,105,[200,144,177,223,178,135,192,218,162,141,189,211],'grove','Меняй высоту между кронами'],
 ['Неоновый город',86,121,99,[142,177,221,160,133,197,225,176,139,203,177,134,182],'neon','Чередуй короткие и длинные пролёты'],
 ['Грозовое небо',90,114,96,[195,172,146,219,191,166,135,157,191,227,201,170,135,163,191],'storm','Три пролёта подряд, затем передышка'],
 ['Коралловые острова',74,136,120,[153,190,224,190,152,119,164,210,226,180,136],'reef','Спускайся от островов к лагуне'],
 ['Лунная станция',85,123,103,[168,136,168,211,240,201,161,130,165,215,189,152],'orbit','Огибай блоки лунной станции'],
 ['Замок феникса',92,119,94,[215,183,146,181,227,198,161,123,158,198,219,172,142,180,209],'castle','Успей взлететь над башнями замка']
]
export const routes=plans.map(([name,speed,step,gap,ys,pattern,hint],id)=>{
  let x=224
  const gates=ys.map((n,i)=>{
    const y=Math.abs(n)
    const w=pattern==='tunnel'?54:pattern==='orbit'&&i%2?44:26
    const half=Math.floor(gap/2)+(i%3===0?4:0)
    const gate={x, w, top:n<0?TOP:y-half, bottom:y+half}
    if(pattern==='storm') x+=i%3===2?176:96
    else if(pattern==='pairs') x+=i%2?162:97
    else if(pattern==='neon') x+=i%2?145:99
    else if(pattern==='orbit') x+=i%3===1?162:108
    else x+=step
    return gate
  })
  const rings=gates.flatMap((g,i)=> (i%2===0 || pattern==='orbit') ?
    [{x:g.x+g.w/2,y:Math.abs(ys[i])+(i%4===0?-1:1)*Math.floor(gap*.2)}] : [])
  return {id,name,speed,gates,rings,hint,finish:x+38,paid:id>=10}
})
export function start(){
  return {tick:0,x:0,y:198*SCALE,vy:0,boost:0,mask:0,status:'flying'}
}
// Ellipse against the nearest point of each solid rectangle, including corners.
export function touches(x,y,g){
  const dx=Math.max(0,g.x-x,x-g.x-g.w)
  if(dx>=RX)return false
  const dy=Math.max(0,Math.min(y-g.top,g.bottom-y))
  return dx*dx*RY*RY+dy*dy*RX*RX < RX*RX*RY*RY
}
export function step(r,s,flap){
  if(s.status!=='flying')return
  if(flap)s.vy=-1300
  s.vy=Math.min(s.vy+30,2150)
  s.y+=s.vy
  s.x+=r.speed*(s.boost?15:10)
  if(s.boost)s.boost--
  s.tick++
  const x=s.x/SCALE,y=s.y/SCALE
  if(y-RY<TOP || y+RY>FLOOR || r.gates.some(g=>touches(x,y,g))){
    s.status='crash'
    return
  }
  for(const [i,ring] of r.rings.entries()){
    if(!(s.mask & (1<<i)) && (x-ring.x)**2+(y-ring.y)**2<=14**2){
      s.mask|=1<<i
      s.boost=132
    }
  }
  if(x>=r.finish)s.status='finish'
}
export function replay(route,taps){
  const limit=Math.ceil(route.finish*HZ/route.speed)+1
  if(!Array.isArray(taps)||taps.length>limit||taps[0]!==0||
    taps.some((v,i)=>!Number.isInteger(v)||v<0||v>=limit||(i&&v<=taps[i-1])))return null
  let s=start(),j=0
  while(s.status==='flying'&&s.tick<limit){
    const flap=taps[j]===s.tick
    if(flap)j++
    step(route,s,flap)
  }
  return j===taps.length && s.status!=='flying'?s:null
}
export const clock=ticks=>(ticks/HZ).toFixed(3).replace('.',',')+' с'
