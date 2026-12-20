import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {VERSION} from '../public/flight.js'
import {items,check} from './game.js'
import {authenticate,update} from './telegram.js'

export function server(config,db,call){
  const {demo,token,username}=config
  const files=new Set(['index.html','main.js','art.js','flight.js','catalog.js','audio.js','style.css','icons.js'])
  const mime={js:'text/javascript',html:'text/html',css:'text/css'}
  const buckets=new Map()
  function limit(key,max){
    const t=Date.now()
    if(buckets.size>5000)for(const [k,v] of buckets)if(t>v.end)buckets.delete(k)
    if(!buckets.has(key)||buckets.get(key).end<t)buckets.set(key,{end:t+60000,count:0})
    check(++buckets.get(key).count<=max,'Слишком много запросов. Подождите минуту.',429)
  }
  return createServer(async(req,res)=>{
    const send=(obj,status=200)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(obj))
    }
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'")
    try{
      const host=req.headers.host
      if(demo){
        check(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host),'Демо работает только на этом компьютере',403)
        if(req.headers.origin)check(req.headers.origin==='http://'+host,'Недоступно',403)
      }
      const path=req.url.split('?')[0]
      if(req.method==='GET'){
        const file=path==='/'?'index.html':path.slice(1)
        check(files.has(file),'Нет страницы',404)
        let content=await readFile(new URL('../public/'+file,import.meta.url),'utf8')
        if(file==='index.html'&&!demo)content=content.replace('<!-- telegram -->','<script src="https://telegram.org/js/telegram-web-app.js?65"></script>')
        res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]+'; charset=utf-8'})
        return res.end(content)
      }
      check(req.method==='POST'&&path.startsWith('/api/')&&req.headers['content-type']==='application/json')
      const action=path.slice(5)
      let raw=''
      req.setEncoding('utf8')
      for await(const part of req){raw+=part;check(raw.length<=65536,'Слишком большой запрос',413)}
      const b=JSON.parse(raw)
      check(b&&typeof b==='object')
      const person=demo?(b.player==='2'?{uid:'demo2',name:'Миша'}:{uid:'demo1',name:'Аня'}):authenticate(b.initData,token)
      const {uid,name,start}=person
      limit(uid,240)
      if(action==='boot'){
        db.register(uid,name)
        return send({me:db.profile(uid),start,demo,username,items,version:VERSION,support:config.support})
      }
      check(db.profile(uid).name,'Откройте игру заново')
      if(action==='invoice'){
        limit(uid+'-order',20)
        const invoice=db.order(uid,b.sku)
        if(demo)return send({invoice})
        const url=await call('createInvoiceLink',invoice)
        return send({url})
      }
      if(action==='confirm-demo'&&demo){
        const p={invoice_payload:b.payload,currency:'XTR',total_amount:b.amount}
        const from={id:uid}
        check(db.checkout({...p,id:randomUUID(),from}),'Этот тестовый счёт недоступен')
        await update(db,null,config,{message:{from,successful_payment:{...p,telegram_payment_charge_id:randomUUID()}}})
        return send(db.profile(uid))
      }
      if(action==='create')limit(uid+'-create',15)
      send(db.play(uid,action,b))
    }catch(error){
      if(!error.status&&!(error instanceof SyntaxError))console.error(error.message)
      send({error:error.status?error.message:'Запрос не выполнен. Попробуйте ещё раз.'},error.status||(error instanceof SyntaxError?400:500))
    }
  })
}
