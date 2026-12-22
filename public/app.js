import {seats,classes,movie,venues,times,dates,dateText,showText,availableShows,totals,menu} from './shows.js'
import {createRoom} from './theatre.js'
import {swoop} from './acoustics.js'
import {startTrailer} from './trailer.js'
const hosted=document.body.hasAttribute('data-browser-booking')
async function request(path,options){
 if(!hosted)return fetch(path,options)
 const {browserTickets}=await import('./browser-tickets.js')
 return browserTickets(path,options)
}
const $=id=>document.getElementById(id)
const modal=$('modal')
const money=n=>'₹'+n.toLocaleString('en-IN')
const shows=availableShows()
let show='0/'+(shows.find(x=>x.endsWith('/2'))||shows[0])
let ids=[],food=menu.map(()=>0),taken=[],touring,noticeTimer,room,active=false
let method='UPI',requestId,busy=false,screenName='',draft=[],category='All',preview
const ticketCount=()=>ids.length+' ticket'+(ids.length===1?'':'s')
const quote=()=>totals(ids,food)
const line=(name,val)=>'<div class="line"><span>'+name+'</span><b>'+val+'</b></div>'
const seat=id=>seats.find(s=>s.id===id)
function notify(msg){
  clearTimeout(noticeTimer)
  $('notice').textContent=msg;$('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,3400)
}
function render(){
  const [venue,day,time]=showText(show)
  $('summary').innerHTML=venue+'<br><span>'+day+' · '+time+'</span>'
  $('classes').innerHTML=classes.map(({name,price,rows},i)=>{
    const left=seats.filter(s=>s.tier.name===name&&!taken.includes(s.id)).length
    return '<button class="tier" data-tier="'+i+'"><i style="--tint:'+['#bd5660','#d87566','#dc9b77','#d9ba7b'][i]+'"></i><span>'+name+'<small>Rows '+rows[0]+'–'+rows.at(-1)+' · '+left+' left</small></span><b>'+money(price)+'</b></button>'
  }).join('')
  $('chosen').innerHTML=ids.map(id=>'<span class="chip"><button data-see="'+id+'" title="View from '+id+'">'+id+'</button><button aria-label="Remove '+id+'" data-remove="'+id+'">×</button></span>').join('')||'<span class="muted">Tap a seat to preview the view.</span>'
  $('clear').hidden=!ids.length
  $('qty').textContent=ticketCount();$('price').textContent=money(quote().tickets)
  $('continue').disabled=!active||!ids.length
  $('best').disabled=!active
  $('zoneNav').innerHTML=classes.map((tier,i)=>'<button data-zone="'+i+'"><span>'+tier.name+'</span> '+money(tier.price)+'</button>').join('')
  const map=$('touchMap'), keep=map.scrollTop
  map.innerHTML=seatRows()
  map.scrollTop=keep
  room?.mark(ids,taken)
  syncSeats()

}
function markZone(index){
  for(const b of $('zoneNav').children)b.setAttribute('aria-pressed',Number(b.dataset.zone)===index)
}
$('zoneNav').onclick=e=>{
  const button=e.target.closest('[data-zone]')
  if(!button)return
  const i=Number(button.dataset.zone),m=$('touchMap')
  const row=m.querySelector('[data-seat="'+classes[i].rows[0]+'1"]').parentNode
  m.scrollTop=row.offsetTop-5
  markZone(i)
}
function syncSeats(){
  markZone(preview?classes.indexOf(preview.tier):-1)
  document.querySelectorAll('#touchMap [data-seat],#chosen [data-see]').forEach(b=>{
    b.classList.toggle('eye',!!preview&&preview.id===(b.dataset.seat||b.dataset.see))
  })
}
function view(kind,s){
  stopTour()
  if(!room)return
  const seeing=kind==='seat'
  preview=seeing?s:null
  if(seeing&&!$('room').classList.contains('big'))$('room').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  $('views').hidden=seeing;$('from').hidden=!seeing
  if(seeing)$('from').innerHTML='View from '+s.id+'<button data-view="overview">Back to seats</button>'
  document.querySelectorAll('#views [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===kind))
  syncSeats()
  swoop(s?s.x/7:kind==="side"?.8:-.28)
  room.go(kind,s)
  if(seeing){
    const m=$('touchMap'),el=m.querySelector('[data-seat="'+s.id+'"]')
    if(m.clientHeight&&el)m.scrollTop=el.offsetTop-m.clientHeight/2+15
  }
}
function stopTour(){
  if(touring)room.go('overview')
  touring=null
  $('tour').textContent='▷ Tour'
}
function tour(){
  if(touring){view('overview');return}
  if(!room)return
  touring=true
  $('tour').textContent='■ Stop'
  const s=seat('F7')
  document.querySelectorAll('#views [data-view]').forEach(b=>b.classList.remove('active'))
  room.walk(s,()=>{
    touring=null
    $('tour').textContent='▷ Tour'
    preview=s
    $('views').hidden=true
    $('from').hidden=false
    $('from').innerHTML='View from '+s.id+'<button data-view="overview">Back to seats</button>'
    syncSeats()
  })
}
function choose(s,fromMap=false){
  if(!active){notify('Select an available showtime first.');return}
  if(taken.includes(s.id)){notify('That seat is already booked.');return}
  if(ids.includes(s.id)){
    ids=ids.filter(id=>id!==s.id)
    if(preview?.id===s.id)view('overview')
  }else{
    if(ids.length>=10){notify('Choose up to 10 seats per order.');return}
    ids.push(s.id)
    if(!fromMap)view('seat',s)
  }
  requestId=null;render()
  if(!fromMap&&preview){const m=$('touchMap'),el=m.querySelector('.eye');if(m.clientHeight&&el)m.scrollTop=el.offsetTop-m.clientHeight/2+15}
}
function bestPair(){
  const candidates=seats.filter(s=>s.n!==(s.r>=8?10:14)).map(s=>[s,seat(s.row+(s.n+1))])
  const pair=candidates.filter(([a,b])=>!taken.includes(a.id)&&!taken.includes(b.id)&&b.x-a.x<1.5)
    .sort(([a,b],[c,d])=>Math.abs(a.x+b.x)+Math.abs(a.r-5)-Math.abs(c.x+d.x)-Math.abs(c.r-5))[0]
  if(!pair){notify('No adjacent seats left for this show.');return}
  ids=pair.map(s=>s.id);requestId=null;render();view('seat',pair[0])
}
async function loadShow(key){
  active=false;render()
  try{
    const response=await request('/api/seats?show='+encodeURIComponent(key))
    if(!response.ok)throw Error('Select a new showtime.')
    taken=await response.json()
    show=key;ids=[];food=menu.map(()=>0);requestId=null;active=true
    render()
  }catch(e){notify(e.message||'Check the cinema connection.')}
}
function popup(name,title,html,footer='',wide=false){
  const scroll=screenName===name?modal.querySelector('.content').scrollTop:0
  screenName=name
  modal.dataset.panel=name
  modal.className=wide?'wide':''
  const label=({map:'Auditorium',show:'Now showing',snacks:'Concessions',checkout:'Order review',history:'Your library',ticket:'Nocturne Cinema'})[name]
  modal.innerHTML='<div class="cap"><div><small>'+label+'</small><h2 id="panelTitle">'+title+'</h2></div><button aria-label="Close" data-action="close">×</button></div><div class="content">'+html+'</div>'+footer
  if(!modal.open)modal.showModal()
  modal.querySelector('.content').scrollTop=scroll
}
function close(){if(!busy){modal.close();screenName=''}}
function showPicker(){
  const [city,d,t]=draft
  const list=(arr,val,type,labels,enabled=()=>true)=>'<div class="options">'+arr.map((x,i)=>'<button data-'+type+'="'+x+'" class="'+(val==x?'active':'')+'" '+(enabled(x)?'':'disabled')+'>'+labels(x,i)+'</button>').join('')+'</div>'
  popup('show','Choose a show','<label for="venue">Nocturne Cinema</label><select id="venue">'+venues.map((v,i)=>'<option value="'+i+'" '+(city==i?'selected':'')+'>'+v+'</option>').join('')+'</select><label>Date</label>'+
  list(dates(),d,'day',dateText,day=>availableShows().some(x=>x.startsWith(day+'/')))+
  '<label>English · Stereo · Screen 02</label>'+list(times.map((_,i)=>i),t,'time',x=>times[x],x=>availableShows().includes(d+'/'+x))+
  '<button class="primary" data-action="apply">Choose seats →</button>')
  $('venue').onchange=e=>draft[0]=e.target.value
}
function seatRows(tier){
  const rows=[...'ABCDEFGHIJ'].map((row,i)=>{
    const seatsInRow=seats.filter(s=>s.row===row)
    const buttons=seatsInRow.map(s=>'<button data-seat="'+s.id+'" aria-label="'+s.id+' '+money(s.tier.price)+'" class="'+(ids.includes(s.id)?'active ':'')+((i<8?[4,12]:[3,9]).includes(s.n)?'aisle':'')+'" '+(taken.includes(s.id)?'disabled':'')+'>'+s.n+'</button>').join('')
    return '<div class="row '+(i>=8?'recliner':'')+'" style="opacity:'+(tier&&!classes[tier].rows.includes(row)?.42:1)+'"><span>'+row+'</span>'+buttons+'</div>'
  }).join('')
  return rows
}
function openMap(tier){
  const rows=seatRows(tier)
  popup('map','Seat map','<div class="screenLine">SCREEN</div>'+rows+'<p class="muted" style="margin-top:20px">'+(ids.join(' · ')||'Choose up to 10 seats')+' &nbsp; '+money(quote().tickets)+'</p>',
  '<footer class="cart"><button data-action="done">Done</button><button class="primary" data-action="preview" '+(!ids.length?'disabled':'')+'>View from '+(ids.at(-1)||'seat')+' →</button></footer>')
}
function snacks(){
  const tabs=['All','Popcorn','Bites','Drinks'].map(c=>'<button class="'+(category===c?'active':'')+'" data-category="'+c+'">'+c+'</button>').join('')
  const cards=menu.map(([name,desc,price,type],i)=>{
    if(category!=='All'&&category!==type)return ''
    return '<article class="snack"><div class="dish" style="--x:'+(i%2*100)+'%;--y:'+Math.floor(i/2)*50+'%"></div><section><b>'+name+'</b><p>'+desc+'</p></section><footer>'+money(price)+'<div class="steps">'+
    (food[i]?'<button data-minus="'+i+'" aria-label="Remove '+name+'">−</button>'+food[i]:'')+'<button data-plus="'+i+'" aria-label="Add '+name+'" '+(food[i]>=10?'disabled':'')+'>+</button></div></footer></article>'
  }).join('')
  popup('snacks','Snacks & drinks','<div class="options">'+tabs+'</div><div class="foodgrid">'+cards+'</div>',
    '<footer class="cart"><span>Snacks &nbsp; '+money(quote().snacks)+'</span><button class="primary" data-action="checkout">'+(quote().snacks?'Review order':'Skip snacks')+' →</button></footer>',true)
}
function checkout(){
  const cost=quote()
  popup('checkout','Checkout','<div class="bill"><h3>'+movie+'</h3><p class="muted">'+showText(show).join(' · ')+'</p><hr>'+
    line(ids.join(', '),money(cost.tickets))+menu.map(([name,,price],i)=>food[i]?line(food[i]+' × '+name,money(price*food[i])):'').join('')+
    line('Convenience fee',money(cost.fee))+line('GST on fee (18%)',money(cost.tax))+'<hr>'+line('Total',money(cost.total))+
    '<button class="accent" data-action="snacks">Edit snacks</button><h3 class="payTitle">Payment method</h3><div class="options">'+['UPI','Card','Wallet'].map(m=>'<button data-method="'+m+'" aria-pressed="'+(m===method)+'">'+m+'</button>').join('')+'</div>'+
    '<p class="muted">Demo payment · No money will be charged.</p><p class="accent" id="problem"></p></div>','<footer class="cart"><button class="primary" data-action="confirm">Confirm booking · '+money(cost.total)+'</button></footer>')
}
async function confirm(b){
  if(busy)return
  busy=true;b.disabled=true;b.textContent='Reserving seats…'
  requestId ||= crypto.randomUUID()
  try{
    const response=await request('/api/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({show,ids,food,method,request:requestId})})
    const data=await response.json()
    if(response.status===409){
      taken=data.taken;ids=ids.filter(id=>!taken.includes(id));requestId=null;render();view('overview')
      busy=false;close();notify(data.error);return
    }
    if(!response.ok)throw Error(data.error)
    taken.push(...ids);ids=[];food=menu.map(()=>0);requestId=null;render()
    ticket(data,true)
  }catch(e){$('problem').textContent=e.message;b.disabled=false;b.textContent='Retry booking'}
  finally{busy=false}
}
function ticket(t,fresh=false){
  const [place,date,time,screen]=showText(t.show)
  const items=menu.flatMap(([name],i)=>t.food[i]?[t.food[i]+' × '+name]:[])
  popup('ticket',fresh?'Booking confirmed':'Your ticket','<article class="ticket"><small>N O C T U R N E &nbsp; / &nbsp; DEMO TICKET</small><h2>'+movie+'</h2>'+place+'<br>'+date+' · '+time+' · '+screen+
    '<div class="tear"></div><h3>'+t.ids.join(' · ')+'</h3><p>'+items.join(' · ')+'</p><img alt="Booking QR" '+(hosted?'':'src="/api/qr?id='+t.id+'"')+'><small>'+t.id.slice(0,8).toUpperCase()+' · '+t.method+' · '+money(t.total)+'</small></article>',
    '<footer class="cart"><button data-action="history">My tickets</button><button class="primary" data-action="print">Save or print ticket</button></footer>')
  if(hosted){
    const qr=modal.querySelector('img[alt="Booking QR"]')
    const text=['NOCTURNE DEMO',movie,...showText(t.show),t.ids.join(', '),t.id].join('\n')
    import('qrcode').then(({default:code})=>code.toDataURL(text,{width:360,margin:3})).then(src=>qr.src=src).catch(()=>notify('Unable to draw QR code.'))
  }
}
let history=[],resumeTrailer=false
async function tickets(){
  try{
    const res=await request('/api/tickets')
    if(!res.ok)throw Error()
    history=await res.json()
    popup('history','My tickets',history.map((t,i)=>'<button data-history="'+i+'" class="history"><strong>'+movie+' ↗</strong><p>'+showText(t.show).join(' · ')+'</p><span class="accent">'+t.ids.join(', ')+' · '+money(t.total)+'</span></button>').join('')||'<p>Your bookings on this browser will appear here.</p>')
  }catch{notify('Could not load tickets. Try again.')}
}
modal.oncancel=e=>{if(busy)e.preventDefault()}
modal.onclose=()=>{if(resumeTrailer){trailer.resume();resumeTrailer=false}screenName='';if(preview&&!ids.includes(preview.id))view('overview')}
modal.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||busy)return
  const d=b.dataset
  if(d.day){
    draft[1]=d.day
    if(!availableShows().includes(d.day+'/'+draft[2]))draft[2]=availableShows().find(x=>x.startsWith(d.day+'/')).split('/')[1]
    showPicker()
  }
  if(d.time){draft[2]=d.time;showPicker()}
  if(d.seat){choose(seat(d.seat),true);openMap()}
  if(d.category){category=d.category;snacks()}
  if(d.plus||d.minus){
    food[d.plus||d.minus]+=d.plus?1:-1;requestId=null;snacks()
  }
  if(d.method){method=d.method;requestId=null;checkout()}
  if(d.history)ticket(history[d.history])
  switch(d.action){
    case 'close':close();break
    case 'apply':
      close()
      if(show!==draft.join('/')||!active){view('overview');await loadShow(draft.join('/'))}
      break
    case 'done':close();view('overview');break
    case 'preview':close();view('seat',seat(ids.at(-1)));break
    case 'checkout':checkout();break
    case 'snacks':snacks();break
    case 'confirm':await confirm(b);break
    case 'history':tickets();break
    case 'print':window.print();break
  }
}
$('change').onclick=$('shows').onclick=()=>{draft=show.split('/');showPicker()}
$('mine').onclick=tickets
$('brand').onclick=()=>view('overview')
$('tour').onclick=tour
$('mobileMap').onclick=$('mapButton').onclick=()=>{stopTour();openMap()}
$('classes').onclick=e=>{const b=e.target.closest('button');if(b)openMap(b.dataset.tier)}
$('touchMap').onclick=e=>{
  const b=e.target.closest('[data-seat]')
  if(!b)return
  const s=seat(b.dataset.seat)
  if(ids.includes(s.id)&&preview?.id!==s.id)view('seat',s)
  else choose(s)
}
$('best').onclick=bestPair
$('clear').onclick=()=>{ids=[];requestId=null;render();view('overview')}
$('continue').onclick=()=>{stopTour();resumeTrailer=trailer.playing;trailer.pause();category='All';snacks()}
function expand(){
  const big=$('room').classList.toggle('big')
  $('expand').setAttribute('aria-label',big?'Exit expanded theatre':'Expand theatre')
  $('expand').textContent=big?'×':'⛶'
}
$('expand').onclick=expand
$('chosen').onclick=e=>{
  const {see,remove}=e.target.dataset
  if(see)view('seat',seat(see))
  if(remove)choose(seat(remove))
}
$('room').addEventListener('click',e=>{if(e.target.dataset.view)view(e.target.dataset.view)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){
    if($('room').classList.contains('big'))expand()
    else view('overview')
  }
})
function hover(s,e){
  const tip=$('tooltip')
  tip.hidden=!s
  if(!s)return
  tip.textContent=s.id+' · '+s.tier.name+' · '+(taken.includes(s.id)?'Booked':money(s.tier.price))
  const rect=$('stage').getBoundingClientRect()
  tip.style.left=Math.max(6,Math.min(rect.width-tip.offsetWidth-6,e.clientX-rect.left+10))+'px'
  tip.style.top=Math.max(10,e.clientY-rect.top-55)+'px'
}
try{room=createRoom($('stage'),choose,hover)}
catch(e){
  console.error(e)
  $('views').hidden=true
  $('film').hidden=false
  $('film').style.cssText='width:100%;height:100%;position:absolute;inset:0;background:black;opacity:1;z-index:2'
  notify('3D is unavailable on this device. Use Seat map.')
}
const trailer=startTrailer()
await loadShow(show)
window.cinema={room,trailer,get show(){return show},get selected(){return [...ids]}}
document.body.classList.add('ready')
