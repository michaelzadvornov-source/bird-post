import {execFile} from 'node:child_process'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {game} from './game.js'
import {server} from './http.js'
import {botApi,poll} from './telegram.js'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
if(!process.argv.includes('--open-demo')&&existsSync('.env'))process.loadEnvFile('.env')
const env=process.env
const demo=env.DEMO==='1'
const config={demo,token:env.BOT_TOKEN,url:env.APP_URL,support:env.SUPPORT}
if(demo&&config.token)throw Error('Для DEMO=1 уберите токен бота')
if(!demo&&(!config.token||!config.url?.startsWith('https://')||!config.support))
  throw Error('Укажите BOT_TOKEN, APP_URL, SUPPORT в .env или запустите DEMO=1 node server/index.js')
const port=Number(env.PORT||8787),host=demo?'127.0.0.1':env.HOST||'127.0.0.1'
const path=resolve(demo?'data/demo.sqlite':env.DB_FILE||'data/post.sqlite')
if(!demo&&path===resolve('data/demo.sqlite'))throw Error('Файл данных зарезервирован для демо')
mkdirSync(dirname(path),{recursive:true})
const call=botApi(config.token)
if(!demo){
  config.username=(await call('getMe')).username
  if((await call('getWebhookInfo')).url)throw Error('У бота активен webhook. Используйте отдельного бота без webhook.')
}
const db=game(path)
const app=server(config,db,call)
app.listen(port,host,async()=>{
  const local='http://'+host+':'+app.address().port
  console.log((demo?'Демо':'Птичья почта')+' • '+local)
  if(demo){
    if(process.platform==='darwin'&&process.argv.includes('--open-demo'))execFile('/usr/bin/open',[local])
    return
  }
  try{
    await call('setChatMenuButton',{menu_button:{type:'web_app',text:'Играть',web_app:{url:config.url}}})
    await call('setMyCommands',{commands:[{command:'start',description:'Открыть игру'},{command:'paysupport',description:'Помощь с покупками'},{command:'terms',description:'Условия покупок'}]})
  }catch(e){console.error('Не удалось настроить меню',e.message)}
  poll(db,call,config)
})
