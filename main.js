import {VERSION,HZ,routes,clock,start,step,SCALE} from './flight.js'
import {skins,gear} from './catalog.js'
import {surface,bird,icon,logo,playText} from './icons.js'
import {homeScene,background,flightScene,thumbnail} from './art.js'
import {effect,music,toggle,sound,unlock} from './audio.js'

const $=q=>document.querySelector(q)
const ui=$('#ui'),c=$('#world').getContext('2d')
c.imageSmoothingEnabled=false
const tg=window.Telegram?.WebApp
const query=new URLSearchParams(location.search)
let player=query.get('player')==='2'?'2':'1'
let settings,me,screen='loading',round=null,duel,modeRoute,preview,invoice
let noticeTimer,watcher,loading=false,returnDuel=null
let revision=0
const tiles=new Map()
const escape=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[v])
const el=(cls,w,h,draw)=>`<canvas class="${cls}" width="${w}" height="${h}" data-draw="${draw}" aria-hidden="true"></canvas>`
const ic=name=>el('icon',20,20,name)
const sample=(s,g)=>el('sample',46,33,'bird-'+s+'-'+g)
const thumb=i=>el('thumb',112,66,'scene-'+i)
const btn=(a,label,cls='')=>`<button class="btn ${cls}" data-a="${a}">${label}</button>`
const chip=(a,name,title)=>`<button class="chip" data-a="${a}" aria-label="${title}">${ic(name)}</button>`
const soundChip=()=>chip('sound',sound?'sound':'mute',sound?'Выключить звук':'Включить звук')
const back=a=>btn(a,'Назад','dark')
const price=n=>`<span class="price">${n} ${ic('star')}</span>`
const panel=html=>`<div class="veil"><section class="panel">${html}</section></div>`
const nameMode=mode=>mode==='clean'?'Без ошибок':'Кто быстрее'
const product=sku=>settings.items.find(i=>i.sku===sku)
const own=sku=>product(sku)?.price===0||me.inventory.includes(sku)
const openRoute=id=>!routes[id].paid||own('routes'+id)
const nextRoute=()=>routes.find(r=>openRoute(r.id)&&!me.records[r.id])?.id??0
const number=n=>String(n+1).padStart(2,'0')
function drawIcons(container=ui){
  for(const canvas of container.querySelectorAll('canvas[data-draw]')){
    const context=canvas.getContext('2d'),[type,a,b]=canvas.dataset.draw.split('-')
    context.imageSmoothingEnabled=false
    if(type==='logo')logo(context)
    else if(type==='playText')playText(context)
    else if(type==='bird')bird(context,23,16,1,+a,+b,1)
    else if(type==='scene'){
      if(!tiles.has(a))tiles.set(a,thumbnail(+a))
      context.drawImage(tiles.get(a),0,0)
    }else icon(context,type)
  }
}
function show(id,html){
  revision++;clearInterval(watcher)
  if(id!=='flight'&&id!=='pause')music(false)
  if(round&&id!=='flight'&&id!=='pause'&&id!=='saving')round=null
  screen=id;ui.innerHTML=html;drawIcons()
  if(tg?.isVersionAtLeast('6.1'))id==='home'?tg.BackButton.hide():tg.BackButton.show()
}
function page(title,body,close='home'){
  return `<section class="page"><div class="topbar">${chip(close,'back','Назад')}<h1>${title}</h1>${soundChip()}</div>${body}</section>`
}
function notice(msg){
  clearTimeout(noticeTimer)
  $('#notice').textContent=msg
  noticeTimer=setTimeout(()=>$('#notice').textContent='',3500)
}
async function api(action,data={}){
  const res=await fetch('/api/'+action,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({initData:tg?.initData||'',version:VERSION,player,...data}),signal:AbortSignal.timeout(14000)})
  const result=await res.json()
  if(!res.ok)throw Error(result.error||'Запрос отклонён')
  return result
}
function message(e){return e instanceof TypeError||e.name==='TimeoutError'?'Нет связи с сервером. Повторите ещё раз.':e.message}
async function boot(){
  try{
    settings=await api('boot')
    if(settings.version!==VERSION)throw Error('Игра обновилась. Перезагрузите страницу.')
    me=settings.me
    const code=settings.demo?query.get('startapp'):settings.start
    if(/^d_[0-9a-f]{32}$/.test(code)){
      try{return displayDuel(await api('duel',{id:code.slice(2)}))}
      catch(e){notice(message(e))}
    }
    home()
  }catch(e){show('error',panel(`<h2>Птичья почта</h2><p>${escape(message(e))}</p>${btn('reload','Повторить','gold')}`))}
}
function home(){
  returnDuel=null
  show('home',`<section class="home"><div class="topbar">
    <button class="chip count" data-a="routes" aria-label="Доставлено писем">${ic('mail')} ${Object.keys(me.records).length} / 13</button>
    <div class="flex">${soundChip()}${chip('help','help','Как играть')}</div>
    </div>${el('logo',216,81,'logo')}
    <div class="actions">
    <button data-a="play-${nextRoute()}" aria-label="Играть" class="btn gold">${ic('play')}${el('play-word',106,29,'playText')}</button>
    <div class="row">${btn('routes',ic('map')+'Маршруты')}${btn('shop',ic('shop')+'Магазин')}</div>
    ${btn('history',ic('duel')+'Вызовы','dark')}</div></section>`)
}
function help(){
  show('help',panel(`<h2>Как играть</h2>${sample(me.skin,me.gear)}
    <p>Касание экрана или пробел — взмах крыльями. Между взмахами птичка снижается.</p>
    <p>Облетай препятствия и не касайся границ. Золотые кольца ускоряют полёт. Пересеки финишную черту на любой высоте.</p>
    <p>После доставки вызови друга. У каждого будет три попытки до первого финиша.</p>
    <p class="small sub">${settings.demo?'Локальная игра • '+me.name+'. Все платежи здесь тестовые.':'Помощь с покупками • /paysupport в чате бота.'}</p>
    ${btn('home','Понятно','gold')}`))
}
function routeList(){
  show('routes',page('Маршруты',`<div class="scroll">${routes.map(r=>{
    const time=me.records[r.id],locked=!openRoute(r.id)
    return `<button class="tile" data-a="${locked?'shopRoute':'play'}-${r.id}">${thumb(r.id)}
      <span><b>${r.name}</b><small>${number(r.id)} / 13 &nbsp; ${time?clock(time):locked?'За Stars':r.paid?'Куплено':'Свободно'}</small></span>
      ${locked?price(product('routes'+r.id).price):ic(time?'check':'play')}</button>`
  }).join('')}</div>`))
}
function shop(group='skins',idx,from=null){
  returnDuel=from
  preview={skin:me.skin,gear:me.gear,route:idx??10,group}
  drawShop()
}
function drawShop(scroll=0){
  const {skin,gear:g,group,route}=preview
  const idx=group==='skins'?skin:group==='gear'?g:route
  const spec=product(group+idx),available=own(spec.sku)
  const canEquip=own('skins'+skin)&&own('gear'+g)
  const wearing=skin===me.skin&&g===me.gear
  let action
  if(!available)action=btn('buy','Купить за '+price(spec.price),'gold')
  else if(group==='routes')action=btn(returnDuel?'returnDuel':'play-'+route,returnDuel?'К вызову':'Лететь','gold')
  else if(!canEquip)action=btn('resetLook','Снять некупленные вещи')
  else if(!wearing)action=btn('equip','Надеть','gold')
  else action='<p class="tag">Уже надето</p>'
  const labels={skins:'Птички',gear:'Аксессуары',routes:'Маршруты'}
  show('shop',page('Магазин',`<canvas class="preview" width="216" height="96"></canvas>
    <div class="tabs">${Object.keys(labels).map(k=>`<button class="${group===k?'selected':''}" data-a="tab-${k}">${labels[k]}</button>`).join('')}</div>
    <div class="scroll"><div class="grid">${settings.items.filter(i=>i.group===group).map(i=>{
      const active=i.index===idx,has=own(i.sku)
      return `<button class="slot ${active?'selected':''}" data-a="try-${i.index}">${group==='routes'?thumb(i.index):group==='skins'?sample(i.index,0):sample(skin,i.index)}
        ${i.name}${has?'<small>'+(i.index===0?'Бесплатно':'Куплено')+'</small>':price(i.price)}</button>`
    }).join('')}</div></div>
    <div class="order"><strong>${group==='routes'?spec.name:skins[skin]+' · '+gear[g]}</strong>${action}</div>`,returnDuel?'returnDuel':'home'))
  $('.scroll').scrollTop=scroll
}
function confirmBuy(){
  const {skin,gear:g,route,group}=preview
  const i=product(group+(group==='skins'?skin:group==='gear'?g:route))
  invoice={item:i}
  show('buy',panel(`<div class="kicker">${settings.demo?'Тестовая покупка':'Telegram Stars'}</div><h2>${i.name}</h2>
    ${group==='routes'?thumb(route):sample(skin,g)}
    <p>Откроется один товар для этого аккаунта. ${group==='routes'?'Маршрут можно проходить сколько угодно раз.':'Внешний вид не влияет на полёт.'}</p>
    <p class="small sub">${settings.demo?'Списаний не будет.':('Нажимая «Оплатить», вы принимаете условия /terms. Поддержка • '+escape(settings.support))}</p>
    ${btn('invoice','Оплатить '+price(i.price),'gold')}${btn('cancel','Отмена','dark')}`))
}
async function pay(){
  const {item}=invoice
  const res=await api('invoice',{sku:item.sku})
  if(settings.demo){
    invoice.test=res.invoice
    show('demo',panel(`<h2>Тестовый счёт</h2><p>${item.name} · ${item.price} Stars</p><p>Деньги не списываются.</p>
      ${btn('paid','Подтвердить оплату','gold')}${btn('cancel','Отменить','dark')}`))
  }else if(tg?.isVersionAtLeast('6.1')){
    tg.openInvoice(res.url,status=>{
      if(status==='cancelled'||status==='failed'){drawShop();notice(status==='failed'?'Ошибка оплаты':'Оплата отменена');return}
      drawShop();notice('Проверяем оплату…');syncPaid(item.sku)
    })
  }else notice('Обновите Telegram для оплаты')
}
async function syncPaid(sku){
  for(let i=0;i<15;i++){
    try{
      me=await api('profile')
      if(own(sku)){
        if(screen==='shop')drawShop()
        notice('Покупка доступна');return
      }
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,1500))
  }
  notice('Платёж ещё не подтверждён. Проверьте магазин позже.')
}
function modes(id){
  modeRoute=id
  show('modes',panel(`<div class="kicker">Вызов другу</div><h2>${routes[id].name}</h2>
    <p>У каждого до трёх новых попыток за 48 часов. Засчитывается первый финиш. Если справится только один, он победит.</p>
    ${btn('create-speed','Кто быстрее','gold')}<p class="small sub">Побеждает меньшее время полёта.</p>
    ${btn('create-clean','Без ошибок')}<p class="small sub">Сначала сравним падения, затем время. При равном счёте — ничья.</p>
    ${back('home')}`))
}
function summary(d){
  if(d.result==='draw')return 'Ничья'
  if(d.result)return d.result===d.side?'Вы победили!':'Победил соперник'
  if(!d.side)return 'Вас вызывают!'
  if(!d.guest)return 'Ждём друга'
  if(d[d.side].done)return 'Ждём результат'
  return 'Вызов принят'
}
function linkFor(d){
  if(settings.demo)return location.origin+'/?player='+(player==='1'?'2':'1')+'&startapp=d_'+d.id
  return 'https://t.me/'+settings.username+'?startapp=d_'+d.id
}
function share(){
  if(settings.demo){
    const link=linkFor(duel)
    show('share',panel(`<h2>Тестовая ссылка</h2><p>Откройте её в другой вкладке. Там будет второй тестовый профиль.</p>
      <input id="invite" readonly value="${escape(link)}"><p class="small sub">Ссылка действует только на этом компьютере.</p>
      ${btn('copy','Скопировать','gold')}${back('returnDuel')}`))
    return
  }
  const params=new URLSearchParams({url:linkFor(duel),text:'Птичья почта • '+routes[duel.route].name+'\n'+nameMode(duel.mode)+' — попробуешь облететь меня?'})
  tg.openTelegramLink('https://t.me/share/url?'+params)
}
async function history(){
  const list=await api('history')
  show('history',page('Вызовы',`<div class="scroll">${list.length?list.map(d=>`<button class="tile" data-a="duel-${d.id}">${thumb(d.route)}
    <span><b>${routes[d.route].name}</b><small>${nameMode(d.mode)} · ${escape(d[d.side==='host'?'guest':'host']?.name||'Друг')}</small><small>${summary(d)}</small></span>${ic('duel')}</button>`).join(''):
    panel(`<h2>Вызови друга</h2><p>Доставь письмо и выбери «Бросить вызов» на финише. Здесь появятся результаты.</p>${btn('routes','Выбрать маршрут','gold')}${back('home')}`)} </div>`))
}
function displayDuel(d){
  duel=d;returnDuel=null
  const mine=d[d.side]
  const line=side=>{
    const a=d[side]
    if(!a)return '<div class="paper">Второй игрок пока не присоединился</div>'
    return `<div class="paper"><div class="record"><div>${d.side===side?'Вы · ':''}${escape(a.name)}</div>
       <b>${a.ticks?clock(a.ticks):a.done||d.result?'Без финиша':a.active?'В полёте':'—'}</b></div>
       <div class="small between"><span>Падения · ${a.falls}</span><span>Попытки · ${a.used}/3</span></div></div>`
  }
  let actions=''
  if(!d.result){
    if(!d.side)actions=openRoute(d.route)?btn('join','Принять вызов','gold'):btn('unlock','Открыть маршрут за '+price(product('routes'+d.route).price),'gold')
    else{
      if(d.side==='host'&&!d.guest)actions+=btn('share','Отправить другу','gold')
      if(mine.active)actions+=btn('abandon','Засчитать прерванную попытку как падение')
      else if(!mine.done)actions+=btn('begin','Лететь · попытка '+(mine.used+1)+' из 3',d.guest?'gold':'')
    }
  }else if(mine?.ticks)actions=btn('modes-'+d.route,'Новый вызов','gold')
  show('duel',panel(`<div class="kicker">${nameMode(d.mode)} · ${routes[d.route].name}</div>
    <h2>${summary(d)}</h2>
    <div class="scoreboard">${line('host')}${line('guest')}</div>
    <p class="small sub">${d.mode==='speed'?'Побеждает меньшее время.':'Сначала сравниваем падения, затем время.'} Засчитывается первый финиш.${d.result?'':' На попытку — 5 минут. Завершение '+new Date(d.until).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'.'}</p>
    ${actions}${btn('history','Все вызовы','dark')}<button class="link" data-a="home">В меню</button>`))
  if(!d.result){
    const rev=revision
    watcher=setInterval(async()=>{
      if(document.hidden||loading)return
      try{
        const next=await api('duel',{id:d.id})
        if(rev===revision&&!loading&&JSON.stringify(next)!==JSON.stringify(d))displayDuel(next)
      }catch(e){if(rev===revision){clearInterval(watcher);notice(message(e))}}
    },4000)
  }
}
function begin(route,d=null,auto=false){
  round={route:routes[route],d,s:start(),log:[],phase:'ready',buffer:0,flap:false}
  flightUI()
  if(auto)tap()
}
function flightUI(){
  const {route:r,d,phase}=round
  show('flight',`<div class="flight">
    <div class="hud">${chip('pause','pause','Пауза')}<div class="track">${ic('mail')}<i><em id="bar"></em></i><b id="percent">0%</b></div>${soundChip()}</div>
    ${phase==='ready'?`<div class="ready"><strong>${r.name}</strong><span>${r.hint}</span></div>
    <div class="tip">Коснись экрана для взмаха<br><small>или нажми пробел</small></div>`:''}
    <div class="between foot"><span>${d?'Попытка '+d[d.side].used+' / 3':'Маршрут '+number(r.id)}</span><b id="timer">0,00 с</b></div>
    </div>`)
  round.bar=$('#bar');round.percent=$('#percent');round.clock=$('#timer')
  round.last=performance.now()
  if(phase==='running')music(true)
}
function tap(){
  if(screen!=='flight'||!round||document.hidden)return
  const q=round
  if(q.phase==='ready'){
    q.phase='running';q.last=performance.now()
    $('.ready')?.remove();$('.tip')?.remove();music(true)
  }
  if(q.phase==='running'&&!q.flap){
    q.flap=true;effect('flap')
  }
}
function pause(){
  if(screen!=='flight'||!['ready','running'].includes(round.phase))return
  music(false)
  show('pause',panel(`<h2>Пауза</h2><p>${round.route.name}</p>
    ${round.d?'<p class="small sub">На попытку даётся 5 минут, включая паузы. Выход засчитается как падение.</p>':''}
    ${btn('resume','Продолжить','gold')}${btn(round.d?'abandon':'home',round.d?'Выйти из попытки':'В меню','dark')}`))
}
function result(q){
  const r=q.route,d=q.d,success=q.s.status==='finish',last=r.id===routes.length-1
  const winner=success?`<h2>Письмо доставлено!</h2><div class="time">${clock(q.s.tick)}</div>`:'<h2>Птичка упала!</h2>'
  const next=last?0:r.id+1
  let actions=''
  if(d){
    duel=d
    if(!d.result&&!d[d.side].done)actions+=btn('againDuel','Повторить · '+(d[d.side].used+1)+' / 3','gold')
    actions+=btn('returnDuel',d.result?'Итог дуэли':'Результаты дуэли','dark')
  }else if(success){
    actions=btn(openRoute(next)?'play-'+next:'routes','Дальше','gold')+btn('retry-'+r.id,'Повторить')+btn('modes-'+r.id,ic('duel')+'Бросить вызов','dark')
  }else actions=btn('retry-'+r.id,'Повторить','gold')+btn('routes','Маршруты','dark')
  show('result',panel(`<div class="kicker">${r.name}</div>
    ${sample(me.skin,me.gear)}${winner}
    ${d?`<p>${summary(d)} · Падения ${d[d.side].falls}</p>`:success?'':`<p>Пройдено ${Math.floor(q.s.x/SCALE/r.finish*100)}%</p>`}
    ${actions}<button class="link" data-a="home">В меню</button>`))
}
async function finish(q){
  if(!q.d&&q.s.status==='crash')return result(q)
  show('saving',panel('<p>Проверяем полёт…</p>'))
  try{
    if(q.d){
      const attempt=q.d[q.d.side].active
      q.d=await api('submit',{id:q.d.id,attempt,taps:q.log})
      if(q.s.status==='finish'&&q.d[q.d.side].ticks!==q.s.tick){
        displayDuel(q.d);notice('Время попытки закончилось.');return
      }
      if(q.s.status==='finish')me.records[q.route.id]=Math.min(q.s.tick,me.records[q.route.id]||Infinity)
    }else me=await api('solo',{route:q.route.id,taps:q.log})
    result(q)
  }catch(e){
    show('saving',panel(`<p>${escape(message(e))}</p>${btn('resend','Отправить ещё раз','gold')}${btn(q.d?'returnDuel':'home','Выйти','dark')}`))
  }
}
function animateFlight(now){
  const q=round,{s,route:r}=q
  const elapsed=Math.max(0,now-q.last);q.last=now
  if(q.phase==='running'){
    if(elapsed>500)return pause()
    q.buffer+=elapsed*HZ
    while(q.buffer>=1000&&s.status==='flying'){
      if(q.flap)q.log.push(s.tick)
      const prev=s.mask
      step(r,s,q.flap);q.flap=false;q.buffer-=1000
      if(s.mask!==prev)effect('ring')
    }
    const percent=Math.min(100,Math.floor(s.x/SCALE/r.finish*100))
    q.bar.style.width=percent+'%';q.percent.textContent=percent+'%'
    q.clock.textContent=(s.tick/HZ).toFixed(2).replace('.',',')+' с'
    if(s.status!=='flying'){
      q.phase='ending';q.ended=now;music(false);effect(s.status)
    }
  }
  const delay=now-q.ended
  flightScene(c,r,s,now/1000,me,s.status==='crash'?delay**2/710:0)
  if(q.phase==='ending'&&delay>(s.status==='finish'?420:340))finish(q)
}
let lastDraw=0,lastScreen=''
const backdrop=surface(216,384)
function frame(now){
  requestAnimationFrame(frame)
  if(document.hidden)return
  if(screen==='flight'){
    lastScreen=screen
    return animateFlight(now)
  }
  if(screen==='pause'||screen==='saving')return
  const t=now/1000
  if(lastScreen===screen&&(!['home','shop'].includes(screen)||now-lastDraw<40))return
  lastDraw=now;lastScreen=screen
  if(screen==='home')homeScene(c,t,me.skin,me.gear)
  else if(screen==='shop'){
    const view=$('.preview').getContext('2d')
    view.imageSmoothingEnabled=false
    const id=preview.group==='routes'?preview.route:0
    background(backdrop.getContext('2d'),id,t*14,t)
    view.drawImage(backdrop,0,-169)
    bird(view,108,49+Math.sin(t*2)*4,2,preview.skin,preview.gear,Math.floor(t*8))
  }else if(screen!=='result')background(c,0,0,t,true)
}
async function act(action){
  const [a,k]=action.split('-'),n=+k
  switch(a){
    case 'reload':return location.reload()
    case 'home':return home()
    case 'help':return help()
    case 'sound':{
      toggle()
      const prev=$('[data-a=sound]')
      prev.outerHTML=soundChip();drawIcons($('[data-a=sound]'));return
    }
    case 'routes':return routeList()
    case 'play':return begin(n)
    case 'retry':return begin(n,null,true)
    case 'pause':return pause()
    case 'resume':return flightUI()
    case 'resend':return finish(round)
    case 'shop':me=await api('profile');return shop()
    case 'shopRoute':return shop('routes',n)
    case 'unlock':return shop('routes',duel.route,duel.id)
    case 'tab':preview.group=k;return drawShop()
    case 'try':{
      const scroll=$('.scroll').scrollTop
      preview[{skins:'skin',gear:'gear',routes:'route'}[preview.group]]=n
      return drawShop(scroll)
    }
    case 'resetLook':
      if(!own('skins'+preview.skin))preview.skin=me.skin
      if(!own('gear'+preview.gear))preview.gear=me.gear
      return drawShop()
    case 'equip':
      me=await api('equip',{skin:preview.skin,gear:preview.gear})
      drawShop();notice('Наряд сохранён');return
    case 'buy':return confirmBuy()
    case 'invoice':return pay()
    case 'paid':
      me=await api('confirm-demo',{payload:invoice.test.payload,amount:invoice.item.price})
      drawShop();notice('Покупка доступна');return
    case 'cancel':drawShop();notice('Оплата отменена');return
    case 'history':return history()
    case 'duel':return displayDuel(await api('duel',{id:k}))
    case 'modes':return modes(n)
    case 'create':{
      displayDuel(await api('create',{mode:k,route:modeRoute}))
      if(!settings.demo)share()
      return
    }
    case 'share':return share()
    case 'copy':{
      $('#invite').select()
      try{await navigator.clipboard.writeText($('#invite').value);notice('Ссылка скопирована')}
      catch{notice('Скопируйте выделенную ссылку')}
      return
    }
    case 'returnDuel':return displayDuel(await api('duel',{id:duel.id}))
    case 'join':return displayDuel(await api('join',{id:duel.id}))
    case 'begin':
    case 'againDuel':{
      const next=await api('begin',{id:duel.id})
      duel=next;return begin(next.route,next,a==='againDuel')
    }
    case 'abandon':return displayDuel(await api('abandon',{id:duel.id,attempt:duel[duel.side].active}))
  }
}
async function handle(action){
  if(loading)return
  loading=true
  try{
    unlock();if(action!=='sound')effect('click')
    await act(action)
  }catch(e){notice(message(e))}
  finally{loading=false}
}
function goBack(){
  if(screen==='flight')return pause()
  if(screen==='pause')return handle('resume')
  if(['buy','demo'].includes(screen))return handle('cancel')
  if(screen==='share'||screen==='shop'&&returnDuel)return handle('returnDuel')
  if(!['home','loading','saving'].includes(screen))handle('home')
}
ui.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,input')||e.button!==0)return
  if(screen==='flight'){e.preventDefault();unlock();tap()}
})
ui.addEventListener('click',e=>{
  const button=e.target.closest('button[data-a]')
  if(button)handle(button.dataset.a)
})
window.addEventListener('keydown',e=>{
  if(e.repeat||e.target.tagName==='INPUT')return
  if(e.code==='Escape')goBack()
  if(e.code==='Space'){
    e.preventDefault();unlock()
    if(screen==='flight')tap()
    else if(screen==='pause')handle('resume')
    else if(screen==='home')handle('play-'+nextRoute())
    else if(screen==='result')ui.querySelector('.gold')?.click()
  }
})
window.addEventListener('blur',pause)
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
if(tg){
  tg.ready();tg.expand()
  tg.onEvent('deactivated',pause)
  if(tg.isVersionAtLeast('6.1'))tg.BackButton.onClick(goBack)
  if(tg.isVersionAtLeast('7.7'))tg.disableVerticalSwipes()
}
background($('#wall').getContext('2d'),0,0,0,true)
requestAnimationFrame(frame)
boot()
