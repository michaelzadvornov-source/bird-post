import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {game,outcome,items} from '../server/game.js'
import {server} from '../server/http.js'
import {authenticate,update} from '../server/telegram.js'
import {VERSION,routes} from '../public/flight.js'
import {fly} from './pilot.js'

const token='12345:local-test',version=VERSION
const quick=fly(routes[0]),slow=fly(routes[0],false)
function signed(id,start_param,age=0){
  const fields={query_id:'test',auth_date:String(Math.floor(Date.now()/1000)-age),user:JSON.stringify({id,first_name:'Игрок '+id})}
  if(start_param)fields.start_param=start_param
  const lines=Object.keys(fields).sort().map(k=>k+'='+fields[k]).join('\n')
  const secret=createHmac('sha256','WebAppData').update(token).digest()
  fields.hash=createHmac('sha256',secret).update(lines).digest('hex')
  return new URLSearchParams(fields).toString()
}
test('Проверка Telegram initData и подписанного параметра запуска',()=>{
  const auth=raw=>authenticate(raw,token)
  const ok=signed(1,'d_x')
  assert.deepEqual(auth(ok),{uid:'1',name:'Игрок 1',start:'d_x'})
  for(const bad of ['',ok+'&auth_date=1',ok.replace('d_x','d_y'),ok.replace('test','guest'),signed(1,null,86500),signed(1,null,-300)])assert.throws(()=>auth(bad))
})
test('Каталог и правила сравнения',()=>{
  assert.equal(items.filter(i=>i.price>0&&i.group==='skins').length,10)
  assert.equal(items.filter(i=>i.price>0&&i.group==='gear').length,4)
  assert.equal(items.filter(i=>i.group==='routes').length,3)
  assert.equal(routes.filter(i=>!i.paid).length,10)
  const a={ticks:2100,falls:1},b={ticks:2150,falls:0}
  assert.equal(outcome(a,b,'speed'),'host')
  assert.equal(outcome(a,b,'clean'),'guest')
  assert.equal(outcome(a,{...b,falls:1},'clean'),'host')
  assert.equal(outcome(a,a,'clean'),'draw')
  assert.equal(outcome({},{},'speed'),'draw')
  assert.equal(outcome({},b,'clean'),'guest')
  assert.equal(outcome(a,{},'clean'),'host')
})

async function setup(t,demo=false){
  let time=Date.now()
  const db=game(':memory:',()=>time)
  const calls=[]
  const config={demo,token,username:'testbot',support:'@help',url:'https://example.test'}
  const call=async(method,args)=>{calls.push({method,args});return 'https://t.me/$test'}
  const http=server(config,db,call)
  await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve))
  t.after(()=>{http.close();db.close()})
  const url='http://127.0.0.1:'+http.address().port
  const post=async(id,action,data={},status=200,start)=>{
    const res=await fetch(url+'/api/'+action,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({version,initData:signed(id,start),player:String(id),...data})})
    const json=await res.json()
    assert.equal(res.status,status,action+' '+JSON.stringify(json))
    return json
  }
  for(const id of [1,2,3])await post(id,'boot')
  return {db,post,advance:ms=>time+=ms,url,calls,call,config}
}

for(const mode of ['speed','clean'])test('Два аккаунта через HTTP • '+mode,async t=>{
  const {post,advance}=await setup(t)
  const args={mode,route:0}
  await post(1,'create',args,400)
  await post(1,'solo',{route:0,taps:[0],ticks:1},400)
  await post(1,'solo',{route:0,taps:quick.taps})
  const {id}=await post(1,'create',args)
  const entry=await post(2,'boot',{},200,'d_'+id)
  const link={id:entry.start.slice(2)}
  assert.equal((await post(2,'duel',link)).side,null)
  assert.equal((await post(2,'join',link)).side,'guest')
  await post(3,'join',link,403)
  await post(2,'begin',{id,version:'old'},400)
  const launch=async(user,side)=>{
    const d=await post(user,'begin',link)
    const attempt=d[side].active
    assert.ok(attempt)
    assert.equal((await post(user,'begin',link))[side].active,attempt)
    return {id,attempt}
  }
  const first=await launch(1,'host')
  await post(1,'submit',{...first,taps:quick.taps},400)
  advance(5000)
  assert.equal((await post(1,'submit',{...first,taps:[0]})).host.falls,1)
  assert.equal((await post(1,'submit',{...first,taps:[0]})).host.falls,1)
  const second=await launch(1,'host')
  advance(30000)
  const a=await post(1,'submit',{...second,taps:quick.taps,ticks:1,falls:0})
  assert.equal(a.host.ticks,quick.s.tick)
  assert.equal(a.host.falls,1)
  assert.equal(a.result,null)
  await post(1,'begin',link,400)
  const other=await launch(2,'guest')
  advance(30000)
  const b=await post(2,'submit',{...other,taps:slow.taps})
  assert.equal(b.result,mode==='speed'?'host':'guest')
  assert.equal(b.guest.ticks,slow.s.tick)
  const final=(await post(1,'history'))[0]
  assert.deepEqual(final.host,b.host)
  assert.deepEqual(final.guest,b.guest)
  assert.equal(final.result,b.result)
})
test('Три попытки, прерывание, тайм-аут и истечение срока',async t=>{
  const {post,advance}=await setup(t)
  await post(1,'solo',{route:0,taps:quick.taps})
  const {id}=await post(1,'create',{mode:'speed',route:0})
  await post(2,'join',{id})
  for(let i=0;i<3;i++){
    const attempt=(await post(1,'begin',{id})).host.active
    if(i===0)advance(300001)
    else await post(1,'abandon',{id,attempt})
    assert.equal((await post(1,'duel',{id})).host.falls,i+1)
  }
  await post(1,'begin',{id},400)
  const attempt=(await post(2,'begin',{id})).guest.active
  advance(30000)
  assert.equal((await post(2,'submit',{id,attempt,taps:quick.taps})).result,'guest')
  const d=await post(1,'create',{mode:'clean',route:0})
  advance(49*3600000)
  assert.equal((await post(1,'duel',d)).result,'draw')
  await post(2,'join',d,400)
})

