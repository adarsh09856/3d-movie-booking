import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFile,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {fileURLToPath} from 'node:url'
import QRCode from 'qrcode'
import {seats,venues,menu,reserved,availableShows,totals,movie,showText} from './public/shows.js'

const port=Number(process.env.PORT || 4176)
const db=new DatabaseSync(process.env.CINEMA_DB || fileURLToPath(new URL('bookings.sqlite',import.meta.url)))
db.exec(`PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY, owner TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS places(show TEXT, seat TEXT, ticket TEXT, PRIMARY KEY(show,seat));`)
const assets={
  '/three.js':'node_modules/three/build/three.module.min.js',
  '/round.js':'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js',
  '/sans.woff2':'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  '/serif.woff2':'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2'
}
const formats={html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',webp:'image/webp',png:'image/png',jpg:'image/jpeg'}
const validShow=show=>typeof show==='string' && venues.some((_,i)=>availableShows().some(key=>show===i+'/'+key))
const occupied=show=>[...reserved(show), ...db.prepare('SELECT seat FROM places WHERE show=?').all(show).map(s=>s.seat)]
function book(owner,{show,ids,food,method,request}){
  if(!validShow(show)||!Array.isArray(ids)||ids.length<1||ids.length>10||new Set(ids).size!==ids.length||
    !ids.every(id=>seats.some(s=>s.id===id))||!Array.isArray(food)||food.length!==menu.length||
    !food.every(n=>Number.isInteger(n)&&n>=0&&n<=10)||!['UPI','Card','Wallet'].includes(method)||
    !/^[a-f0-9-]{36}$/.test(request))return [400,{error:'Review your show, seats and order.'}]
  db.exec('BEGIN IMMEDIATE')
  try{
    const prior=db.prepare('SELECT data FROM tickets WHERE owner=? AND json_extract(data,\'$.request\')=?').get(owner,request)
    if(prior){db.exec('ROLLBACK');return [200,JSON.parse(prior.data)]}
    const taken=occupied(show)
    if(ids.some(id=>taken.includes(id))){
      db.exec('ROLLBACK')
      return [409,{error:'A seat has just been taken. Choose another seat.',taken}]
    }
    const id=randomUUID()
    const ticket={id,show,ids,food,method,request,...totals(ids,food)}
    db.prepare('INSERT INTO tickets VALUES(?,?,?)').run(id,owner,JSON.stringify(ticket))
    const insert=db.prepare('INSERT INTO places VALUES(?,?,?)')
    for(const seat of ids)insert.run(show,seat,id)
    db.exec('COMMIT')
    return [201,ticket]
  }catch(e){db.exec('ROLLBACK');throw e}
}
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const path=url.pathname
  const send=(status,data,type='application/json')=>{
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin'})
    res.end(type==='application/json'?JSON.stringify(data):data)
  }
  try{
    if(path==='/doomsday.mp4'){
      const file=process.env.CINEMA_VIDEO||new URL('./public/doomsday.mp4',import.meta.url)
      const {size}=await stat(file)
      let start=0,end=size-1
      const range=req.headers.range
      const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600'}
      if(range){
        const match=/^bytes=(\d*)-(\d*)$/.exec(range)
        if(match && (match[1] || match[2])){
          start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
          if(match[1] && match[2])end=Math.min(end,Number(match[2]))
        }else start=size
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
        headers['Content-Range']='bytes '+start+'-'+end+'/'+size
      }
      res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1})
      if(req.method==='HEAD')return res.end()
      const stream=createReadStream(file,{start,end})
      res.on('close',()=>stream.destroy())
      stream.on('error',()=>res.destroy())
      stream.pipe(res)
      return
    }
    if(!path.startsWith('/api/')){
      const filename=path==='/'?'index.html':path.slice(1)
      const type=formats[filename.split('.').pop()]
      if(!/^[\w.-]+$/.test(filename)||!type)return send(404,{})
      return send(200,await readFile(new URL(assets[path]||'public/'+filename,import.meta.url)),type)
    }
    let owner=req.headers.cookie?.match(/(?:^|; )nocturne=([a-f0-9-]{36})(?:;|$)/)?.[1]
    if(!owner){
      owner=randomUUID()
      res.setHeader('Set-Cookie','nocturne='+owner+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000')
    }
    if(req.method==='GET'){
      if(path==='/api/seats'){
        const show=url.searchParams.get('show')
        return validShow(show)?send(200,occupied(show)):send(400,{error:'This show is unavailable.'})
      }
      if(path==='/api/tickets')return send(200,db.prepare('SELECT data FROM tickets WHERE owner=? ORDER BY rowid DESC').all(owner).map(r=>JSON.parse(r.data)))
      if(path==='/api/qr'){
        const found=db.prepare('SELECT data FROM tickets WHERE owner=? AND id=?').get(owner,url.searchParams.get('id'))
        if(!found)return send(404,{})
        const t=JSON.parse(found.data)
        const value=['NOCTURNE DEMO',movie,...showText(t.show),t.ids.join(', '),t.id].join('\n')
        return send(200,await QRCode.toBuffer(value,{width:360,margin:3}),'image/png')
      }
    }else if(req.method==='POST'&&path==='/api/book'){
      if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return send(403,{})
      let body=''
      for await(const chunk of req){body+=chunk;if(body.length>4096)return send(413,{})}
      return send(...book(owner,JSON.parse(body)))
    }
    send(404,{})
  }catch(e){
    if(e.code==='ENOENT')return send(404,{})
    if(e instanceof SyntaxError||e instanceof TypeError)return send(400,{error:'Invalid request.'})
    console.error(e)
    send(500,{error:'Unable to complete the request. Please retry.'})
  }
}).listen(port,'127.0.0.1',()=>console.log('Nocturne · http://127.0.0.1:'+port))
