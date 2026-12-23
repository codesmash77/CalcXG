import React,{useId} from 'react';
const range=n=>Array.from({length:n},(_,i)=>i);
// Original vector environment studies for cold/offline artwork and for themes
// awaiting their illustrated plate. They never contain numerical readings or controls.
function Mountain({shift=0,fill,opacity=1}){return <path d={`M-160 ${760+shift}L-30 ${635+shift} 110 ${690+shift} 280 ${472+shift} 430 ${665+shift} 562 ${530+shift} 720 ${710+shift} 915 ${463+shift} 1120 ${675+shift} 1300 ${510+shift} 1510 ${690+shift} 1700 ${620+shift}V1100H-160Z`} fill={fill} opacity={opacity}/>}
function Mechanical({id}){return <>
 <rect width="1600" height="1000" fill={`url(#${id}-metal)`}/>
 <rect width="1600" height="1000" fill={`url(#${id}-carbon)`} opacity=".42"/>
 {[-80,1190].map((x,j)=><g key={j} transform={`translate(${x} 0)`}><rect x="5" y="-30" width="490" height="1060" rx="40" fill={`url(#${id}-steel)`} stroke="var(--scene-secondary)" strokeWidth="6"/><rect x="38" y="-20" width="426" height="1040" rx="32" fill="var(--scene-base)" stroke="#020205" strokeWidth="6"/>
 {range(12).map(i=><g key={i}><path d={`M64 ${27+i*84}H442L417 ${73+i*84}H55Z`} fill={`url(#${id}-metal)`} stroke="var(--scene-secondary)" strokeOpacity=".48" strokeWidth="2"/><path d={`M73 ${35+i*84}H422`} stroke="var(--scene-accent)" strokeWidth="6" strokeOpacity=".65"/></g>)}
 {range(8).map(i=><g key={i}><circle cx="22" cy={51+i*130} r="9" fill="#343c42" stroke="#d1d3d6" strokeWidth="2"/><circle cx="474" cy={51+i*130} r="9" fill="#343c42" stroke="#d1d3d6" strokeWidth="2"/></g>)}</g>)}
 <path d="M0 180H430L585 20H1015L1170 180H1600M0 840H430L585 980H1015L1170 840H1600" stroke="var(--scene-secondary)" strokeWidth="14" fill="none" opacity=".45"/>
 <path d="M0 198H430L590 36H1010L1170 198H1600M0 822H430L590 965H1010L1170 822H1600" stroke="var(--scene-accent)" strokeWidth="4" fill="none" opacity=".5"/>
 </>}
function Arcade({id}){return <>
 <rect width="1600" height="1000" fill={`url(#${id}-night)`}/>
 {range(90).map(i=><circle key={i} cx={(i*193+24)%1600} cy={(i*83+30)%485} r={i%9===0?2.4:1.2} fill="var(--scene-secondary)" opacity={i%4===0?.8:.32}/>)}
 <circle cx="1210" cy="320" r="232" fill={`url(#${id}-planet)`} stroke="var(--scene-secondary)" strokeWidth="3"/>
 <ellipse cx="1210" cy="320" rx="300" ry="75" transform="rotate(-25 1210 320)" stroke="var(--scene-accent)" strokeWidth="7" fill="none" opacity=".72"/>
 <Mountain shift={-120} fill="var(--scene-panel)" opacity=".85"/><Mountain shift={-36} fill="var(--scene-base)" opacity=".94"/>
 <path d="M0 510H1600" stroke="var(--scene-secondary)" strokeWidth="7" opacity=".55"/>
 <g stroke="var(--scene-secondary)" opacity=".65">{range(17).map(i=><path key={i} d={`M800 510L${i*160-480} 1000`} strokeWidth="2"/>)}{range(10).map(i=><path key={i} d={`M0 ${515+i*i*6}H1600`} strokeWidth="2"/>)}</g>
 </>}
