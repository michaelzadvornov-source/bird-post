import {routes} from './flight.js'
export const skins=['Птенец','Лазурик','Малиновка','Киви','Сирень','Снегирь','Пингвин','Попугай','Сова','Робот','Феникс']
export const gear=['Без аксессуара','Очки','Кепка','Шарф','Шлем']
export function catalog(prices){
  return [skins,gear,routes.slice(10).map(r=>r.name)].flatMap((list,k)=>list.map((name,i)=>{
    const group=['skins','gear','routes'][k], index=k===2?i+10:i
    return {sku:group+index,group,name,index,price:prices[group][i]}
  }))
}
