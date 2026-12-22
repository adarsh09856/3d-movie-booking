let ctx,bus,verb,out
export function enableAudio(on){
  if(on&&!ctx&&window.AudioContext){
    ctx=new AudioContext()
    out=ctx.createGain()
    out.connect(ctx.destination)
    bus=ctx.createGain()
    bus.connect(out)
    verb=ctx.createConvolver()
    const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.25),ctx.sampleRate)
    for(let c=0;c<2;c++){
      const a=impulse.getChannelData(c)
      for(let i=0;i<a.length;i++){
        const t=i/ctx.sampleRate
        if(t>.026)a[i]=(Math.random()-.5)*Math.exp(-6*t)
      }
    }
    verb.buffer=impulse
    const wet=ctx.createGain()
    wet.gain.value=.32
    bus.connect(verb).connect(wet).connect(out)
  }
  if(ctx){
    if(on)ctx.resume().catch(()=>{})
    out.gain.setTargetAtTime(on?.45:0,ctx.currentTime,.025)
  }
}
export function swoop(x=0,duration=.88){
  if(!ctx||ctx.state!=='running'||document.hidden)return
  const start=ctx.currentTime
  const source=ctx.createBufferSource(),buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  source.buffer=buffer
  const mono=ctx.createBiquadFilter()
  mono.type='lowpass';mono.frequency.value=320
  const pan=ctx.createStereoPanner(),gain=ctx.createGain()
  pan.pan.setValueAtTime(-.72*x,start)
  pan.pan.linearRampToValueAtTime(.93*x,start+duration)
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(.25,start+duration*.36)
  gain.gain.exponentialRampToValueAtTime(.001,start+duration)
  source.connect(mono).connect(gain).connect(pan).connect(bus)
  source.start()
}

// Retain the original stereo signal and add a short, diffuse room tail.
let feed,pan
export function routeFilm(video){
  if(!ctx||feed)return
  feed=ctx.createMediaElementSource(video)
  pan=ctx.createStereoPanner()
  const send=ctx.createGain()
  send.gain.value=.42
  const body=ctx.createBiquadFilter()
  body.type='lowshelf';body.frequency.value=95;body.gain.value=2
  feed.connect(body).connect(pan).connect(ctx.destination)
  pan.connect(send).connect(verb)
}
export function perspective(x,rotation){
  if(!pan)return
  pan.pan.setTargetAtTime(Math.max(-.86,Math.min(.86,Math.sin(rotation)*.78-x*.02)),ctx.currentTime,.08)
}
