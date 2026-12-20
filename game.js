import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {routes,VERSION,replay,HZ} from '../public/flight.js'
import {catalog} from '../public/catalog.js'
import prices from '../config/prices.json' with {type:'json'}

export const items=catalog(prices)
const bySku=new Map(items.map(item=>[item.sku,item]))
for(const item of items){
  if(!Number.isSafeInteger(item.price)||item.price<(item.index===0?0:1))throw Error('Проверьте цены в config/prices.json')
}
const token=()=>randomBytes(16).toString('hex')
export function check(value,message='Запрос не принят',status=400){
  if(!value)throw Object.assign(new Error(message),{status})
}
export function outcome(a,b,mode){
  if(!a.ticks&&!b.ticks)return 'draw'
  if(!a.ticks)return 'guest'
  if(!b.ticks)return 'host'
  const diff=(mode==='clean'&&a.falls-b.falls)||a.ticks-b.ticks
  return diff===0?'draw':diff<0?'host':'guest'
}

export function game(path,now=Date.now){
  const db=new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS players(
      id TEXT PRIMARY KEY, name TEXT NOT NULL, skin INTEGER DEFAULT 0, gear INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS purchases(
      uid TEXT REFERENCES players, sku TEXT, charge TEXT UNIQUE, PRIMARY KEY(uid,sku)
    );
    CREATE TABLE IF NOT EXISTS orders(
      id TEXT PRIMARY KEY, uid TEXT REFERENCES players, sku TEXT, price INTEGER, created INTEGER,
      checkout TEXT, reserved INTEGER, charge TEXT UNIQUE
    );
    CREATE INDEX IF NOT EXISTS order_lookup ON orders(uid,sku);
    CREATE TABLE IF NOT EXISTS wins(
      uid TEXT REFERENCES players, route INTEGER, version TEXT, ticks INTEGER,
      PRIMARY KEY(uid,route,version)
    );
    CREATE TABLE IF NOT EXISTS duels(
      id TEXT PRIMARY KEY, host TEXT REFERENCES players, guest TEXT REFERENCES players,
      route INTEGER, version TEXT, mode TEXT, until INTEGER
    );
    CREATE INDEX IF NOT EXISTS host_duels ON duels(host,until DESC);
    CREATE INDEX IF NOT EXISTS guest_duels ON duels(guest,until DESC);
    CREATE TABLE IF NOT EXISTS attempts(
      id TEXT PRIMARY KEY, duel TEXT REFERENCES duels, uid TEXT REFERENCES players,
      opened INTEGER, result TEXT, ticks INTEGER, log TEXT
    );
    CREATE INDEX IF NOT EXISTS history ON attempts(duel,uid);
    CREATE TABLE IF NOT EXISTS cursor(offset INTEGER);
    INSERT INTO cursor SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM cursor);
  `)
  const one=(sql,...args)=>db.prepare(sql).get(...args)
  const all=(sql,...args)=>db.prepare(sql).all(...args)
  const run=(sql,...args)=>db.prepare(sql).run(...args)
  function atomic(fn){
    db.exec('BEGIN IMMEDIATE')
    try{const data=fn();db.exec('COMMIT');return data}
    catch(e){db.exec('ROLLBACK');throw e}
  }
  const register=(uid,name)=>run('INSERT INTO players(id,name) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name',uid,name)
  const owned=(uid,sku)=>bySku.has(sku)&&(bySku.get(sku).price===0||!!one('SELECT 1 FROM purchases WHERE uid=? AND sku=?',uid,sku))
  const access=(uid,route)=>{
    check(Number.isInteger(route)&&routes[route],'Нет такого маршрута')
    check(!routes[route].paid||owned(uid,'routes'+route),'Сначала откройте маршрут в магазине')
  }
  function profile(uid){
    const player=one('SELECT name,skin,gear FROM players WHERE id=?',uid)
    const inventory=all('SELECT sku FROM purchases WHERE uid=?',uid).map(x=>x.sku)
    const records=Object.fromEntries(all('SELECT route,ticks FROM wins WHERE uid=? AND version=?',uid,VERSION).map(r=>[r.route,r.ticks]))
    return {...player,inventory,records}
  }
  const win=(uid,route,ticks)=>run('INSERT INTO wins VALUES(?,?,?,?) ON CONFLICT(uid,route,version) DO UPDATE SET ticks=min(ticks,excluded.ticks)',uid,route,VERSION,ticks)
  function stats(duel,uid){
    if(!uid)return null
    const name=one('SELECT name FROM players WHERE id=?',uid).name
    const rows=all('SELECT id,result,ticks FROM attempts WHERE duel=? AND uid=?',duel,uid)
    const ticks=rows.find(r=>r.result==='finish')?.ticks||null
    const falls=rows.filter(r=>r.result==='crash').length
    return {name,ticks,falls,used:rows.length,done:!!ticks||falls>=3,active:rows.find(r=>!r.result)?.id}
  }
  function view(uid,id){
    check(typeof id==='string')
    const d=one('SELECT * FROM duels WHERE id=?',id)
    check(d,'Вызов не найден',404)
    check(d.version===VERSION,'Это вызов из предыдущей версии игры')
    const side=d.host===uid?'host':d.guest===uid?'guest':null
    check(side||!d.guest,'Этот вызов уже принят другим игроком',403)
    const expired=now()>=d.until
    run("UPDATE attempts SET result='crash' WHERE duel=? AND result IS NULL AND (opened<=? OR ?=1)",id,now()-300000,+expired)
    const host=stats(id,d.host),guest=stats(id,d.guest)
    if(side!=='host')delete host.active
    if(guest&&side!=='guest')delete guest.active
    const result=expired||host.done&&guest?.done?outcome(host,guest||{},d.mode):null
    return {id,route:d.route,mode:d.mode,until:d.until,side,host,guest,result}
  }
  function play(uid,action,b){
    return atomic(()=>{
      const {id,route,mode,version,taps,attempt}=b
      if(action==='profile')return profile(uid)
      if(action==='equip'){
        check(Number.isInteger(b.skin)&&Number.isInteger(b.gear)&&owned(uid,'skins'+b.skin)&&owned(uid,'gear'+b.gear),'Сначала купите выбранные вещи')
        run('UPDATE players SET skin=?,gear=? WHERE id=?',b.skin,b.gear,uid)
        return profile(uid)
      }
      if(action==='history'){
        return all('SELECT id FROM duels WHERE version=? AND (host=? OR guest=?) ORDER BY until DESC LIMIT 50',VERSION,uid,uid).map(x=>view(uid,x.id))
      }
      if(action==='duel')return view(uid,id)
      check(version===VERSION,'Игра обновилась. Перезагрузите страницу.')
      if(action==='solo'){
        access(uid,route)
        const s=replay(routes[route],taps)
        check(s?.status==='finish','Сервер не подтвердил финиш')
        win(uid,route,s.tick)
        return profile(uid)
      }
      if(action==='create'){
        access(uid,route)
        check(['speed','clean'].includes(mode))
        check(one('SELECT 1 FROM wins WHERE uid=? AND route=? AND version=?',uid,route,VERSION),'Сначала доставьте письмо')
        const key=token()
        run('INSERT INTO duels(id,host,route,version,mode,until) VALUES(?,?,?,?,?,?)',key,uid,route,VERSION,mode,now()+48*3600000)
        return view(uid,key)
      }
      const d=view(uid,id)
      if(action==='join'){
        if(!d.side){
          check(!d.result,'Время вызова истекло')
          access(uid,d.route)
          run('UPDATE duels SET guest=? WHERE id=?',uid,id)
        }
        return view(uid,id)
      }
      check(d.side,'Сначала примите вызов')
      const me=d[d.side]
      if(action==='begin'){
        check(!d.result&&!me.done,'Попытки закончились')
        if(!me.active)run('INSERT INTO attempts(id,duel,uid,opened) VALUES(?,?,?,?)',token(),id,uid,now())
      }else if(action==='submit'||action==='abandon'){
        check(typeof attempt==='string')
        const a=one('SELECT * FROM attempts WHERE id=? AND duel=? AND uid=?',attempt,id,uid)
        check(a,'Попытка не найдена')
        if(a.result)return d // retry after lost HTTP response
        check(!d.result&&attempt===me.active)
        const s=action==='abandon'?{status:'crash',tick:null}:replay(routes[d.route],taps)
        check(s,'Некорректный журнал взмахов')
        check(!s.tick||now()-a.opened+300>=s.tick*1000/HZ,'Попытка отправлена слишком рано')
        run('UPDATE attempts SET result=?,ticks=?,log=? WHERE id=?',s.status,s.tick,action==='submit'?JSON.stringify(taps):null,attempt)
        if(s.status==='finish')win(uid,d.route,s.tick)
      }else check(false,'Метод не найден',404)
      return view(uid,id)
    })
  }
  function order(uid,sku){
    const spec=bySku.get(sku)
    check(spec?.price&&!owned(uid,sku),'Товар уже доступен или не найден')
    const id=token()
    run('INSERT INTO orders(id,uid,sku,price,created) VALUES(?,?,?,?,?)',id,uid,sku,spec.price,now())
    return {title:spec.name,description:'Птичья почта • '+({skins:'Скин',gear:'Аксессуар',routes:'Маршрут'})[spec.group],
      payload:id,currency:'XTR',provider_token:'',prices:[{label:spec.name,amount:spec.price}]}
  }
  function match(uid,p){
    const o=typeof p?.invoice_payload==='string'&&one('SELECT * FROM orders WHERE id=?',p.invoice_payload)
    if(o&&o.uid===uid&&p.currency==='XTR'&&o.price===p.total_amount&&bySku.has(o.sku))return o
  }
  function checkout(q){
    return atomic(()=>{
      const o=match(String(q.from.id),q)
      if(!o||!q.id||o.charge||owned(o.uid,o.sku)||o.price!==bySku.get(o.sku).price||now()-o.created>3600000)return false
      const previous=one('SELECT id,checkout FROM orders WHERE uid=? AND sku=? AND reserved>? AND charge IS NULL',o.uid,o.sku,now()-120000)
      if(previous)return previous.id===o.id&&previous.checkout===q.id
      run('UPDATE orders SET checkout=?, reserved=? WHERE id=?',q.id,now(),o.id)
      return true
    })
  }
  function payment(uid,p){
    return atomic(()=>{
      const o=match(uid,p),charge=p.telegram_payment_charge_id
      if(!o||typeof charge!=='string'||!charge)return 'invalid'
      if(o.charge===charge)return 'duplicate'
      if(o.charge||owned(uid,o.sku)||one('SELECT 1 FROM orders WHERE charge=?',charge))return 'conflict'
      run('UPDATE orders SET charge=? WHERE id=?',charge,o.id)
      run('INSERT INTO purchases VALUES(?,?,?)',uid,o.sku,charge)
      return 'granted'
    })
  }
  return {register,play,profile,order,checkout,payment,close:()=>db.close(),
    offset:()=>one('SELECT offset FROM cursor').offset,ack:n=>run('UPDATE cursor SET offset=?',n)}
}