test('Stars • XTR, подмена заказа, отмена, повтор события, /paysupport',async t=>{
  const {post,calls,call,config,db,url}=await setup(t)
  const invoke=u=>update(db,call,config,u)
  await post(1,'profile',{initData:''},401)
  await post(1,'confirm-demo',{payload:'fake'},400)
  await post(1,'equip',{skin:1,gear:0},400)
  await post(1,'solo',{route:10,taps:fly(routes[10]).taps},400)
  assert.equal((await fetch(url+'/.env')).status,404)
  assert.ok((await (await fetch(url)).text()).includes('telegram.org/js/telegram-web-app.js'))
  await post(1,'invoice',{sku:'skins2'})
  assert.deepEqual((await post(1,'boot')).me.inventory,[])
  await post(1,'invoice',{sku:'skins1',amount:1})
  const {method,args:o}=calls.at(-1)
  assert.equal(method,'createInvoiceLink')
  assert.equal(o.currency,'XTR');assert.equal(o.prices.length,1)
  assert.equal(o.prices[0].amount,items.find(i=>i.sku==='skins1').price)
  const p={invoice_payload:o.payload,total_amount:o.prices[0].amount,currency:'XTR'}
  const from={id:1}
  for(const bad of [{from:{id:2}},{currency:'USD'},{total_amount:0},{invoice_payload:'other'}]){
    await invoke({pre_checkout_query:{id:'bad',from,...p,...bad}})
    assert.equal(calls.at(-1).args.ok,false)
    const payment={...p,...bad,telegram_payment_charge_id:'bad'}
    await invoke({update_id:99,message:{from:bad.from||from,successful_payment:payment}})
    assert.deepEqual(db.profile('1').inventory,[])
  }
  await invoke({pre_checkout_query:{id:'valid',from,...p}})
  assert.equal(calls.at(-1).args.ok,true)
  assert.deepEqual(db.profile('1').inventory,[])
  const u={message:{from,successful_payment:{...p,telegram_payment_charge_id:'abc'}}}
  await invoke(u);await invoke(u)
  assert.deepEqual((await post(1,'boot')).me.inventory,['skins1'])
  assert.deepEqual((await post(2,'boot')).me.inventory,[])
  await post(1,'invoice',{sku:'skins1'},400)
  await post(1,'equip',{skin:1,gear:0})
  assert.equal((await post(1,'boot')).me.skin,1)
  await invoke({message:{chat:{id:1,type:'private'},text:'/paysupport'}})
  assert.match(calls.at(-1).args.text,/@help/)
})
test('База сохраняет наряд и платный маршрут после перезапуска',t=>{
  const dir=mkdtempSync(join(tmpdir(),'bird-post-')),file=join(dir,'post.db')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  let db=game(file)
  db.register('42','Игорь')
  for(const sku of ['gear2','skins5','routes10']){
    const invoice=db.order('42',sku)
    const p={currency:'XTR',invoice_payload:invoice.payload,total_amount:invoice.prices[0].amount,telegram_payment_charge_id:'receipt-'+sku}
    assert.equal(db.payment('42',p),'granted')
    assert.equal(db.payment('42',p),'duplicate')
  }
  db.play('42','equip',{skin:5,gear:2})
  db.close()
  db=game(file)
  db.register('42','Игорь')
  const me=db.profile('42')
  assert.equal(me.skin,5);assert.equal(me.gear,2);assert.equal(me.inventory.length,3)
  db.play('42','solo',{route:10,taps:fly(routes[10]).taps,version})
  const d=db.play('42','create',{version,route:10,mode:'clean'})
  db.register('2','Друг')
  assert.throws(()=>db.play('2','join',{version,id:d.id}))
  db.close()
})
test('Локальные тестовые платежи отделены от настоящего Bot API',async t=>{
  const {post,calls}=await setup(t,true)
  const {invoice}=await post(1,'invoice',{sku:'gear3'})
  await post(1,'confirm-demo',{payload:invoice.payload,amount:invoice.prices[0].amount})
  assert.deepEqual((await post(1,'boot')).me.inventory,['gear3'])
  assert.equal(calls.length,0)
})
