import React,{useEffect,useId,useState} from 'react';
import {themePlate} from './themes';
import ScenicBackdrop from './ScenicBackdrop';

const circlePoints=(n,r,cx=800,cy=500)=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]});
const polarPath=(n,r,cx=800,cy=500)=>circlePoints(n,r,cx,cy).map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
const fogCloud=(x,y,w,h)=>`M${x-w} ${y} Q${x-w*.94} ${y-h*.9} ${x-w*.55} ${y-h*.45} Q${x-w*.15} ${y-h*1.15} ${x+w*.12} ${y-h*.5} Q${x+w*.7} ${y-h*.95} ${x+w} ${y} Q${x+w*.66} ${y+h*.34} ${x-w} ${y} Z`;
function Ring({cx=1080,cy=520,r=190,count=24,kind='solid'}){
 return <g><circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--scene-accent)" strokeWidth="2" strokeDasharray={kind==='dash'?'8 11':undefined}/><circle cx={cx} cy={cy} r={r+23} fill="none" stroke="var(--scene-secondary)" strokeWidth="1.5" opacity=".7"/>{circlePoints(count,r+12,cx,cy).map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i%4===0?4:1.7} fill={i%4===0?'var(--scene-secondary)':'var(--scene-accent)'}/>)}</g>
}