function Crystal({id}){return <>
 <rect width="1600" height="1000" fill={`url(#${id}-glass)`}/>
 {[[0,0,310,1000],[260,-90,90,1000],[1600,0,1290,1000],[1330,-90,1510,1000]].map(([x,y,a,b],i)=><g key={i}><path d={`M${x} ${y}L${a} ${b} ${a+(i%2?150:-150)} ${b} ${x+(i%2?85:-85)} ${y}Z`} fill={`url(#${id}-steel)`} fillOpacity=".62" stroke="var(--scene-accent)" strokeOpacity=".65" strokeWidth="3"/><path d={`M${x} ${y}L${a} ${b}`} stroke="var(--scene-ink)" strokeWidth="2" opacity=".55"/></g>)}
 {[[190,650,140],[1430,430,186],[1260,850,105],[410,260,88]].map(([x,y,r],i)=><g key={i}><path d={`M${x} ${y-r}L${x+r*.7} ${y} ${x} ${y+r} ${x-r*.7} ${y}Z`} fill={`url(#${id}-glass)`} stroke="var(--scene-accent)" strokeWidth="3"/><path d={`M${x} ${y-r}L${x+r*.7} ${y} ${x} ${y+r}Z`} fill="var(--scene-secondary)" opacity=".48"/><path d={`M${x} ${y-r}V${y+r}M${x-r*.7} ${y}H${x+r*.7}`} stroke="var(--scene-ink)" opacity=".7"/></g>)}
 {['#ff638d','#f7c56e','#9be87f','#62dbff','#997cfb'].map((c,i)=><path key={i} d={`M1430 430L1700 ${320+i*45}`} stroke={c} strokeWidth="9" opacity=".54"/>)}</>}
function Amber({id}){return <>
 <rect width="1600" height="1000" fill={`url(#${id}-paper)`}/>
 <path d="M-40 0H1640V1000H-40Z" fill={`url(#${id}-metal)`} opacity=".32"/>
 {range(7).map(i=><g key={i} transform={`translate(${i*250-90} 0)`}><path d="M0 840V240Q120-20 240 240V840Z" fill={`url(#${id}-glass)`} stroke="#422618" strokeWidth="26"/><path d="M0 840V240Q120-20 240 240V840" fill="none" stroke="#b88c4e" strokeWidth="12"/><path d="M28 800V252Q120 44 212 252V800M120 130V800M28 470H212" stroke="#9d7748" strokeWidth="5" fill="none"/>
 <path d="M235 5H255V1000H235Z" fill={`url(#${id}-steel)`} stroke="#4f321b" strokeWidth="3"/></g>)}
 <path d="M0 490L1600 325V480L0 693Z" fill="#614b38" stroke="#d3a86b" strokeWidth="7"/><path d="M0 672L1600 460" stroke="#ffe0a0" strokeWidth="7"/>
 <g transform="translate(1080 321) rotate(-6)"><rect x="-50" y="2" width="475" height="95" rx="16" fill="#483120" stroke="#cba46b" strokeWidth="5"/>{range(6).map(i=><rect key={i} x={-35+i*69} y="20" width="50" height="38" rx="3" fill="#f9cb81" stroke="#49291e" strokeWidth="4"/>)}<path d="M420 10l80 48v40h-80z" fill="#783f20" stroke="#e1b475" strokeWidth="4"/><circle cx="478" cy="71" r="10" fill="#fff0b6"/></g>
 {[[106,180],[1480,215]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}><path d="M0-200V-60" stroke="#58341a" strokeWidth="9"/><ellipse cy="10" rx="84" ry="110" fill={`url(#${id}-lamp)`}/><path d="M-28-55L28-55 38 60H-38Z" fill="#dca05e" stroke="#50311c" strokeWidth="9"/><rect x="-19" y="-42" width="38" height="88" fill="#fff1ac"/><path d="M0-42v88M-23 12h46" stroke="#52321e" strokeWidth="7"/></g>)}
 </>}
