'use client'
import {createElement as h,useId,useRef,useState,useEffect} from 'react'
import {solveChallenge} from 'altcha-lib'
import {deriveKey} from 'altcha-lib/algorithms/web/pbkdf2'
import {scene} from './scene.js'

export function BloomCaptcha({variant='seed',mode='hold',theme='auto',endpoint='/api/bloomcaptcha'}) {
  return h(Widget,{key:JSON.stringify([variant,mode,endpoint]),variant,mode,theme,endpoint})
}

function Widget({variant,mode,theme,endpoint}) {
  const id='bc'+useId().replace(/[^a-zA-Z0-9_-]/g,'')+'-'
  const art=useRef(null),field=useRef(null),button=useRef(null),controls=useRef({})
  const [status,setStatus]=useState('idle')
  const [dark,setDark]=useState(false)
  const automatic=mode==='auto'||variant==='invisible'
  const hold=!automatic && mode==='hold' && variant!=='checkbox'
  const seed=variant==='seed'
  useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: dark)')
    const sync=()=>setDark(theme==='dark'||(theme==='auto'&&media.matches))
    sync()
    media.addEventListener('change',sync)
    return ()=>media.removeEventListener('change',sync)
  },[theme])

  useEffect(()=>{
    const input=field.current,form=input.form
    const paint=art.current?scene(art.current,id,seed):()=>{}
    let active,frame,timer,pressing=false
    function clear(){
      active?.abort()
      active=null
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      pressing=false
      input.value=''
      paint(0)
      button.current?.style.setProperty('--progress','0%')
    }
    function reset(){
      clear()
      setStatus('idle')
    }
    function release(){if(pressing)reset()}
    async function start(press=false){
      if(active)return
      const controller=active=new AbortController()
      pressing=press
      setStatus('working')
      const begin=performance.now()
      const animation=new Promise(resolve=>{
        function tick(now){
          const p=automatic?1:Math.min(1,Math.max(0,(now-begin)/(variant==='checkbox'?450:seed?1800:1200)))
          paint(p)
          button.current?.style.setProperty('--progress',p*100+'%')
          if(p<1)frame=requestAnimationFrame(tick)
          else {pressing=false;setStatus('checking');resolve()}
        }
        frame=requestAnimationFrame(tick)
      })
      try {
        const response=await fetch(endpoint,{method:'POST',signal:controller.signal,cache:'no-store'})
        if(!response.ok)throw Error()
        const challenge=await response.json()
        const solution=await solveChallenge({challenge,deriveKey,controller,timeout:20000})
        if(!solution)throw Error()
        await animation
        if(controller.signal.aborted)return
        input.value=JSON.stringify({challenge,solution})
        setStatus('ready')
        timer=setTimeout(()=>{clear();setStatus('expired')},150000)
      } catch {
        if(controller.signal.aborted)return
        clear()
        setStatus('error')
      }
    }
    function submit(event){
      if(!input.value){
        event.preventDefault()
        if(!active && automatic)start()
        button.current?.focus()
      }else{
        // Allow native submission and React form actions to read the proof first.
        clearTimeout(timer)
        timer=setTimeout(reset,0)
      }
    }
    function restart(){reset();if(automatic)start()}
    controls.current={start,release}
    form?.addEventListener('submit',submit,true)
    form?.addEventListener('reset',restart)
    window.addEventListener('blur',release)
    if(automatic)start()
    return ()=>{
      clear()
      form?.removeEventListener('submit',submit,true)
      form?.removeEventListener('reset',restart)
      window.removeEventListener('blur',release)
    }
  },[])
  const ready=status==='ready'
  const label={working:automatic?'Checking…':'Growing…',checking:'Checking…',ready:'✓ Ready',error:'Retry check',expired:'Refresh check'}[status] ||
    (variant==='checkbox'?'☐ I’m human':automatic?'Check now':(hold?'Hold':'Tap')+(seed?' to grow':' to bloom'))
  const control=h('button',{type:'button',ref:button,disabled:ready,
    onPointerDown:e=>{
      if(hold&&e.isPrimary&&e.button===0){
        e.currentTarget.setPointerCapture(e.pointerId)
        controls.current.start(true)
      }
    },
    onLostPointerCapture:()=>controls.current.release(),
    onPointerCancel:()=>controls.current.release(),
    onClick:e=>{if(!hold||!e.detail)controls.current.start()},
    style:{width:'100%',minHeight:44,border:0,borderRadius:32,font:'600 15px system-ui',color:'#163c2b',cursor:'pointer',touchAction:'none',userSelect:'none',background:'linear-gradient(to right,#abd780 var(--progress,0%),#d9edb9 0)'}},label)
  return h('div',{style:{display:variant==='invisible'&&ready?'none':'grid',gridTemplateColumns:variant==='invisible'?'1fr':'38% 1fr',gap:10,alignItems:'center',padding:10,borderRadius:18,font:'13px system-ui',background:dark?'#15372c':'#f8faf3',color:dark?'white':'#143e32'}},
    h('input',{type:'hidden',name:'bloomcaptcha',ref:field}),
    variant!=='invisible'&&h('div',{ref:art,style:{overflow:'hidden',borderRadius:12,lineHeight:0,background:'linear-gradient(#d9eeea,#faf7ce)'}}),
    h('div',{style:{textAlign:'center'},'aria-live':'polite'},control,
      hold&&!ready&&h('button',{type:'button',style:{color:'inherit',background:'none',border:0,minHeight:36,cursor:'pointer'},onClick:()=>controls.current.start()},'Use a single tap'),
      status==='error'&&h('div',null,'Check failed. Try again.')))
}