function Transit({kind}){
 return <>
  <g className="scene-motion scene-float" data-scene-motion="projection"><Ring cx={1250} cy={290} r={105} count={20} kind="dash"/><polygon points={polarPath(3,87,1250,290)} fill="none" stroke="var(--scene-accent)" strokeWidth="2"/><path d="M1137 290h226M1250 183v214" stroke="var(--scene-accent)" opacity=".55"/></g>
  {kind==='tactical'&&<g className="scene-motion scene-rotate" data-scene-motion="tactical-radar"><Ring cx={1250} cy={615} r={185} count={36}/><path d="M1250 400v430M1035 615h430" stroke="var(--scene-accent)" strokeWidth="2" opacity=".65"/><path d="M1250 615L1370 462A190 190 0 0 1 1440 615Z" fill="var(--scene-accent)" opacity=".17"/></g>}
  {kind==='street'&&<g className="scene-motion scene-sign" data-scene-motion="street-sign"><path d="M1120 410l250-20 35 255-250 20z" fill="var(--scene-accent)" stroke="var(--scene-ink)" strokeWidth="5" opacity=".78"/><g transform="translate(1166 454) skewX(5)" fill="var(--scene-ink)"><path d="M0 0h19l25 48L70 0h19L54 65l38 76H71L44 86 18 141H-3l37-76Z"/><path d="M112 0h68v19h-46v103h26V80h-17V62h39v79h-70Z"/></g><path d="M1140 675l262-24" stroke="var(--scene-secondary)" strokeWidth="4"/></g>}
 </>
}
function Mechanical(){
 return <>
  <g opacity=".44">{Array.from({length:11},(_,i)=><g key={i}><path d={`M${i*151-65} 0h130v1000h-130z`} fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="2"/>{Array.from({length:9},(_,j)=><g key={j}><circle cx={i*151-42} cy={70+j*106} r="5" fill="var(--scene-secondary)"/><path d={`M${i*151-28} ${75+j*106}h34l20 20h57`} stroke="var(--scene-accent)" strokeWidth="2" fill="none" opacity=".7"/></g>)}</g>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="turbine"><Ring cx={1260} cy={600} r={240} count={36}/>{circlePoints(12,138,1260,600).map(([x,y],i)=><path key={i} d={`M1260 600 L${x} ${y} l36 48 Z`} fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="3"/>)}</g>
  <g className="scene-motion scene-rotate-reverse" data-scene-motion="inner-gear"><Ring cx={1260} cy={600} r={116} count={16}/><circle cx={1260} cy={600} r="82" fill="var(--scene-panel)" stroke="var(--scene-accent)" strokeWidth="4"/></g>
  <g className="scene-motion scene-signal" data-scene-motion="circuit"><path d="M-100 128h1800M-80 846h1800" stroke="var(--scene-accent)" strokeWidth="5" strokeDasharray="60 34" opacity=".8"/></g>
 </>
}
function Arcade(){
 return <>
  <g opacity=".36">{Array.from({length:23},(_,i)=><path key={i} d={`M800 320 L${i*120-520} 1030`} stroke="var(--scene-secondary)" strokeWidth="2"/>)}{Array.from({length:10},(_,i)=><path key={i} d={`M0 ${350+i*i*7}H1600`} stroke="var(--scene-accent)" strokeWidth="1.5"/>)}</g>
  <g className="scene-motion scene-float" data-scene-motion="hacker-panes">{Array.from({length:8},(_,i)=><g key={i} transform={`translate(${70+i*208} ${90+(i%3)*110})`}><rect width="170" height="105" rx="12" fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="2" opacity=".55"/><path d="M18 22h134m-134 19h75m-75 15h115m-115 17h60" stroke="var(--scene-accent)" strokeWidth="3" opacity=".75"/></g>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="arcade-core"><Ring cx={800} cy={500} r={270} count={40}/><polygon points={polarPath(8,220,800,500)} fill="none" stroke="var(--scene-secondary)" strokeWidth="5" opacity=".46"/></g>
  <g className="scene-motion scene-signal" data-scene-motion="floor-scan"><path d="M-150 850H1750" stroke="var(--scene-accent)" strokeWidth="4" strokeDasharray="75 40"/></g>
 </>
}
function Crystal(){
 return <>
  <g opacity=".44">{Array.from({length:14},(_,i)=><path key={i} d={`M800 490 L${i*128-30} 0 M800 490 L${i*128-30} 1000`} stroke="var(--scene-secondary)" strokeWidth="1.8"/>)}{Array.from({length:7},(_,i)=><path key={i} d={`M0 ${530+i*i*11}H1600`} stroke="var(--scene-accent)" strokeWidth="1.5"/>)}</g>
  <g className="scene-motion scene-float" data-scene-motion="crystal-facets">{[[240,230,120],[565,350,85],[1310,235,158],[1450,695,110],[285,710,135]].map(([x,y,r],i)=><g key={i}><path d={`M${x} ${y-r} L${x+r*.68} ${y} L${x} ${y+r} L${x-r*.68} ${y}Z`} fill="var(--scene-panel)" stroke="var(--scene-accent)" strokeWidth="2" opacity=".5"/><path d={`M${x} ${y-r}V${y+r}M${x-r*.68} ${y}H${x+r*.68}`} stroke="var(--scene-secondary)" strokeWidth="2"/></g>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="crystal-orbit"><Ring cx={340} cy={630} r={140} count={16}/><polygon points={polarPath(4,128,340,630)} fill="none" stroke="var(--scene-accent)" strokeWidth="2"/></g>
  <g className="scene-motion scene-pulse" data-scene-motion="lab-scan"><path d="M0 410h1600M0 760h1600" stroke="var(--scene-secondary)" strokeWidth="2" opacity=".6"/></g>
 </>
}
function Amber(){
 return <>
  <g opacity=".75">
   <path d="M-50 0H1650L1400 325H180Z" fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="5"/>
   {Array.from({length:11},(_,i)=><g key={i} opacity=".75"><path d={`M${i*164-90} 0L${800+(i*164-890)*.48} 325V950`} stroke="var(--scene-secondary)" strokeWidth="19" fill="none"/><path d={`M${i*164-90} 0L${800+(i*164-890)*.48} 325`} stroke="var(--scene-accent)" strokeWidth="2"/></g>)}
   {Array.from({length:5},(_,i)=><path key={i} d={`M${-70+i*35} ${45+i*52}H${1670-i*35}`} stroke="var(--scene-secondary)" strokeWidth="5" opacity=".5"/>)}
   <path d="M0 970L800 470 1600 970M170 1000L800 470 1430 1000" stroke="var(--scene-secondary)" strokeWidth="6" fill="none"/>
   {Array.from({length:10},(_,i)=><path key={i} d={`M${800-(i+1)*(i+1)*7} ${470+(i+1)*(i+1)*5}H${800+(i+1)*(i+1)*7}`} stroke="var(--scene-accent)" strokeWidth="3" opacity=".55"/>)}
  </g>
  <g className="scene-motion amber-train" data-scene-motion="rail-car">
   <path d="M-320 365h630l64 60v125h-694Z" fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="5"/>
   {Array.from({length:7},(_,i)=><rect key={i} x={-292+i*84} y="387" width="62" height="68" rx="5" fill="var(--scene-accent)" opacity=".45" stroke="var(--scene-secondary)" strokeWidth="2"/>)}
   <path d="M-320 480h690" stroke="var(--scene-accent)" strokeWidth="5"/>
   <circle cx="344" cy="500" r="10" fill="var(--scene-accent)"/><circle cx="344" cy="524" r="7" fill="var(--scene-accent)"/>
  </g>
  <g className="scene-motion scene-pulse" data-scene-motion="oscilloscope"><path d="M950 420h110l35-60 55 180 54-130 47 50 66-100 54 60h190" fill="none" stroke="var(--scene-accent)" strokeWidth="4"/><path d="M930 520h600M930 360h600" stroke="var(--scene-secondary)" opacity=".6"/></g>
  <g className="scene-motion scene-rotate" data-scene-motion="signal-dial"><Ring cx={1250} cy={685} r={195} count={32}/><path d="M1250 685l124-93" stroke="var(--scene-accent)" strokeWidth="7"/><circle cx={1250} cy={685} r="13" fill="var(--scene-accent)"/></g>
  <g className="scene-motion scene-signal" data-scene-motion="analog-meter"><path d="M-100 920H1700" stroke="var(--scene-accent)" strokeWidth="6" strokeDasharray="30 24"/></g>
 </>
}
function Runeglass(){
 return <>
  <g opacity=".28">{Array.from({length:12},(_,i)=><path key={i} d={`M${i*155-20} 1000V${160+(i%4)*75}l-40 90 40-40 45 40-45-90`} fill="none" stroke="var(--scene-secondary)" strokeWidth="15"/>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="outer-spell"><Ring cx={1230} cy={610} r={245} count={40} kind="dash"/><polygon points={polarPath(6,205,1230,610)} fill="none" stroke="var(--scene-accent)" strokeWidth="2"/><polygon points={polarPath(3,180,1230,610)} fill="none" stroke="var(--scene-secondary)" strokeWidth="2"/></g>
  <g className="scene-motion scene-rotate-reverse" data-scene-motion="inner-spell"><Ring cx={1230} cy={610} r={128} count={18}/><polygon points={polarPath(5,95,1230,610)} fill="none" stroke="var(--scene-accent)" strokeWidth="2"/></g>
  <g className="scene-motion scene-float" data-scene-motion="aether-motes">{Array.from({length:35},(_,i)=><circle key={i} cx={(i*193+60)%1580} cy={(i*137+45)%940} r={i%5===0?5:2.5} fill="var(--scene-accent)" opacity={i%5===0?.8:.35}/>)}</g>
 </>
}
function Infinity(){
 return <>
  <g className="scene-motion scene-rotate" data-scene-motion="domain-blue"><Ring cx={1150} cy={550} r={245} count={32}/><ellipse cx={1150} cy={550} rx="280" ry="105" transform="rotate(-32 1150 550)" fill="none" stroke="var(--scene-accent)" strokeWidth="4"/></g>
  <g className="scene-motion scene-rotate-reverse" data-scene-motion="domain-red"><ellipse cx={1150} cy={550} rx="270" ry="98" transform="rotate(36 1150 550)" fill="none" stroke="var(--scene-secondary)" strokeWidth="5"/><polygon points={polarPath(6,170,1150,550)} fill="none" stroke="var(--scene-secondary)" strokeWidth="2"/></g>
  <g className="scene-motion scene-signal" data-scene-motion="energy-ribbon"><path d="M-130 825Q300 720 620 830T1200 790 1730 700" stroke="var(--scene-accent)" strokeWidth="6" fill="none" strokeDasharray="40 30"/><path d="M-100 190Q400 250 770 160T1700 230" stroke="var(--scene-secondary)" strokeWidth="4" fill="none" strokeDasharray="60 22"/></g>
 </>
}
function Eclipse(){
 return <>
  <g className="scene-motion scene-float" data-scene-motion="moon"><circle cx={1270} cy={580} r="255" fill="var(--scene-secondary)" opacity=".38"/><circle cx={1290} cy={566} r="226" fill="var(--scene-base)"/><circle cx={1270} cy={580} r="278" fill="none" stroke="var(--scene-accent)" strokeWidth="3" opacity=".65"/></g>
  <g className="scene-motion scene-slash" data-scene-motion="ink-blades">{Array.from({length:8},(_,i)=><path key={i} d={`M-160 ${1100-i*110} Q620 ${800-i*112} 1780 ${140-i*70}`} fill="none" stroke={i%3?'var(--scene-secondary)':'var(--scene-accent)'} strokeWidth={i%3?8:3} opacity={i%3?.39:.8}/>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="eclipse-ring"><Ring cx={1270} cy={580} r={306} count={20} kind="dash"/></g>
  <g className="scene-motion scene-pulse" data-scene-motion="ink-particles">{Array.from({length:46},(_,i)=><circle key={i} cx={(i*187+40)%1580} cy={(i*113+52)%980} r={i%7===0?3:1.5} fill="var(--scene-accent)" opacity=".43"/>)}</g>
 </>
}
function Scroll(){
 return <>
  <g opacity=".33">{Array.from({length:10},(_,i)=><path key={i} d={`M${i*174-60} ${30+(i%3)*40}l110 -20 55 968 -125 26Z`} fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="3"/>)}</g>
  <g className="scene-motion scene-wind" data-scene-motion="wind-ribbons">{Array.from({length:9},(_,i)=><path key={i} d={`M-150 ${140+i*100} Q375 ${330+i*85} 820 ${120+i*100} T1750 ${200+i*80}`} fill="none" stroke={i%3===0?'var(--scene-accent)':'var(--scene-secondary)'} strokeWidth={i%3===0?3:1.5} opacity=".8"/>)}</g>
  <g className="scene-motion scene-rotate" data-scene-motion="scroll-seal"><Ring cx={1180} cy={660} r={208} count={30} kind="dash"/><path d="M1080 660q100-140 200 0-100 140-200 0Z" stroke="var(--scene-accent)" fill="none" strokeWidth="3"/></g>
  <g className="scene-motion scene-float" data-scene-motion="embers">{Array.from({length:32},(_,i)=><circle key={i} cx={(i*169+35)%1580} cy={(i*141+35)%960} r={i%5===0?4:1.5} fill="var(--scene-accent)" opacity=".6"/>)}</g>
 </>
}
function Storm(){
 return <>
  <g className="scene-motion scene-float" data-scene-motion="storm-moon"><circle cx={1300} cy={470} r="240" fill="var(--scene-accent)" opacity=".42"/><Ring cx={1300} cy={470} r={258} count={20}/></g>
  <g className="scene-motion scene-wind" data-scene-motion="storm-clouds">{Array.from({length:9},(_,i)=><path key={i} d={fogCloud(i*210-110,150+(i%3)*150,230,108)} fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="2" opacity=".66"/>)}</g>
  <g className="scene-motion scene-wind-reverse" data-scene-motion="foreground-clouds">{Array.from({length:8},(_,i)=><path key={i} d={fogCloud(i*260-120,700+(i%3)*80,300,145)} fill="var(--scene-panel)" stroke="var(--scene-accent)" strokeWidth="1.5" opacity=".62"/>)}</g>
  <g className="scene-motion scene-rain-motion" data-scene-motion="storm-rain">{Array.from({length:54},(_,i)=><path key={i} d={`M${(i*77)%1680} ${(i*143)%1020}l-13 38`} stroke="var(--scene-secondary)" strokeWidth="1.7" opacity=".48"/>)}</g>
 </>
}
function Iris(){
 return <>
  <g className="scene-motion scene-rotate" data-scene-motion="ocular-outer"><Ring cx={1250} cy={560} r={274} count={48}/><circle cx={1250} cy={560} r="224" fill="none" stroke="var(--scene-accent)" strokeWidth="4"/>{circlePoints(7,208,1250,560).map(([x,y],i)=><path key={i} d={`M${x} ${y}q30 -36 65 -8-26 47-65 8Z`} fill="var(--scene-accent)" opacity=".47" transform={`rotate(${i*51.4} ${x} ${y})`}/>)}</g>
  <g className="scene-motion scene-rotate-reverse" data-scene-motion="ocular-inner"><Ring cx={1250} cy={560} r={132} count={26}/><polygon points={polarPath(5,105,1250,560)} fill="none" stroke="var(--scene-secondary)" strokeWidth="2"/></g>
  <g className="scene-motion scene-pulse" data-scene-motion="iris-pulse"><circle cx={1250} cy={560} r="83" fill="var(--scene-accent)" opacity=".22"/><path d="M0 400h1600M0 720h1600" stroke="var(--scene-secondary)" strokeWidth="1.5" opacity=".45"/></g>
 </>
}
const sceneMap={mechanical:Mechanical,arcade:Arcade,crystal:Crystal,amber:Amber,runeglass:Runeglass,infinity:Infinity,eclipse:Eclipse,scroll:Scroll,storm:Storm,iris:Iris};
export const ThemeScene=React.memo(function ThemeScene({look,tone,previous=false,enter=false}){
 const plate=themePlate(look,tone),[failed,setFailed]=useState(false),[ready,setReady]=useState(false);const id=useId().replace(/[:]/g,'');
 useEffect(()=>{if(!failed)return;const retry=()=>setFailed(false);window.addEventListener('online',retry,{once:true});return()=>window.removeEventListener('online',retry);},[failed]);
 // On the very first visit the artwork can load before the new worker
 // controls the page. Cache only this selected plate after controller claim.
 useEffect(()=>{if(!plate||previous||!('serviceWorker' in navigator)||navigator.serviceWorker.controller)return;const save=()=>{if(navigator.serviceWorker.controller)void fetch(plate,{cache:'no-store',credentials:'same-origin'}).catch(()=>{});};navigator.serviceWorker.addEventListener('controllerchange',save,{once:true});return()=>navigator.serviceWorker.removeEventListener('controllerchange',save);},[plate,previous]);
 const Scene=sceneMap[look]||Transit,city=['transit','tactical','street'].includes(look);
 return <div className={'theme-scene '+(previous?'scene-previous':'scene-current')+(enter?' scene-enter':'')} data-scene={look} data-tone={tone} aria-hidden="true">
  {plate&&!failed&&<img className="theme-art-plate scene-motion" data-scene-motion="art-parallax" src={plate} alt="" decoding="async" data-ready={ready} onLoad={e=>{const image=e.currentTarget;if(typeof image.decode==='function')image.decode().catch(()=>{}).then(()=>{if(image.isConnected)setReady(true)});else setReady(true)}} onError={()=>{setFailed(true);setReady(false)}}/>}
  <svg className="theme-vector-scene" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMid slice" focusable="false">
   <defs><radialGradient id={id+'-ambient'}><stop offset="0" stopColor="var(--scene-accent)" stopOpacity=".19"/><stop offset="1" stopColor="var(--scene-base)" stopOpacity="0"/></radialGradient></defs>
   {!ready&&<ScenicBackdrop look={look}/>}
   <g className="scene-motion scene-pulse" data-scene-motion="atmosphere"><ellipse cx="1220" cy="540" rx="580" ry="410" fill={'url(#'+id+'-ambient)'} opacity=".7"/></g>
   <Scene kind={look}/>
  </svg>
  {city&&<><div className="scene-motion scene-transport transport-a" data-scene-motion="traffic-a"/><div className="scene-motion scene-transport transport-b" data-scene-motion="traffic-b"/><div className="scene-motion scene-transport transport-c" data-scene-motion="courier"/><div className="scene-motion scene-rain" data-scene-motion="foreground-rain"/></>}
 </div>
});
