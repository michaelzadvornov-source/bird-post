import {createHmac,timingSafeEqual} from 'node:crypto'
import {check} from './game.js'

export function authenticate(raw,token,now=Date.now){
  const deny='Сессия истекла или недействительна. Заново откройте игру в Telegram.'
  check(typeof raw==='string'&&raw.length>0&&raw.length<=16384,deny,401)
  const params=new URLSearchParams(raw)
  const hash=params.get('hash')
  check(/^[0-9a-f]{64}$/.test(hash)&&params.size===new Set(params.keys()).size,deny,401)
  params.delete('hash')
  params.sort()
  const data=Array.from(params,([k,v])=>k+'='+v).join('\n')
  const key=createHmac('sha256','WebAppData').update(token).digest()
  const digest=createHmac('sha256',key).update(data).digest()
  check(timingSafeEqual(digest,Buffer.from(hash,'hex')),deny,401)
  const age=now()/1000-Number(params.get('auth_date'))
  check(age>=-60&&age<86400,deny,401)
  let user
  try{user=JSON.parse(params.get('user'))}catch{}
  check(Number.isSafeInteger(user?.id)&&user.id>0,deny,401)
  return {uid:String(user.id),name:String(user.first_name||'Почтальон').slice(0,40),start:params.get('start_param')}
}

export function botApi(token){
  return async(method,body={})=>{
    let data
    try{
      const response=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
        signal:AbortSignal.timeout(method==='getUpdates'?36000:8500)
      })
      data=await response.json()
    }catch{throw Error('Telegram недоступен • '+method)}
    if(!data.ok)throw Object.assign(Error(method+' • '+data.error_code),{code:data.error_code})
    return data.result
  }
}

export async function update(store,call,config,u){
  const q=u.pre_checkout_query, m=u.message
  if(q){
    const ok=store.checkout(q)
    await call('answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,
      ...(!ok&&{error_message:'Заказ недоступен. Проверьте покупки или создайте новый счёт через две минуты.'})})
  }else if(m?.successful_payment){
    const state=store.payment(String(m.from.id),m.successful_payment)
    if(!['duplicate','granted'].includes(state))console.error('Проверьте платёж',u.update_id,state)
  }else if(m?.chat?.type==='private'&&m.text){
    const command=m.text.split(/[ @]/)[0]
    const send=(text,extra)=>call('sendMessage',{chat_id:m.chat.id,text,...extra})
    if(['/paysupport','/support'].includes(command)){
      await send('Помощь с покупками • '+config.support+'\nУкажите товар, время и номер платежа из чека Stars. Не отправляйте пароли. Покупки проверяет команда игры, поддержка Telegram не сможет помочь с заказом.')
    }else if(command==='/terms'){
      await send('Покупки за Stars бессрочно открывают отдельные предметы или маршруты для вашего аккаунта в игре. Скин не влияет на физику. Возвраты и помощь • '+config.support)
    }else if(command==='/start'||command==='/play'){
      await send('Птичья почта\nКоснитесь экрана, чтобы взмахнуть крыльями. Доставьте письмо и вызовите друга на дуэль!\n/terms — условия покупок\n/paysupport — помощь', {
        reply_markup:{inline_keyboard:[[{text:'Играть',web_app:{url:config.url}}]]}
      })
    }
  }
}

export async function poll(store,call,config){
  const sleep=()=>new Promise(resolve=>setTimeout(resolve,3000))
  while(true){
    try{
      const updates=await call('getUpdates',{offset:store.offset(),timeout:25,allowed_updates:['message','pre_checkout_query']})
      for(const u of updates){
        try{await update(store,call,config,u)}
        catch(e){
          if(e.code!==400&&e.code!==403)throw e
          console.error('Ответ отклонён',u.update_id,e.message)
        }
        store.ack(u.update_id+1)
      }
    }catch(e){console.error('Повтор получения событий',e.message);await sleep()}
  }
}
