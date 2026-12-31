import GlobalStyles from '@mui/material/GlobalStyles'
import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {createPortal} from 'react-dom'
import {ThemeProvider} from '@mui/material/styles'
import Button from '@mui/material/Button'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import {themes} from './src/material'
import {Guitar} from './src/Guitar'
const el=(id:string)=>document.getElementById(id)!
const label=el('chord-name'),box=el('guitar-diagram'),piano=document.querySelector<HTMLElement>('.piano-box')!
const embedded=window.parent!==window
let initial={guitar:false,left:false}
try{
 if(embedded){
  const prefs=JSON.parse(localStorage.flowPreferences||'{}')
  initial={guitar:prefs.instrument==='guitar'&&new URLSearchParams(location.search).get('full')==='1',left:!!prefs.left}
 }else initial=JSON.parse(localStorage.labInstrument||'null')||initial
}catch{}
const groups=['root-sel','acc-sel','type-sel','extended-type-sel'].map(id=>{
 const node=el(id)
 const options=Array.from(node.querySelectorAll('button'),b=>({text:b.textContent,attrs:Object.fromEntries(Array.from(b.attributes).filter(a=>a.name!=='class').map(a=>[a.name,a.value])),cls:b.className}))
 node.replaceChildren()
 return {node,options}
})
function Controls(){
 const [guitar,select]=useState(!!initial.guitar),[left,mirror]=useState(!!initial.left)
 const [light,mode]=useState(!document.documentElement.classList.contains('night'))
 const [name,change]=useState(label.textContent)
 useEffect(()=>{
  const observer=new MutationObserver(()=>{change(label.textContent);mode(!document.documentElement.classList.contains('night'))})
  observer.observe(label,{childList:true,characterData:true,subtree:true})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']})
  const sync=()=>{
   select(label.dataset.instrument==='guitar')
   mirror(label.dataset.left==='true')
  }
  if(embedded && label.dataset.instrument)sync()
  document.addEventListener('flow-instrument',sync)
  return ()=>{observer.disconnect();document.removeEventListener('flow-instrument',sync)}
 },[])
 useEffect(()=>{
  box.hidden=!guitar;piano.hidden=guitar
  if(!guitar)window.dispatchEvent(new Event('resize'))
  if(!embedded)try{localStorage.labInstrument=JSON.stringify({guitar,left})}catch{}
 },[guitar,left])
 const chord=name.trim().replaceAll('♯','#').replaceAll('♭','b')
 return <ThemeProvider theme={themes[+light]}>
 <GlobalStyles styles={theme=>({
  "body button:not(.MuiButtonBase-root):not(.star),body #bass-options":{...theme.typography.button,borderRadius:18,minHeight:38,padding:"7px 14px",transition:theme.transitions.create(["box-shadow","background-color","transform"])},
  "body :is(input,select,textarea,button,summary):focus-visible":{outline:"3px solid "+theme.palette.secondary.main,outlineOffset:3},
  "body button:not(:disabled):active":{transform:"scale(.97)"},
  "body dialog":{borderRadius:24,boxShadow:theme.shadows[8]},
  "body dialog::backdrop":{background:"#12102977",backdropFilter:"blur(4px)"}
 })}/>
 {groups.map(({node,options})=>createPortal(options.map(({text,attrs,cls},i)=><Button key={i} variant="outlined" className={cls} {...attrs}>{text}</Button>),node,node.id))}
 <ToggleButtonGroup exclusive value={guitar?'guitar':'keys'} aria-label="כלי נגינה" onChange={(_,v)=>{if(v)select(v==='guitar')}}>
 <ToggleButton id="keys-toggle" value="keys">קלידים</ToggleButton>
 <ToggleButton id="instrument-toggle" value="guitar">גיטרה</ToggleButton>
 </ToggleButtonGroup>
 {guitar&&<FormControlLabel label="לשמאליים" control={<Switch id="left-guitar" checked={left} onChange={e=>mirror(e.target.checked)}/>}/>}
 {guitar&&createPortal(<Guitar tones={label.dataset.tones?.split(',').map(Number)} key={chord} name={chord} left={left} license="js/chords-db-LICENSE.txt"/>,box)}
 </ThemeProvider>
}
createRoot(el('material-controls')).render(<Controls/>)
const licenses=el('licenses') as HTMLDialogElement
if(licenses){
 el('license-open').onclick=()=>licenses.showModal()
 el('license-close').onclick=()=>licenses.close()
}
