import React from 'react'
import {createRoot} from 'react-dom/client'
import {Guitar} from './src/Guitar'
const label=document.getElementById('chord-name')!
const toggle=document.getElementById('instrument-toggle')!
const box=document.getElementById('guitar-diagram')!
const piano=document.querySelector<HTMLElement>('.piano-box')!
let root
function draw(){
 if(box.hidden)return
 root??=createRoot(box)
 const name=label.textContent.trim().replace('♯','#').replace('♭','b').replace(/^[A-G]b/,x=>({Db:'C#',Eb:'D#',Gb:'F#',Ab:'G#',Bb:'A#'})[x]||x)
 root.render(<Guitar key={name} name={name} license="js/chords-db-LICENSE.txt"/>)
}
toggle.onclick=()=>{
 box.hidden=!box.hidden
 piano.hidden=!box.hidden
 toggle.textContent=box.hidden?'הצגת גיטרה':'הצגת קלידים'
 draw()
}
new MutationObserver(draw).observe(label,{childList:true,characterData:true,subtree:true})
