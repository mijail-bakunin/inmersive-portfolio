'use client'
import { useEffect, useRef, useState } from 'react'
import { set, useStudio, useText } from '@/experience/state'
import { captureAltarPortrait } from '@/experience/altarPortrait'

export default function AltarCamera() {
  const open=useStudio(s=>s.cameraPrompt)
  const t=useText()
  const dialog=useRef<HTMLDialogElement>(null)
  const video=useRef<HTMLVideoElement>(null)
  const stream=useRef<MediaStream | null>(null)
  const generation=useRef(0)
  const [ready,setReady]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const stop=()=>{
    generation.current++
    stream.current?.getTracks().forEach(track=>track.stop())
    stream.current=null
    if(video.current) video.current.srcObject=null
  }
  const close=()=>{
    stop()
    set({cameraPrompt:false})
    setReady(false); setBusy(false); setError(false)
  }
  useEffect(()=>{
    const d=dialog.current
    if(open && d && !d.open) d.showModal()
    if(!open && d?.open) d.close()
    return ()=>{ if(!open) stop() }
  },[open])
  useEffect(()=>()=>{ stop() },[])
  const enable=async()=>{
    setBusy(true); setError(false)
    const id=++generation.current
    try {
      if(!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable')
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
      if(id!==generation.current || !video.current) { media.getTracks().forEach(track=>track.stop()); return }
      stream.current=media
      video.current.srcObject=media
      await video.current.play()
    } catch {
      if(id===generation.current) { stop(); setError(true) }
    } finally { if(id===generation.current) setBusy(false) }
  }
  const capture=()=>{
    try {
      if(!video.current) return
      captureAltarPortrait(video.current)
      close()
    } catch { setError(true); stop(); setReady(false) }
  }
  return <dialog ref={dialog} className="altar-camera" aria-label={t.mirrorTitle}
    onCancel={(e)=>{e.preventDefault();close()}}>
    <h2>{t.mirrorQuestion}</h2>
    <p>{t.mirrorPrivacy}</p>
    <video ref={video} playsInline muted onLoadedData={()=>setReady(true)} hidden={!ready}/>
    {error && <p role="status">{t.mirrorError}</p>}
    <div className="altar-actions">
      {ready ? <button onClick={capture}>{t.mirrorCapture}</button> :
        <button onClick={enable} disabled={busy}>{t.mirrorEnable}</button>}
      <button onClick={close}>{t.mirrorSkip}</button>
    </div>
  </dialog>
}
