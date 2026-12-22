import {videoId} from './shows.js'
import {enableAudio,routeFilm} from './acoustics.js'
export function startTrailer(){
  const sound=document.getElementById('sound'), official=document.getElementById('official')
  official.href='https://www.youtube.com/watch?v='+videoId
  const video=document.getElementById('film')
  if(video.hasAttribute('data-no-clip')){
    sound.hidden=true
    return {pause(){},resume(){},playing:false,player:video}
  }
  let audible=false
  function state(enabled){
    audible=enabled
    enableAudio(enabled)
    sound.setAttribute('aria-pressed',String(enabled))
    sound.title=enabled?'Mute theatre':'Enable theatre sound'
    sound.setAttribute('aria-label',sound.title)
    sound.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(enabled?'M15 9q3 3 0 6M18 6q6 6 0 12':'M16 10l5 5m0-5-5 5')+'"/></svg>'
  }
  state(false)
  // Keep the video in the render tree for browsers that suspend hidden media.
  const retry=document.createElement('button')
  retry.id='resumeFilm'
  retry.hidden=true
  retry.textContent='Start trailer with sound'
  document.getElementById('room').append(retry)
  let hold=false,chosen=false,attempt=0,reloaded=false
  async function play(){
    if(hold||document.hidden)return
    const id=++attempt
    try{
      await video.play()
      if(id===attempt)retry.hidden=true
    }catch(err){
      if(id!==attempt||hold||document.hidden)return
      if(err.name==='NotAllowedError'&&!video.muted){
        video.muted=true
        state(false)
        chosen=false
        return play()
      }
      retry.hidden=false
    }
  }
  function toggle(enabled){
    chosen=true
    try{
      state(enabled)
      if(enabled)routeFilm(video)
    }catch{
      // Native audio is still available if Web Audio cannot start.
      audible=enabled
      sound.setAttribute('aria-pressed',String(enabled))
    }
    video.muted=!enabled
    if(video.paused||enabled)play()
  }
  sound.onclick=()=>toggle(!audible)
  retry.onclick=()=>{
    if(video.error)video.load()
    toggle(true)
  }
  function recover(){
    if(hold||document.hidden)return
    if(video.error&&document.body.hasAttribute('data-browser-booking')){
      sound.hidden=true;retry.hidden=true;hold=true;return
    }
    if(!reloaded&&video.error?.code===2){
      reloaded=true
      video.load()
      play()
      return
    }
    retry.hidden=false
  }
  video.addEventListener('error',recover)
  video.addEventListener('playing',()=>{retry.hidden=true})
  video.addEventListener('pause',()=>{
    if(!hold&&!document.hidden&&!video.ended)retry.hidden=false
  })
  video.muted=true
  video.volume=.82
  if(video.error)recover()
  else play()
  // Allow muted autoplay first. Enable the room mix inside a trusted gesture.
  const room=document.getElementById('room')
  function unlock(e){
    if(!e.isTrusted||hold||e.target.closest('#sound,#resumeFilm'))return
    if(!chosen)toggle(true)
    else if(video.paused)play()
  }
  room.addEventListener('click',unlock,true)
  document.getElementById('touchMap').addEventListener('click',unlock,true)
  document.getElementById('best').addEventListener('click',unlock,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)video.pause()
    else if(!hold){
      if(audible)enableAudio(true)
      play()
    }
  })
  window.addEventListener('pageshow',()=>{if(!hold&&video.paused)play()})
  return {
    pause(){hold=true;attempt++;retry.hidden=true;video.pause()},
    resume(){hold=false;play()},
    get playing(){return !hold&&!video.ended},
    get player(){return video}
  }
}
