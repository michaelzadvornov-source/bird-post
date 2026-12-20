export const ink='#241d45',cream='#fff4c9'
export function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  c.getContext('2d').imageSmoothingEnabled=false
  return c
}
export function box(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
}
export function line(c,x,y,a,b,color,size=1){
  const n=Math.max(Math.abs(x-a),Math.abs(y-b),1)
  for(let i=0;i<=n;i++)box(c,x+(a-x)*i/n,y+(b-y)*i/n,size,size,color)
}
export function oval(c,x,y,w,h,color){
  for(let i=-h;i<=h;i++){
    const d=Math.round(w*Math.sqrt(1-(i/(h+.22))**2))
    box(c,x-d,y+i,2*d+1,1,color)
  }
}
export function rim(c,x,y,w,h,col,r=1){
  box(c,x+r,y,w-2*r,h,col);box(c,x,y+r,w,h-2*r,col)
}
export function shine(c,x,y,col=cream,d=2){
  box(c,x-d,y,2*d+1,1,col);box(c,x,y-d,1,2*d+1,col)
  if(d>2)box(c,x-1,y-1,3,3,col)
}
export function letter(c,x,y){
  rim(c,x,y,15,11,ink)
  box(c,x+1,y+1,13,9,'#ed9963')
  box(c,x+1,y+1,13,7,'#fff2cd')
  line(c,x+1,y+9,x+6,y+4,'#fac58c')
  line(c,x+13,y+9,x+8,y+4,'#fac58c')
  for(let i=1;i<=6;i++){
    box(c,x+i,y+i,1,1,'#99505a');box(c,x+14-i,y+i,1,1,'#99505a')
    box(c,x+i+1,y+i,13-2*i,1,'#ffffe8')
  }
  box(c,x+5,y+4,2,2,'#ee3949');box(c,x+8,y+4,2,2,'#ee3949')
  box(c,x+6,y+5,3,2,'#ed3347');box(c,x+7,y+7,1,1,'#b8264c')
}
const plumage=[
 ['#ffe54b','#ffb22b','#e87029','#fffbb4'],
 ['#5aeafa','#279aea','#4051b8','#d1ffff'],
 ['#ff8294','#f04360','#ac2b55','#ffdcbe'],
 ['#b2f462','#5ab943','#23835b','#f2ffc5'],
 ['#dea2ff','#ac60fa','#6334a0','#fff0ff'],
 ['#706485','#494263','#392348','#ff654b'],
 ['#63598a','#373865','#222243','#fff6da'],
 ['#35dfaa','#16a382','#186f86','#ffe456'],
 ['#ca8554','#954748','#59283c','#ffddaa'],
 ['#d4f4ff','#729edb','#566694','#64fffe'],
 ['#ff8053','#ed3347','#aa2855','#ffdc45']
]
const sprites=new Map()
export function bird(c,x,y,scale,skin=0,gear=0,frame=0,blink=false){
  const key=[skin,gear,frame%4,blink].join('-')
  if(!sprites.has(key)){
    const sheet=surface(44,34)
    paintBird(sheet.getContext('2d'),21,17,1,skin,gear,frame,blink)
    sprites.set(key,sheet)
  }
  c.drawImage(sprites.get(key),Math.round(x-scale*21),Math.round(y-scale*17),Math.round(44*scale),Math.round(34*scale))
}
function paintBird(c,x,y,scale,skin,gear,frame,blink){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);c.translate(-21,-17)
  const [light,mid,dark,face]=plumage[skin]
  const b=(...a)=>box(c,...a),o=(...a)=>oval(c,...a),r=(...a)=>rim(c,...a)
  // Tail feathers and crest
  r(2,14,13,6,ink,2);r(3,19,12,5,ink,2)
  b(4,16,9,2,light);b(5,18,8,1,mid);b(5,20,7,2,dark)
  if(skin===8){
    b(13,4,4,8,ink);b(30,4,4,9,ink)
  }else if(skin===9){
    b(24,2,2,7,ink);o(25,2,2,2,ink);o(25,2,1,1,'#fd4762')
  }else{
    r(16,3,7,6,ink);r(21,2,7,7,ink)
    b(18,5,6,4,light);b(23,4,3,5,light)
    if(skin===7||skin===10){r(12,1,9,4,ink);b(14,2,6,2,'#ff4245')}
  }
  o(21,17,13,11,ink);o(25,15,11,10,ink)
  o(21,17,11,9,mid);o(25,15,9,8,light)
  o(21,15,10,7,light)
  b(18,6,8,3,light);b(20,5,2,2,light)
  o(21,22,10,4,dark);o(24,21,9,5,face);o(28,16,6,6,face)
  b(17,9,6,1,'#fffbbd');b(15,10,3,1,'#ffffce')
  if(skin===8){o(20,15,5,4,face);b(20,13,2,4,ink)}
  if(skin===9)r(22,11,13,7,ink,2)
  if(blink)b(27,15,6,1,ink)
  else{
    r(27,11,6,8,skin===9?'#40ffff':ink,1)
    b(28,12,2,2,'#ffffff');b(30,16,2,1,skin===9?'#fff':'#8674a3')
  }
  b(24,19,5,2,'#ff8569');b(25,19,2,1,'#ffb090')
  r(32,16,9,6,ink,2);b(32,19,7,4,ink)
  b(34,17,4,1,'#ffca44');b(33,18,6,1,'#ff9426')
  b(34,20,4,1,'#f16024')
  if(skin===7)b(34,19,4,2,ink)
  r(23,25,7,4,ink);b(25,26,4,1,'#ff8024')
  // Satchel strap and envelope
  line(c,19,16,25,25,'#934035',2)
  letter(c,9,22)
  if(gear===3){
    r(3,22,10,5,ink);b(4,23,9,2,'#ec2341')
    r(7,19,16,5,ink);b(9,20,12,2,'#ff484c');b(13,20,2,2,cream)
  }
  const up=[-4,-1,3,0][frame%4]
  o(14,17+up,8,5,ink);r(4,13+up*2,9,6,ink,1)
  o(14,17+up,6,3,dark);o(13,16+up,6,3,mid)
  b(6,14+up*2,6,3,light);b(8,15+up*2,6,3,light)
  b(10,14+up,5,2,light);b(7,14+up*2,4,1,'#fff9b7')
  b(8,18+up,5,1,dark)
  if(gear===1){
    b(16,12,20,2,ink);r(23,12,10,7,ink,2);r(34,12,4,6,ink)
    b(25,14,6,3,'#485290');line(c,26,16,28,14,'#aefffa')
    b(35,14,2,2,'#7b84cd')
  }
  if(gear===2||gear===4){
    const red=gear===2
    o(23,6,12,6,ink);o(23,6,10,4,red?'#ef3450':'#527cbe')
    b(11,10,16,2,light)
    b(15,6,7,2,red?'#ff8b67':'#a0e9fc')
    r(12,8,red?27:23,4,ink);b(14,9,red?23:19,1,red?'#ff6045':'#a4d5e0')
    if(!red){o(15,12,4,4,ink);o(15,12,2,2,'#90b8ce');b(22,3,3,5,'#fffddf')}
    else b(26,5,3,3,cream)
  }
  c.restore()
}
const glyphs={
 П:['1111111','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1100011'],
 Т:['11111111','11111111','00011000','00011000','00011000','00011000','00011000','00011000','00011000'],
 И:['1100011','1100011','1100111','1100111','1101011','1110011','1110011','1100011','1100011'],
 Ч:['1100011','1100011','1100011','1100011','0111111','0011111','0000011','0000011','0000011'],
 Ь:['1100000','1100000','1100000','1111110','1111111','1100011','1100011','1111111','1111110'],
 Я:['0111111','1111111','1100011','1100011','0111111','0011111','0111011','1110011','1100011'],
 О:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 А:['0011100','0111110','1110111','1100011','1100011','1111111','1111111','1100011','1100011'],
 Г:['1111111','1111111','1100000','1100000','1100000','1100000','1100000','1100000','1100000'],
 Р:['1111110','1111111','1100011','1100011','1111111','1111110','1100000','1100000','1100000']
}
function word(c,str,y,colors,scale=3){
  const w=[...str].reduce((n,k)=>n+glyphs[k][0].length+1,0)-1
  const x=Math.floor((c.canvas.width-w*scale)/2)
  for(const [dy,d,col] of (scale===2?[[1,0,'#84472d'],[0,0,null]]:[[5,3,ink],[3,3,ink],[2,2,'#754064'],[0,2,ink],[0,0,null]])){
    let cx=x
    for(const k of str){
      const shape=glyphs[k]
      shape.forEach((row,i)=>[...row].forEach((bit,j)=>{
        if(bit!=='1')return
        for(let l=0;l<(col?1:scale);l++){
          const yp=i*scale+l
          const color=col||colors[yp<2?0:yp<scale*5?1:yp<scale*8?2:3]
          box(c,cx+j*scale-d,y+yp+dy-d,scale+2*d,col?scale+2*d:1,color)
        }
      }))
      cx+=(shape[0].length+1)*scale
    }
  }
}
export function logo(c){
  word(c,'ПТИЧЬЯ',6,['#fff','#fffde8','#ffe6ab','#ffb869'])
  word(c,'ПОЧТА',40,['#fffeba','#ffe951','#ffb42c','#ff782f'])
  for(const flip of [false,true]){
    c.save()
    if(flip){c.translate(c.canvas.width,0);c.scale(-1,1)}
    for(let i=0;i<3;i++){
      const x=8+i*4,y=43+i*6,w=19-i*4
      rim(c,x,y,w,6,ink);box(c,x+2,y+2,w-3,2,'#fff6d8')
    }
    shine(c,23,12,'#fffbea',4);shine(c,14,22,'#fffbea')
    c.restore()
  }
}
export function playText(c){
  word(c,'ИГРАТЬ',5,['#473257','#312043','#312043','#312043'],2)
}
export function icon(c,type){
  const b=(...a)=>box(c,...a),l=(...a)=>line(c,...a),r=(...a)=>rim(c,...a)
  const red='#ff4856',yellow='#ffbd36',white='#ffffe4'
  if(type==='mail')letter(c,2,4)
  if(type==='star'){
    const rows=['....xx....','...xxxx...','...xxxx...','xxxxxxxxxx','xxxxxxxxxx','.xxxxxxxx.','..xxxxxx..','..xxxxxx..','.xxx..xxx.','.xx....xx.']
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='x')b(x*2,y*2,2,2,y<5?'#ffdc38':'#ffae22')}))
    b(8,4,2,4,white);b(4,7,4,2,white)
  }
  if(type==='shop'){
    r(2,5,16,14,ink);b(4,8,12,9,'#ffc079');b(6,10,4,7,ink);b(12,11,3,4,'#5daae1')
    r(2,1,16,6,ink);r(0,5,20,5,ink)
    for(let i=0;i<5;i++){
      b(3+3*i,3,3,4,i%2?white:red)
      b(1+i*3.6,6,4,2,i%2?cream:'#d83547')
    }
    b(7,13,1,1,cream)
  }
  if(type==='map'){
    for(let i=0;i<3;i++){
      const y=i===1?4:6,x=i*6
      r(x,y,8,13,ink);b(x+1,y+2,6,9,i%2?'#f5c381':'#ffefad')
      b(x+2,y+5,3,3,'#6aba72')
    }
    l(2,16,11,10,'#4baacc',2);r(10,0,9,9,ink,2);r(11,1,7,6,red);b(13,7,3,3,ink);b(14,7,1,2,red);b(13,3,3,2,white)
  }
  if(type==='duel'){
    for(let flip of [0,1]){
      c.save();if(flip){c.translate(20,0);c.scale(-1,1)}
      l(2,2,16,16,ink,3);l(2,2,13,13,white,2);l(2,3,12,13,'#76bcfc')
      l(11,16,16,11,ink,3);l(11,16,16,11,yellow,2);b(16,16,3,3,red)
      c.restore()
    }
  }
  if(type==='sound'||type==='mute'){
    b(1,8,5,5,cream)
    for(let i=0;i<5;i++)b(5+i,8-i,1,5+i*2,cream)
    if(type==='sound'){
      b(12,7,2,7,cream);b(15,4,2,3,cream);b(17,7,2,7,cream);b(15,14,2,3,cream)
    }else{l(12,7,17,12,red,2);l(12,12,17,7,red,2)}
  }
  if(type==='help'){r(4,2,12,7,cream,2);b(4,6,8,3,'#302953');b(9,8,5,2,cream);b(8,9,3,4,cream);b(8,15,3,3,cream)}
  if(type==='back'){l(3,9,10,2,cream,3);l(3,9,10,16,cream,3);b(5,9,13,3,cream)}
  if(type==='pause'){b(5,3,3,14,cream);b(12,3,3,14,cream)}
  if(type==='play')for(let i=0;i<11;i++)b(5+i,2+Math.floor(i*.7),1,16-2*Math.floor(i*.7),ink)
  if(type==='check'){l(2,10,7,15,'#139266',3);l(7,15,17,4,'#139266',3)}
}
