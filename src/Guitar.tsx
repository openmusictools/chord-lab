import Button from '@mui/material/Button'
import {guitarShapes,fingering} from './voicing.js'
import React from 'react'
import shapes from './shapes.json'
export function Guitar({left=false,name,tones}:{left?:boolean,tones?:number[],name:string}){
 const [i,set]=React.useState(0)
 const [trial,tryShape]=React.useState<any>()
 const saved=React.useMemo(()=>guitarShapes(name,shapes),[name])
 const list=saved.length?saved:trial?[trial]:null
 if(!list)return <div dir="rtl"><strong dir="ltr">{name}</strong><p>לא נמצא אצבוע מתאים בגיטרה</p>
 {trial===null?<p>לא נמצא פתרון אפשרי בכיוון סטנדרטי</p>:<Button variant="contained" onClick={()=>tryShape(fingering(name,tones))}>חשב אצבוע ניסיוני</Button>}</div>
 const [f,d]=list[i%list.length],first=Math.min(...f.filter(v=>v>0))
 const base=Math.max(...f)<=5?1:first
 const pitches=f.map((v,j)=>v<0?Infinity:v+[40,45,50,55,59,64][j])
 const low=pitches.indexOf(Math.min(...pitches))
 return <div className="guitar2"><strong dir="ltr">{name}</strong>
 {trial&&<small>אצבוע מחושב שלא נבדק בנגינה. ייתכן שיהיה קשה לביצוע.</small>}
 <svg viewBox="0 0 224 217" role="img" aria-label={'אצבוע גיטרה '+name}>
 {[0,1,2,3,4,5].map(j=><g key={j}>
 <path stroke="currentColor" opacity=".55" strokeWidth={j===0&&base===1?4:1} d={'M37 '+(36+j*32)+'h150'}/>
 <path stroke="currentColor" opacity=".6" strokeWidth={2-j/4} d={'M'+(37+(left?5-j:j)*30)+' 36v160'}/></g>)}
 {base>1&&<text x={left?209:15} y="57" fill="currentColor">{base}</text>}
 {f.map((n,j)=><g key={j} transform={'translate('+(37+(left?5-j:j)*30)+','+(n<=0?16:52+32*(n-base))+')'}>
 {n>=0&&<circle r="12" fill={j===low?'#097968':'#6048d9'}/>}
 <text y="5" fill={n<0?'currentColor':'white'} fontSize="15">{n<0?'×':n===0?'○':d[j]||'•'}</text></g>)}
 </svg>
 <small>ירוק · בס {name.match(/\/([A-G](?:##|bb|#|b)?)$/)?.[1]||name.match(/^[A-G](?:##|bb|#|b)?/)?.[0]}　× מיתר מושתק</small>
 {list.length>1&&<Button variant="contained" onClick={()=>set(n=>(n+1)%list.length)}>אצבוע אחר · <bdi dir="ltr" aria-live="polite">{i%list.length+1}/{list.length}</bdi></Button>}
 </div>
}
