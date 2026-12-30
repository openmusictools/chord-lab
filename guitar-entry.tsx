import React from 'react'
import {createRoot} from 'react-dom/client'
import {Guitar} from './src/Guitar'
const el=(id:string)=>document.getElementById(id)!
const label=el('chord-name'),box=el('guitar-diagram'),piano=document.querySelector<HTMLElement>('.piano-box')!
const left=el('left-guitar') as HTMLInputElement
const embedded=window.parent!==window
let root
function draw(){
 if(box.hidden)return
 root??=createRoot(box)
 const name=label.textContent!.trim().replaceAll('♯','#').replaceAll('♭','b').replace(/[A-G]b/g,x=>({Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#'})[x]||x)
 root.render(<Guitar key={name} name={name} left={left.checked} license="js/chords-db-LICENSE.txt"/>)
}
function choose(guitar:boolean){
 box.hidden=!guitar
 piano.hidden=guitar
 el('hand').hidden=!guitar
 el('instrument-toggle').setAttribute('aria-pressed',String(guitar))
 el('keys-toggle').setAttribute('aria-pressed',String(!guitar))
 draw()
 if(!guitar)window.dispatchEvent(new Event('resize'))
}
function save(){
 if(!embedded)try{localStorage.labInstrument=JSON.stringify({guitar:!box.hidden,left:left.checked})}catch{}
}
el('instrument-toggle').onclick=()=>{choose(true);save()}
el('keys-toggle').onclick=()=>{choose(false);save()}
left.onchange=()=>{draw();save()}
let initial={guitar:false,left:false}
try{
 if(embedded){
  const prefs=JSON.parse(localStorage.flowPreferences||'{}')
  initial={guitar:prefs.instrument==='guitar'&&new URLSearchParams(location.search).get('full')==='1',left:!!prefs.left}
 }else initial=JSON.parse(localStorage.labInstrument||'null')||initial
}catch{}
left.checked=!!initial.left
choose(!!initial.guitar)
new MutationObserver(draw).observe(label,{childList:true,characterData:true,subtree:true})
const licenses=el('licenses') as HTMLDialogElement
if(licenses){
 el('license-open').onclick=()=>licenses.showModal()
 el('license-close').onclick=()=>licenses.close()
}
