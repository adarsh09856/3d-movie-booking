export const movie = 'Avengers: Doomsday'
export const videoId = 'irVNGjRFZGk'
export const venues = [
  'Mumbai · Bandra West', 'Pune · Koregaon Park', 'Bengaluru · Indiranagar',
  'Delhi · Saket', 'Hyderabad · Jubilee Hills', 'Chennai · Anna Nagar'
]
export const times = ['12:15 PM','3:45 PM','7:30 PM','10:45 PM']
export const classes = [
  {name:'Classic', rows:'AB', price:180},
  {name:'Prime', rows:'CDEF', price:280},
  {name:'Club', rows:'GH', price:350},
  {name:'Recliner', rows:'IJ', price:490}
]
export const menu = [
  ['Sea salt popcorn','Large · Butter & sea salt',240,'Popcorn'],
  ['Caramel popcorn','Large · Kettle caramel',280,'Popcorn'],
  ['Cheese nachos','Corn chips · Cheese dip',260,'Bites'],
  ['Samosa duo','Two pieces · Mint chutney',150,'Bites'],
  ['Cola','Chilled · 450 ml',140,'Drinks'],
  ['Citrus fizz','Fresh lime · 350 ml',160,'Drinks']
]
export const seats = []
for (const [r, row] of [...'ABCDEFGHIJ'].entries()) {
  const tier = classes.find(t=>t.rows.includes(row))
  const count = r>=8 ? 10 : 14
  for(let n=1;n<=count;n++){
    const offset = n-(count+1)/2
    const gap = Math.abs(offset) > (r>=8?3:4) ? Math.sign(offset)*1.05 : 0
    const x = offset*(r>=8?1.17:.86)+gap
    seats.push({id:row+n,row,n,r,x,z:4.8+r*1.32+(r>=8?.5:0)-.012*x*x,y:r*.32,tier})
  }
}
export function dates(){
  const today = new Date(Date.now()+19800000)
  return Array.from({length:7},(_,i)=>new Date(+today+i*86400000).toISOString().slice(0,10))
}
export function dateText(date){
  return new Date(date+'T12:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
}
export function showText(show){
  const [v,d,t] = show.split('/')
  return [venues[v],dateText(d),times[t],'Screen 02']
}
export function availableShows(){
  const localTime = new Date(Date.now()+19800000)
  const minute = localTime.getUTCHours()*60+localTime.getUTCMinutes()
  return dates().flatMap((d,i)=>times.flatMap((_,t)=>i||[735,945,1170,1365][t]>minute?[d+'/'+t]:[]))
}
export function reserved(show){
  let h=0
  for(const ch of show)h=(h*31+ch.charCodeAt(0))>>>0
  return seats.filter(({id,n,r})=>!['F7','F8','F6','F9','H5','H6','C2'].includes(id)
    && ((Math.imul(h+r*351+n*17,2654435761)>>>0)%19<3)).map(s=>s.id)
}
export function totals(ids,food){
  const tickets=seats.filter(s=>ids.includes(s.id)).reduce((sum,s)=>sum+s.tier.price,0)
  const snacks=menu.reduce((sum,item,i)=>sum+item[2]*(food[i]||0),0)
  const fee=ids.length*25, tax=Math.round(fee*.18)
  return {tickets,snacks,fee,tax,total:tickets+snacks+fee+tax}
}
