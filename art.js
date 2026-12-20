import {surface,box,oval,line,rim,shine,bird,letter,ink,cream} from './icons.js'
import {BX,FLOOR,TOP,SCALE} from './flight.js'

// sky, horizon, sunshine, clouds, distant ridge, near ridge, foliage, ground, obstacle, highlight
const palettes=[
 '536acf 85ccff ffd69a fff9e7 bc91ad 8170a0 387574 94ba53 d34a46 ff9755',
 '149fd6 7ceffe fceeb6 ffffd9 7ac6b4 4b9485 257357 8bd648 6f9e32 b7eb4c',
 '527bd6 84d9fb fff0ac fff2dc 85b4c6 4685a0 637738 d4bb3c a55e42 f7be5b',
 '5d479e e37f9c ffe291 fed8ad b95978 7c4667 53436d 755177 b54357 fc8764',
 '275acc 2ca9ef fcc59a fff6d9 649bbc 416caa 2c5082 30b9bb c44339 ff8344',
 '954987 f99360 ffe57b fff0c6 e48a44 ba4649 862f50 e98e43 b75833 ffcb58',
 '3655ac 6abcff fdfbff ffffff 95add3 4a679a 28406d b4e0fa 298ac4 94f7ff',
 '16163d 393481 a766aa 8470ac 67447d 3e315f 183251 146057 237859 74de94',
 '0e103e 501596 f5489b ae43ba 732384 362065 221448 412279 8337c2 48eeff',
 '1e244f 68639d d996a6 9899ca 6e649e 4b497b 262859 464577 515590 ffdb52',
 '2466b5 5fe7ed fff1be fffad8 49afbc 237b9f 126c73 32c9c4 e34864 ff9b76',
 '0c102e 241c58 684ab0 765da8 644b97 423774 2d2a59 594e93 615ecd 80fffd',
 '341749 a52b57 ff8944 ffbb60 b74748 833251 501e49 702441 b93136 ffaa24'
].map(p=>p.split(' ').map(s=>'#'+s))
const noise=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function mix(a,b,t){
  const rgb=[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t))
  return 'rgb('+rgb.join(',')+')'
}
function haze(c,y0,y1,a,b){
  for(let y=y0;y<y1;y++)box(c,0,y,c.canvas.width,1,mix(a,b,Math.floor((y-y0)/3)*3/(y1-y0)))
}
function cloud(c,x,y,s,col,shadow,random){
  c.save();c.translate(x,y)
  const puffs=[]
  for(let j=0;j<12;j++){
    const dx=Math.round((j-6)*s*.19),r=Math.round(s*(.55-.05*Math.abs(j-6))*(.5+random()*.7))
    puffs.push([dx,Math.round(-r*.34),r,Math.round(r*.68)])
  }
  for(const [x,y,w,h] of puffs)oval(c,x,y,w,h,col)
  for(const [x,y,w,h] of puffs)oval(c,x+1,y+3,w,Math.max(1,h-2),shadow)
  box(c,-s*1.35,1,s*2.7,4,shadow)
  for(let i=0;i<7;i++)box(c,random()*2.9*s-1.6*s,5+random()*5,3+random()*s,1,i%3?shadow:col)
  c.restore()
}
function pine(c,x,y,h,col,highlight){
  box(c,x-1,y-h,2,h,col)
  for(let j=0;j<3;j++){
    const top=y-h+Math.round(j*h*.22),size=Math.round(h*(.36+j*.06))
    for(let i=0;i<size;i++){
      const d=Math.round((i>>1)*1.12)
      box(c,x-d,top+i,2*d+1,1,col)
      if(highlight&&i%4<2)box(c,x+d-Math.floor(d*.6),top+i,1+Math.floor(d*.6),1,highlight)
    }
  }
}
function tree(c,x,y,s,apple=false){
  box(c,x-2,y-s*2,4,2*s,'#704051')
  line(c,x,y-6,x+6,y-16,'#704051',2)
  for(const [dx,dy,r] of [[-.55,0,.68],[.5,0,.7],[0,-.52,.79]]){
    const a=Math.round(x+dx*s),b=Math.round(y-1.4*s+dy*s)
    for(const [k,col] of [[1,'#36566a'],[.82,'#347861'],[.65,'#80b740'],[.42,'#d4db57']])
      oval(c,a+Math.round(s*(1-k)*.4),b-Math.round(s*(1-k)),Math.round(r*s*k),Math.round(r*s*k),col)
    if(apple){oval(c,a,b,2,2,'#c42d49');box(c,a,b-1,2,1,'#ffb840')}
  }
}
function house(c,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s)
  const b=(...a)=>box(c,...a)
  b(-14,-16,30,17,'#583f64');b(-13,-14,28,14,'#dc8864')
  b(-12,-14,14,14,'#ffdb8d');b(-11,-15,12,4,'#ffd388')
  b(8,-27,4,12,'#844259');b(7,-27,6,2,'#6a3952')
  b(11,-26,1,7,'#ffaf62')
  for(let i=0;i<13;i++){
    b(-6-i,-26+i,15+2*i,1,'#693651')
    if(i>0)b(-4-i,-26+i,11+2*i,1,i%3?'#da453e':'#ff7844')
    if(i>2)b(-4-i,-26+i,2*i-3,1,'#ffbb77')
    b(i-5,-26+i,2,1,'#a43548')
  }
  b(-7,-8,5,8,'#743e50');b(-6,-7,3,7,'#a95747')
  for(const x of [-11,5,11]){b(x,-10,4,6,'#813654');b(x+1,-9,2,4,'#ffed82')}
  b(-6,-16,3,3,'#9b4543');b(-5,-15,1,2,'#fff484')
  c.restore()
}
function windmill(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  for(let i=0;i<30;i++){
    const d=5+Math.floor(i/6)
    box(c,-d,i-30,d*2,1,'#945069')
    box(c,-d+1,i-30,d*1.3,1,'#ffe193')
    if(i<10)box(c,-i,i-36,2*i,1,'#cf4850')
  }
  box(c,-3,-9,5,9,'#694068')
  for(let k=0;k<4;k++){
    c.save();c.translate(0,-26);c.rotate(k*Math.PI/2)
    line(c,0,0,17,-12,'#6d4054',2)
    line(c,6,-3,16,-10,'#90525b',5)
    line(c,6,-3,16,-10,'#ffefb0',3)
    c.restore()
  }
  oval(c,0,-26,2,2,'#713854');c.restore()
}
function tower(c,x,y,h,color,windows){
  box(c,x,y-h,17,h,color);box(c,x+2,y-h-5,13,5,color)
  for(let n=0;n<3;n++)box(c,x+n*7,y-h-8,3,6,color)
  for(let i=0;i<3;i++)box(c,x+3+i*5,y-h+6,2,6,windows)
}
function build(id,home){
  const p=palettes[id],rand=noise(1736+id)
  const sky=surface(216,384),c=sky.getContext('2d')
  const night=[7,8,11,12].includes(id)
  const h=home?222:252
  const sunny=id===0
  haze(c,0,h*.56,p[0],p[1]);haze(c,Math.floor(h*.56),h+22,p[1],p[2])
  if(sunny){haze(c,110,164,p[1],'#ffb6a3');haze(c,164,h+10,'#ffb6a3','#ffe58c')}
  if(night||sunny)for(let i=0;i<(night?150:30);i++){
    const x=Math.floor(rand()*216),y=Math.floor(rand()*(h-35))
    if(i%11===0)shine(c,x,y,cream,1);else box(c,x,y,1,1,p[3])
  }
  if(id!==9){
    const x=home?158:152,y=home?191:night?101:192,s=id===11?32:21
    for(let d=3;d>=0;d--){
      c.globalAlpha=d?.12:1
      oval(c,x,y,s+d*5,s+d*5,night?'#ffe9c9':'#fffad1')
    }
    c.globalAlpha=1
    if(id===11){
      oval(c,x+9,y-12,9,7,'#ffbb9c');oval(c,x-15,y,6,5,'#ffbb9c')
      line(c,x-53,y+19,x+49,y-19,'#ff86bc',3)
    }
    if(id===8)for(let a=1;a<20;a+=4)box(c,x-21,y+a,43,2,p[1])
  }
  const layers=[0,1,2,3].map(()=>surface(432,384))
  let a=layers[0].getContext('2d')
  if(id!==11){
    for(let j=0;j<12;j++){
      const x=j*40-4,y=(home?[95,173,114,200,138,84]:[67,209,127,162,94,186])[j%6],size=14+Math.round(rand()*25)
      cloud(a,x,y,size,p[3],sunny?(y<140?'#f6caca':'#ffb584'):mix(p[3],p[2],.54),rand)
    }
    for(let j=0;j<42;j++)box(a,rand()*432,90+rand()*120,4+rand()*17,1,p[3])
  }
  a=layers[1].getContext('2d')
  for(let j=0;j<2;j++){
    for(let x=0;x<432;x++){
      const v=x/432*Math.PI*2
      const rough=3*Math.sin(v*17+j)+1.2*Math.sin(v*48)+.8*Math.sin(v*83)
      const hills=Math.sin(v*4+1+j)*10+Math.sin(v*7+j)*6
      const y=Math.round(h+j*17+hills+rough-(id===6?42:0)-(id===5?rough:0))
      box(a,x,y,1,384-y,p[4+j])
      if(id===6){
        const peak=27*Math.abs(Math.sin(v*4+j))
        box(a,x,y-peak,1,peak+1,p[4+j])
        if(peak>17)box(a,x,y-peak,1,peak-16+rand()*5,'#f5f4ff')
      }
      if(id===11&&x%19===0)oval(a,x,y+11,8,2,p[6])
    }
  }
  if([3,8].includes(id)){
    for(let j=0;j<2;j++)for(let x=0;x<432;x+=16+Math.floor(rand()*14)){
      const w=12+Math.floor(rand()*21),y=h-45-Math.round(rand()*80)+45*j
      const col=p[4+j]
      box(a,x,y,w,194,col);box(a,x+3,y-5,w-8,6,col)
      box(a,x+w-5,y-17,1,16,col)
      if(id===8)box(a,x,y,2,140,j?'#ee4be7':'#6fe8ff')
      for(let b=3;b<w-2;b+=5)for(let k=y+6;k<h+16;k+=8)if(rand()>.46)box(a,x+b,k,2,4,rand()<.4?p[9]:p[2])
    }
  }
  if(id===5){
    for(const x of [25,75,210,317]){
      const size=35+Math.floor(rand()*55)
      for(let i=0;i<size;i++){
        box(a,x-i,h+20-size+i,2*i+1,1,'#f4af50')
        box(a,x+i*.24,h+20-size+i,i*.76+1,1,'#cc5e41')
      }
    }
  }
  if(id===12)for(let x=0;x<440;x+=24)tower(a,x,h+40,40+Math.floor(rand()*100),p[5],p[9])
  a=layers[2].getContext('2d')
  const field=h+27
  box(a,0,field,432,384-field,p[7])
  if([0,1,2,6,7,9].includes(id)){
    for(let x=0;x<432;x+=2){
      const size=7+Math.round(rand()*(id===7?60:13))
      pine(a,x,field+5,size,p[6],id===6?'#ebfbff':null)
    }
    if(sunny||id===2){
      box(a,0,field+1,432,12,'#ffd159')
      for(let j=0;j<7;j++)box(a,rand()*432,field+rand()*11,23,1,'#d48245')
      for(let x=0;x<432;x+=70)house(a,x+10,field,.54)
      for(const x of (sunny?[179,329]:[29,164,258,379]))windmill(a,x,field,sunny?.94:1.75)
      house(a,36,field+5,1.35);house(a,69,field+6,.86);house(a,217,field+4,1.05);house(a,387,field+5,1.4)
      for(const x of [4,16,56,89,145,192,257,350])tree(a,x,field+6,8+Math.round(rand()*6))
      for(let i=0;i<118;i++){
        const w=Math.min(64,7+i*.42),x=115+Math.sin(i*.065)*i*.59
        box(a,x-w/2,field+i,w,1,i%6===0?'#dca95e':'#f9d477')
      }
    }else if(id===1)for(let x=0;x<432;x+=42)tree(a,x,field+14,21+Math.floor(rand()*18),true)
    else for(let x=0;x<432;x+=10)pine(a,x,field+15,Math.round(rand()*64+19),p[6],id===6?cream:p[7])
  }
  if(id===4||id===10){
    box(a,0,field-27,432,164,p[7])
    for(let i=0;i<330;i++)box(a,rand()*432,field-27+rand()*123,rand()*17,1,i%3?p[1]:p[3])
    for(const x of [41,156,266,357]){
      if(id===4){
        box(a,x,field-82,2,72,p[6])
        for(let i=0;i<46;i++)box(a,x+3,field-77+i,1+i*.7,1,i%12?'#fff5ce':p[2])
        for(let i=0;i<12;i++)box(a,x-27+i,field-25+i,68-2*i,1,i<3?p[8]:p[6])
      }else{
        oval(a,x,field,45,6,'#ffcf6f')
        for(let i=0;i<51;i++)box(a,x+Math.sin(i/23)*12,field-i,4,1,'#915055')
        for(let j=-2;j<3;j++)for(let k=0;k<27;k++)box(a,x+10+k*j*.6,field-50-Math.sin(k/9)*12+k*.23,4,5,j%2?'#16a577':'#246761')
      }
    }
  }
  a=layers[3].getContext('2d')
  if(sunny||[1,2,6,7].includes(id)){
    const front=home?274:328
    for(let i=0;i<432;i+=6){
      const y=front+Math.round(23*Math.sin((i-24)*Math.PI/108))
      oval(a,i,y,10,9,p[6]);oval(a,i+1,y-4,9,7,id===6?cream:p[7]);box(a,i,y+6,7,385-y,p[6])
    }
    if(sunny||id<3){
      for(const x of [0,196,344]){
        for(let k=0;k<4;k++){
          box(a,x+17*k,front-14,4,26,'#713f53');box(a,x+17*k,front-14,2,23,'#f69854')
        }
        box(a,x,front-9,54,4,'#693950');box(a,x,front-9,54,2,'#ffbd67')
      }
    }
    for(let i=0;i<640;i++){
      const x=rand()*432,y=front+21+rand()*(380-front)
      box(a,x,y,2,3,i%4?p[7]:p[5])
      if(i%5===0)shine(a,Math.floor(x),Math.floor(y),[cream,'#ff9679','#ffcb3d'][i%3],1)
    }
    if(home){
      for(let x=-8;x<71;x+=12)tree(a,x,398,21+Math.floor(rand()*10))
      for(let x=163;x<231;x+=14)tree(a,x,399,18+Math.floor(rand()*14))
      for(let i=0;i<32;i++)shine(a,Math.floor(rand()*216),Math.floor(362+rand()*24),i%2?cream:'#ffd550',1)
    }
  }else if([3,8,12].includes(id)){
    for(let x=0;x<432;x+=24)tower(a,x,384,Math.floor(65+rand()*57),p[6],p[9])
  }else if(id===5){
    for(let x=5;x<430;x+=63){
      rim(a,x,285,8,60,p[6]);rim(a,x-12,305,15,7,p[6]);rim(a,x-13,294,6,15,p[6]);rim(a,x+5,318,15,6,p[6]);rim(a,x+15,304,6,18,p[6])
    }
  }else for(let i=0;i<55;i++)oval(a,Math.round(rand()*432),359,20,Math.floor(10+rand()*25),p[6])
  return {sky,layers,p}
}
let key,scene
export function background(c,id,x,t,home=false){
  const k=id+'-'+home
  if(k!==key){key=k;scene=build(id,home)}
  c.drawImage(scene.sky,0,0)
  scene.layers.forEach((s,i)=>{
    const dx=Math.floor((x*[.08,.16,.34,.64][i]+(i===0?t*2:0))%432)
    c.drawImage(s,-dx,0)
    if(dx>216)c.drawImage(s,432-dx,0)
  })
  if([6,7,9,11].includes(id)){
    for(let i=0;i<55;i++){
      const a=(2160+37*i-t*(id===9?39:4)%216)%216,b=(i*53+t*(id===6?16:id===9?99:1))%358
      if(id===9)line(c,a,b,a-2,b+6,'#aab3df')
      else box(c,a,b,1,i%3===0?2:1,cream)
    }
  }
}
export function homeScene(c,t,skin,gear){
  background(c,0,0,t,true)
  const y=161+Math.sin(t*2.6)*3
  for(let i=0;i<8;i++){
    const x=8+(i*23+t*17)%47
    box(c,x,146+(i*43)%37,4+i%4*3,1,i%3?'#fff4c4':'#fffdf2')
  }
  for(let i=0;i<6;i++)shine(c,[39,57,158,168,135,83][i],[126,194,128,160,197,119][i],'#fffdda',Math.round(2+Math.sin(t*3+i*9)))
  bird(c,108,y,2.25,skin,gear,Math.floor(t*8),t%4>3.84)
}
function column(c,id,x,y,w,h,top){
  if(h<=0)return
  const p=palettes[id],light=p[9],base=p[8],shadow=mix(base,ink,.45)
  c.save();c.translate(x,y)
  if(top){c.translate(0,h);c.scale(1,-1)}
  const b=(...a)=>box(c,...a)
  b(0,0,w,h,ink);b(2,2,w-4,h-2,shadow);b(2,2,w-9,h-2,base);b(2,3,3,h-3,light)
  if([0,3,5,12].includes(id)){
    for(let i=11;i<h;i+=9){
      b(2,i,w-4,1,shadow);b(5+((i-11)%18?3:11),i-8,1,9,shadow)
      b(5,i+1,7,1,light)
    }
    if(id===3)for(let i=20;i<h-8;i+=25){b(7,i,12,10,ink);b(8,i+1,4,8,cream);b(14,i+1,4,8,light)}
  }else if([1,7].includes(id)){
    for(let i=9;i<h-6;i+=14){
      rim(c,i%4?4:11,i,11,6,shadow);b(6,i,6,2,light)
      oval(c,16,i+2,3,3,id===1?'#e83340':'#833794');b(15,i,2,2,cream)
    }
  }else if([6,10].includes(id)){
    for(let i=18;i<h-4;i+=18)line(c,3,i,w-6,i-9,light,2)
  }else{
    for(let i=16;i<h;i+=19){
      b(3,i,w-6,3,shadow);b(6,i+1,2,1,cream);b(w-8,i+1,2,1,cream)
      if([8,11].includes(id)){b(8,i-10,w-15,4,ink);b(9,i-9,w-17,2,light)}
      if(id===2||id===4||id===9)line(c,5,i-14,17,i-3,light,2)
    }
  }
  b(0,0,w,12,ink);b(2,2,w-4,8,light);b(3,3,w-7,1,cream)
  b(2,6,w-4,4,base);b(2,9,w-4,1,shadow)
  if(id===9||id===4)for(let i=0;i<3;i++)line(c,3+i*7,8,6+i*7,4,ink,2)
  if(id===6)b(2,2,w-4,4,'#edffff')
  if(id===11||id===8)b(2,7,w-4,2,light)
  c.restore()
}
function ring(c,x,y,t){
  const w=Math.round(8+Math.sin(t*4)*2)
  for(let i=0;i<72;i++){
    const a=2*Math.PI*i/72
    box(c,x+Math.cos(a)*w-2,y+Math.sin(a)*14-2,5,5,'#893e31')
  }
  for(let i=0;i<72;i++){
    const a=2*Math.PI*i/72
    box(c,x+Math.cos(a)*w-1,y+Math.sin(a)*14-1,3,3,i>38&&i<56?'#fffbd9':'#ffce17')
  }
  line(c,x-2,y-4,x+2,y,cream,2);line(c,x-2,y+4,x+2,y,cream,2)
  shine(c,x+w-2,y+Math.round(9*Math.cos(t*6)),'#fffde6',2)
}
export function mailbox(c,x,y){
  box(c,x-2,y,5,99,ink);box(c,x-1,y,2,99,'#da8455')
  rim(c,x-13,y-17,28,21,ink,3);rim(c,x-11,y-15,24,17,'#e7354e',2)
  box(c,x-8,y-14,17,2,'#ff8264');box(c,x-10,y-1,21,3,'#972a51')
  letter(c,x-7,y-11)
  box(c,x+10,y-25,2,19,ink);box(c,x+11,y-25,9,7,ink);box(c,x+12,y-24,7,5,'#fe5256')
}
export function flightScene(c,r,s,t,me,drop=0){
  const distance=s.x/SCALE,y=s.y/SCALE
  background(c,r.id,distance,t)
  const sx=x=>Math.round(x+BX-distance)
  for(const g of r.gates){
    const x=sx(g.x)
    if(x>216||x+g.w<0)continue
    if(g.top>TOP)column(c,r.id,x,0,g.w,g.top,true)
    column(c,r.id,x,g.bottom,g.w,384-g.bottom,false)
  }
  r.rings.forEach((g,i)=>{
    const x=sx(g.x)
    if(x<230&&x>-14&&!(s.mask&(1<<i)))ring(c,x,g.y,t)
  })
  const end=sx(r.finish)
  if(end<238){
    for(let i=0;i<44;i++)box(c,end-2,TOP+i*8,4,6,i%2?ink:cream)
    mailbox(c,end,FLOOR-16)
    letter(c,end-7,43)
  }
  if(s.boost)for(let i=0;i<13;i++){
    const dx=(s.tick+i*21)%41
    box(c,BX-dx-7,y+Math.sin(i*9)*7,i%3+2,1,i%2?cream:'#ffa81c')
  }
  const py=Math.min(FLOOR-4,y+drop)
  bird(c,BX,py,.68,me.skin,me.gear,drop?2:Math.floor(t*11),drop>0)
  if(drop>0&&drop<29)shine(c,BX+10,y-4,cream,4)
  box(c,0,FLOOR,216,2,ink);box(c,0,FLOOR+2,216,2,scene.p[9]);box(c,0,FLOOR+4,216,22,scene.p[6])
  for(let i=0;i<16;i++)box(c,i*16-Math.floor(distance%16),FLOOR+4,7,2,scene.p[7])
}
export function thumbnail(id){
  const target=surface(112,66),c=target.getContext('2d')
  const s=build(id,false)
  for(const layer of [s.sky,...s.layers])c.drawImage(layer,0,85,216,230,0,0,112,66)
  return target
}
