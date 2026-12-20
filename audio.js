let ctx,gain,timer,beat=0,playing=false
export let sound=true
try{sound=localStorage.getItem('post-audio')!=='off'}catch{}
export function unlock(){
  if(!sound)return
  if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    ctx=new Audio()
    gain=ctx.createGain();gain.gain.value=.45;gain.connect(ctx.destination)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function note(freq,dur,volume,type='square',end=freq,delay=0){
  if(!ctx||!sound)return
  const t=ctx.currentTime+delay,osc=ctx.createOscillator(),amp=ctx.createGain()
  osc.type=type;osc.frequency.value=freq
  osc.frequency.exponentialRampToValueAtTime(end,t+dur)
  amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.0001,t+dur)
  osc.connect(amp);amp.connect(gain);osc.start(t);osc.stop(t+dur)
}
export function effect(name){
  if(name==='flap')note(340,.105,.115,'square',810)
  if(name==='crash')note(310,.42,.24,'sawtooth',52)
  if(name==='ring'){note(930,.18,.11);note(1397,.3,.095,'square',1397,.085)}
  if(name==='click')note(580,.09,.08,'square',780)
  if(name==='finish')[523,659,784,1047,1319,1568].forEach((v,i)=>note(v,.45,.12,'square',v,i*.095))
}
const tune=[76,79,81,0,79,76,72,74,76,0,72,0,67,0,0,0,69,72,76,0,74,71,67,0,69,0,71,72,74,0,0,0,
  76,79,84,0,83,79,76,74,76,0,79,0,81,0,0,0,77,76,74,0,71,74,79,0,76,0,72,0,72,0,0,0]
const freq=n=>440*2**((n-69)/12)
export function music(on){
  playing=on
  clearInterval(timer)
  if(on&&sound)timer=setInterval(()=>{
    if(beat%4===0)note(freq([48,45,41,43,48,45,41,43][Math.floor(beat/8)]),.4,.11,'triangle')
    if(tune[beat])note(freq(tune[beat]),.26,.057)
    beat=(beat+1)%tune.length
  },155)
}
export function toggle(){
  sound=!sound
  try{localStorage.setItem('post-audio',sound?'on':'off')}catch{}
  unlock()
  if(gain)gain.gain.value=sound?.45:0
  music(playing);effect('click')
}
