import {copyFile,mkdir,readFile,writeFile,rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
await mkdir('dist',{recursive:true})
for(const file of ['cinema.css','style.css','menu.png','creator.js'])await copyFile('public/'+file,'dist/'+file)
const assets={
 'sans.woff2':'@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
 'serif.woff2':'@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2'
}
for(const [name,source] of Object.entries(assets))await copyFile('node_modules/'+source,'dist/'+name)
await build({
 entryPoints:['public/app.js'],outfile:'dist/app.js',bundle:true,platform:'browser',format:'esm',

 target:'es2022',minify:true,legalComments:'eof'
})
let html=await readFile('public/index.html','utf8')
html=html.replace(/<script type="importmap">.*?<\/script>/,'').replace('<body>','<body data-browser-booking>')
const local=existsSync('public/doomsday.mp4')
const url=process.env.CINEMA_VIDEO_URL?.trim()
if(url){
 const remote=new URL(url)
 if(remote.protocol!=='https:'||remote.username||remote.password)throw Error('CINEMA_VIDEO_URL must be a public HTTPS video URL')
 html=html.replace('src="/doomsday.mp4"', 'crossorigin="anonymous" src="'+remote.href.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"')
}
if(local&&!url)await copyFile('public/doomsday.mp4','dist/doomsday.mp4')
else{
 await rm('dist/doomsday.mp4',{force:true})
 if(!url)html=html.replace('src="/doomsday.mp4"','data-no-clip')
}
await writeFile('dist/index.html',html)
console.log('Built browser demo.',url?'Hosted trailer':local?'Local trailer':'Cinema title screen and official trailer link')