function Paper({id,look}){return <>
 <rect width="1600" height="1000" fill={`url(#${id}-paper)`}/>
 <rect width="1600" height="1000" fill={`url(#${id}-fiber)`} opacity=".5"/>
 {look==='scroll'?<><path d="M95 46Q800 14 1505 46V958Q800 995 95 958Z" fill={`url(#${id}-paper)`} stroke="var(--scene-secondary)" strokeWidth="5"/><rect x="43" y="10" width="1514" height="50" rx="25" fill={`url(#${id}-steel)`} stroke="var(--scene-secondary)" strokeWidth="5"/><rect x="43" y="943" width="1514" height="48" rx="25" fill={`url(#${id}-steel)`} stroke="var(--scene-secondary)" strokeWidth="5"/>{[94,1506].map(x=><g key={x} stroke="var(--scene-secondary)" fill="none"><path d={`M${x} 22q-35 55 0 103t0 86`} strokeWidth="9"/>{range(9).map(i=><path key={i} d={`M${x} 208l${i*5-20} 75`} strokeWidth="4"/>)}</g>)}</>:<circle cx="1250" cy="350" r="240" fill="var(--scene-accent)" opacity=".44"/>}
 <Mountain shift={-145} fill="var(--scene-secondary)" opacity=".18"/><Mountain shift={-65} fill="var(--scene-panel)" opacity=".45"/><Mountain fill="var(--scene-base)" opacity=".83"/>
 {range(6).map(i=><path key={i} d={`M-140 ${760+i*43}Q120 ${680+i*37} 360 ${770+i*40}T830 ${765+i*43} 1290 ${760+i*37} 1740 ${780+i*37}`} stroke="var(--scene-accent)" strokeWidth={look==='scroll'?3:5} fill="none" opacity=".35"/>)}
 {look==='storm'&&range(6).map(i=><path key={i} d={`M${i*325-70} ${130+i%2*65}q80-90 170-5t170 8q-130 100-340 15Z`} fill="var(--scene-panel)" stroke="var(--scene-secondary)" strokeWidth="4" opacity=".62"/>)}</>}
const ScenicBackdrop=React.memo(function ScenicBackdrop({look}){
 const id=useId().replace(/[:]/g,'');
 const Content=({mechanical:Mechanical,arcade:Arcade,crystal:Crystal,amber:Amber,eclipse:Paper,scroll:Paper,storm:Paper})[look];
 if(!Content)return null;
 return <g><defs>
 <linearGradient id={id+'-metal'} x2="1" y2="1"><stop stopColor="var(--scene-base)"/><stop offset=".38" stopColor="var(--scene-panel)"/><stop offset=".55" stopColor="var(--scene-secondary)"/><stop offset=".58" stopColor="var(--scene-base)"/><stop offset="1" stopColor="var(--scene-panel)"/></linearGradient>
 <linearGradient id={id+'-steel'} x2="1" y2=".12"><stop stopColor="var(--scene-base)"/><stop offset=".16" stopColor="var(--scene-secondary)"/><stop offset=".3" stopColor="var(--scene-panel)"/><stop offset=".52" stopColor="var(--scene-ink)"/><stop offset=".71" stopColor="var(--scene-secondary)"/><stop offset="1" stopColor="var(--scene-base)"/></linearGradient>
 <linearGradient id={id+'-night'} x2="0" y2="1"><stop stopColor="var(--scene-base)"/><stop offset=".5" stopColor="var(--scene-panel)"/><stop offset="1" stopColor="var(--scene-secondary)" stopOpacity=".64"/></linearGradient>
 <radialGradient id={id+'-planet'} cx=".3" cy=".2"><stop stopColor="var(--scene-secondary)"/><stop offset=".65" stopColor="var(--scene-panel)"/><stop offset="1" stopColor="var(--scene-base)"/></radialGradient>
 <linearGradient id={id+'-glass'} x2="1" y2="1"><stop stopColor="var(--scene-base)"/><stop offset=".28" stopColor="var(--scene-panel)"/><stop offset=".48" stopColor="var(--scene-secondary)" stopOpacity=".75"/><stop offset=".56" stopColor="var(--scene-ink)" stopOpacity=".75"/><stop offset=".82" stopColor="var(--scene-panel)"/><stop offset="1" stopColor="var(--scene-base)"/></linearGradient>
 <radialGradient id={id+'-paper'}><stop stopColor="var(--scene-panel)"/><stop offset=".72" stopColor="var(--scene-base)"/><stop offset="1" stopColor="var(--scene-secondary)"/></radialGradient>
 <radialGradient id={id+'-lamp'}><stop stopColor="#ffe5ab" stopOpacity=".92"/><stop offset="1" stopColor="#ffb45c" stopOpacity="0"/></radialGradient>
 <pattern id={id+'-carbon'} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h12v6H0z" fill="#000" opacity=".4"/><path d="M0 6h6v6H0z" fill="#fff" opacity=".13"/></pattern>
 <pattern id={id+'-fiber'} width="17" height="12" patternUnits="userSpaceOnUse"><path d="M0 3H10M4 9h13" stroke="var(--scene-secondary)" strokeWidth=".5" opacity=".38"/></pattern>
 </defs><Content id={id} look={look}/></g>
});
export default ScenicBackdrop;
