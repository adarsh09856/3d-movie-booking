import {reserved,seats,venues,menu,totals,availableShows,times} from './shows.js'

const key='nocturne-demo-v1'
const id=value=>typeof value==='string' && /^[a-f0-9-]{36}$/.test(value)
function valid(t){
 if(!t||!id(t.request)||typeof t.show!=='string'||!/^\d+\/\d{4}-\d{2}-\d{2}\/\d+$/.test(t.show))return false
 const [place,,time]=t.show.split('/')
 return !!venues[place]&&!!times[time]&&Array.isArray(t.ids)&&t.ids.length>0&&t.ids.length<=10&&
   new Set(t.ids).size===t.ids.length&&t.ids.every(x=>seats.some(s=>s.id===x))&&
   Array.isArray(t.food)&&t.food.length===menu.length&&t.food.every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&
   ['UPI','Card','Wallet'].includes(t.method)
}
function load(){
 const stored=JSON.parse(localStorage.getItem(key)||'[]')
 return Array.isArray(stored)?stored.filter(t=>valid(t)&&id(t.id)).map(t=>({...t,...totals(t.ids,t.food)})):[]
}
function local(path,options){
 const saved=load()
 const taken=show=>[...reserved(show),...saved.filter(t=>t.show===show).flatMap(t=>t.ids)]
 const url=new URL(path,location.origin)
 if(url.pathname==='/api/tickets')return Response.json(saved)
 if(url.pathname==='/api/seats')return Response.json(taken(url.searchParams.get('show')))
 if(url.pathname!=='/api/book')throw Error('Invalid request')
 const order=JSON.parse(options.body)
 if(!valid(order)||!availableShows().includes(order.show.split('/').slice(1).join('/')))
  return Response.json({error:'Check the seats and showtime.'},{status:400})
 const prior=saved.find(t=>t.request===order.request)
 if(prior)return Response.json(prior)
 const occupied=taken(order.show)
 if(order.ids.some(x=>occupied.includes(x)))return Response.json({error:'Seat already taken',taken:occupied},{status:409})
 const ticket={...order,id:crypto.randomUUID(),...totals(order.ids,order.food)}
 localStorage.setItem(key,JSON.stringify([ticket,...saved]))
 return Response.json(ticket,{status:201})
}
export async function browserTickets(path,options){
 if(navigator.locks)return navigator.locks.request(key,()=>local(path,options))
 return local(path,options)
}
