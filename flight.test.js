import test from 'node:test'
import assert from 'node:assert/strict'
import {routes,touches,replay,start,step,HZ} from '../public/flight.js'
import {fly} from './pilot.js'

test('Контур полёта над трубой, под ней и у углов',()=>{
  const g={x:120,w:30,top:60,bottom:175}
  assert.equal(touches(125,169,g),false)
  assert.equal(touches(125,169.5,g),true)
  assert.equal(touches(125,66,g),false)
  assert.equal(touches(125,65,g),true)
  assert.equal(touches(115,170,g),false)
  assert.equal(touches(116,172,g),true)
  assert.equal(touches(158,240,g),false)
  assert.equal(touches(144,300,g),true)
})

test('Отклоняются некорректные журналы и взмахи после конца игры',()=>{
  for(const log of [null,[],[1],[0,2,2],[0,3,1],[0,.5],[0,'8'],[0,800],[0,1e9]])assert.equal(replay(routes[0],log),null)
  assert.equal(replay(routes[0],[0]).status,'crash')
})
test('Один журнал при 30, 60, 90, 120 и 144 Гц',()=>{
  const {s,taps}=fly(routes[0])
  for(const fps of [30,60,90,120,144]){
    const q=start()
    let accumulator=0
    while(q.status==='flying'){
      accumulator+=HZ
      while(accumulator>=fps){step(routes[0],q,taps.includes(q.tick));accumulator-=fps}
    }
    assert.deepEqual(q,s)
  }
})
for(const r of routes)test(r.name+' • со всеми кольцами и без них',()=>{
  const quick=fly(r,true,({1:4,7:6,12:2})[r.id]||0,r.id===8?.12:.08)
  const slow=fly(r,false,r.id===11?1:0)
  for(const trial of [quick,slow]){
    assert.equal(trial.s.status,'finish')
    assert.deepEqual(replay(r,trial.taps),trial.s)
  }
  assert.equal(quick.s.mask,(1<<r.rings.length)-1)
  assert.equal(slow.s.mask,0)
  assert.ok(quick.s.tick<slow.s.tick)
})
