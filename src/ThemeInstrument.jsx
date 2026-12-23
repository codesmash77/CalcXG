import React,{useState,useEffect} from 'react';
import {themePlate} from './themes';
import ScenicBackdrop from './ScenicBackdrop';

// Decorative original diagrams drawn from the approved A–M concepts.
// These are artwork, never fabricated readings, and have no interactive controls.
const circle=(n,r,cx=160,cy=102)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return [cx+r*Math.cos(a),cy+r*Math.sin(a)]});
function Ticks({cx=160,cy=102,r=75,count=36}){
 return <g>{circle(count,r,cx,cy).map(([x,y],i)=><path key={i} d={`M${x} ${y}L${cx+(x-cx)*(i%3===0?.87:.95)} ${cy+(y-cy)*(i%3===0?.87:.95)}`} stroke="currentColor" strokeWidth={i%3===0?2:1}/>)}</g>;
}
function Ring({r=80,secondary=false}){return <circle cx="160" cy="102" r={r} className={secondary?'instrument-secondary':''} stroke="currentColor" fill="none"/>}
function Radar(){return <>
 <g opacity=".4"><path d="M52 102h216M160 12v180" stroke="currentColor"/><Ring r={96}/><Ring r={45}/><Ring r={68}/></g>
 <g className="instrument-rotate scene-motion"><Ticks r={86}/><path d="M160 102V22A80 80 0 0 1 230 63Z" fill="currentColor" opacity=".23"/><path d="M160 102l70-39" stroke="currentColor" strokeWidth="2"/><circle cx="197" cy="70" r="4" fill="currentColor"/></g>
 <Ring r={91} secondary/><text x="160" y="108" textAnchor="middle" fill="currentColor" className="instrument-mark">XG</text>
 </>}
function TransitDial(){return <>
 <g opacity=".42"><Ring r={91}/><Ring r={69}/><path d="M53 102h214M160 12v180" stroke="currentColor" strokeDasharray="5 8"/></g>
 <g className="instrument-rotate scene-motion"><Ticks r={91} count={40}/><Ring r={86} secondary/><circle cx="160" cy="16" r="4.5" fill="currentColor"/></g>
 <g stroke="var(--look-secondary)" fill="none"><path d="M150 117L79 198M170 117l71 81M144 122l-46 76m78-76 47 76" strokeWidth="2"/>
 {[126,136,149,166,189].map((y,i)=><path key={i} d={`M${150-(y-117)*.68} ${y}H${170+(y-117)*.68}`} opacity=".75"/>)}</g>
 <g className="instrument-float scene-motion"><path d="M144 74L176 74 183 84V116L175 124H145L137 116V84Z" fill="var(--look-read)" stroke="var(--look-secondary)" strokeWidth="3"/><path d="M145 82h30v19h-30z" fill="currentColor" opacity=".72"/><path d="M145 113h7m16 0h7" stroke="var(--look-secondary)" strokeWidth="4" strokeLinecap="round"/><path d="M141 128l-7 9m45-9 7 9" stroke="currentColor"/></g>
 </>}
function Street(){return <g transform="translate(160 102)"><g className="instrument-float scene-motion">
 <path d="M-76-63H70L88 52-69 66Z" fill="#ecd44b" stroke="#151918" strokeWidth="3"/>
 <path d="M-80-63H70L88 52-69 66Z" fill="none" stroke="var(--look-secondary)" strokeWidth="1" transform="translate(7 -4)"/>
 <text x="3" y="22" textAnchor="middle" fill="#151918" className="instrument-street-mark">XG</text>
 <path d="M-60-41h26m68 78h24" stroke="#151918" strokeWidth="3"/>
 </g></g>}
function Turbine(){return <>
 <g className="instrument-rotate scene-motion"><Ring r={90}/><Ticks r={85}/><Ring r={68} secondary/>
 {circle(12,64).map(([x,y],i)=><path key={i} d={`M160 102L${x} ${y}q22 15 8 30Z`} fill="var(--look-key)" stroke="currentColor" strokeWidth="1.8"/>)}</g>
 <g className="instrument-reverse scene-motion"><Ring r={49} secondary/><Ticks r={47} count={20}/></g><circle cx="160" cy="102" r="30" fill="var(--look-read)" stroke="currentColor" strokeWidth="3"/>
 <text x="160" y="108" textAnchor="middle" fill="currentColor" className="instrument-mark">XG</text>
 </>}
function Crystal(){return <><g opacity=".45"><path d="M12 163L160 56 308 163M12 131L160 24 308 131M52 197L160 119 268 197" stroke="currentColor" fill="none"/>
 <ellipse cx="160" cy="169" rx="105" ry="24" stroke="currentColor" fill="none"/></g>
 <g className="instrument-float scene-motion"><path d="M160 12L228 98 160 186 92 98Z" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="2"/>
 <path d="M160 12L160 186M92 98L228 98M160 12L134 98 160 186 186 98 160 12" stroke="currentColor" fill="none"/>
 <path d="M160 12L228 98 160 98Z" fill="currentColor" fillOpacity=".2"/></g></>}
function Signal(){return <>
 <rect x="12" y="10" width="296" height="74" rx="7" fill="var(--look-read)" fillOpacity=".79" stroke="currentColor"/>
 <g opacity=".25">{Array.from({length:15},(_,i)=><path key={i} d={`M${22+i*20} 16v62`} stroke="currentColor"/>)}{Array.from({length:4},(_,i)=><path key={i} d={`M18 ${23+i*16}h284`} stroke="currentColor"/>)}</g>
 <path className="instrument-signal scene-motion" d="M20 51Q35 5 50 51T80 51 110 51 140 51 170 51 200 51 230 51 260 51 290 51" stroke="currentColor" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="18 3"/>
 <rect x="12" y="95" width="142" height="98" rx="9" fill="var(--look-read)" fillOpacity=".79" stroke="currentColor"/>
 <path d="M29 158A54 54 0 0 1 137 158" fill="none" stroke="currentColor" strokeWidth="3"/>
 {Array.from({length:13},(_,i)=>{let a=Math.PI+i*Math.PI/12;return <path key={i} d={`M${83+52*Math.cos(a)} ${158+52*Math.sin(a)}L${83+45*Math.cos(a)} ${158+45*Math.sin(a)}`} stroke="currentColor"/>})}
 <g className="instrument-needle scene-motion"><path d="M83 158L118 125" stroke="currentColor" strokeWidth="3"/><circle cx="83" cy="158" r="5" fill="currentColor"/></g>
 <rect x="167" y="95" width="141" height="98" rx="9" fill="var(--look-read)" fillOpacity=".79" stroke="currentColor"/>
 <g transform="translate(238 144)"><circle r="40" fill="none" stroke="currentColor"/><circle r="29" fill="none" stroke="currentColor" opacity=".6"/><g className="instrument-rotate scene-motion"><path d="M0 0V-38A38 38 0 0 1 33-19Z" fill="currentColor" opacity=".3"/><path d="M0 0L33-19" stroke="currentColor" strokeWidth="2"/></g><path d="M-32 0H32M0-32V32" stroke="currentColor" opacity=".45"/></g>
 </>}
function Spell(){return <>
 <g className="instrument-rotate scene-motion"><Ring r={91} secondary/><Ticks r={86} count={42}/><polygon points={circle(6,78).map(p=>p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2"/></g>
 <g className="instrument-reverse scene-motion"><Ring r={60}/><polygon points={circle(3,53).map(p=>p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.5"/><Ticks r={44} count={24}/></g>
 <g className="instrument-float scene-motion"><path d="M160 50L190 100 160 152 130 100Z" fill="currentColor" fillOpacity=".35" stroke="var(--look-secondary)" strokeWidth="2"/><path d="M160 50v102m-30-52h60" stroke="var(--look-secondary)" fill="none"/></g></>}
function Domain(){return <>
 <g className="instrument-float scene-motion"><path d="M160 102C118 25 42 26 39 94C36 162 116 171 160 102S281 25 281 94C281 164 208 177 160 102Z" fill="none" stroke="currentColor" strokeWidth="12" opacity=".22"/>
 <path d="M160 102C118 25 42 26 39 94C36 162 116 171 160 102S281 25 281 94C281 164 208 177 160 102Z" fill="none" stroke="currentColor" strokeWidth="2.5"/>
 <path d="M160 102C204 26 281 28 281 94C281 163 210 173 160 102" fill="none" stroke="var(--look-secondary)" strokeWidth="7" strokeOpacity=".65"/>
 </g><g className="instrument-rotate scene-motion"><Ring r={92} secondary/><Ticks r={90} count={36}/></g><circle cx="160" cy="102" r="13" fill="currentColor" opacity=".8"/></>}
function Orbit(){return <><g opacity=".35">{Array.from({length:9},(_,i)=><path key={i} d={`M${i*40} 204L160 118`} stroke="currentColor"/>)}{[140,155,175,198].map(y=><path key={y} d={`M0 ${y}H320`} stroke="currentColor"/>)}</g>
 <circle cx="160" cy="91" r="54" fill="var(--look-secondary)" opacity=".36"/><g className="instrument-rotate scene-motion"><ellipse cx="160" cy="91" rx="103" ry="24" transform="rotate(-18 160 91)" stroke="currentColor" strokeWidth="4" fill="none"/><Ring r={82} secondary/></g>
 <path d="M22 112h35l18-11h23m125-1h32l24 12h20" stroke="currentColor" fill="none"/></>}
function Ember(){return <><g className="instrument-wind scene-motion" fill="none" stroke="currentColor" strokeWidth="2"><path d="M0 169Q35 144 72 163T150 157 225 167 320 149M0 189Q50 153 85 184T175 173 265 189 320 166"/><path d="M12 138Q65 98 110 140T210 130 310 122" opacity=".5"/></g><g className="instrument-float scene-motion"><circle cx="160" cy="75" r="43" fill="currentColor" opacity=".25"/><path d="M152 110Q120 84 155 22Q151 63 176 57Q203 95 167 112Z" fill="currentColor" opacity=".74"/><path d="M159 106Q145 86 167 73Q181 96 159 106Z" fill="var(--look-read)"/></g></>}
function Eclipse(){return <>
 <circle cx="160" cy="102" r="79" fill="currentColor" opacity=".45"/><circle cx="172" cy="96" r="73" fill="var(--look-read)"/>
 <g className="instrument-rotate scene-motion"><Ring r={89}/><Ticks r={94} count={28}/></g>
 <g className="instrument-slash scene-motion"><path d="M56 159L265 47 75 151 240 62" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M77 169L253 63" stroke="var(--look-secondary)" strokeWidth="2"/></g></>}
function Storm(){return <>
 <circle cx="160" cy="91" r="65" fill="currentColor" opacity=".45"/><g className="instrument-rotate scene-motion"><Ring r={84}/><Ring r={94} secondary/></g>
 <g className="instrument-wind scene-motion" stroke="currentColor" strokeWidth="1.8" fill="var(--look-read)"><path d="M15 136Q29 116 50 127Q78 88 112 127Q141 100 171 127Q201 104 230 135Q267 123 305 147V178H15Z"/><path d="M-5 173Q24 147 54 166Q80 137 110 164Q135 151 159 178Q202 143 226 172Q263 144 318 176V204H-5Z"/></g></>}
function Iris(){return <>
 <g className="instrument-rotate scene-motion"><Ring r={94}/><Ticks r={89} count={48}/><Ring r={70}/>{[0,120,240].map(a=><path key={a} transform={`rotate(${a} 160 102)`} d="M160 28Q219 29 218 87Q197 61 160 51Q141 44 160 28Z" fill="currentColor" opacity=".85"/>)}</g>
 <g className="instrument-reverse scene-motion"><Ring r={49} secondary/><Ticks r={45} count={24}/></g><circle cx="160" cy="102" r="25" fill="currentColor" opacity=".8"/><circle cx="160" cy="102" r="12" fill="var(--look-read)"/></>}
const art={transit:[TransitDial,'Transit dial'],arcade:[Orbit,'Virtual orbit'],scroll:[Ember,'Ember seal'],tactical:[Radar,'Radar'],street:[Street,'Street display'],mechanical:[Turbine,'Mechanical core'],crystal:[Crystal,'Crystal array'],amber:[Signal,'Analog signal'],runeglass:[Spell,'Aether seal'],infinity:[Domain,'Spatial domain'],eclipse:[Eclipse,'Eclipse'],storm:[Storm,'Blood moon'],iris:[Iris,'Ocular matrix']};
export const ThemeInstrument=React.memo(function ThemeInstrument({look,tone}){
 const entry=art[look];if(!entry)return null;
 const [Art,label]=entry;
 const plate=themePlate(look,tone),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{if(!failed)return;const retry=()=>setFailed(false);window.addEventListener('online',retry,{once:true});return()=>window.removeEventListener('online',retry);},[failed]);
 return <figure className="theme-instrument" aria-hidden="true"><figcaption><span>{label}</span><span>ART / {look.toUpperCase()}</span></figcaption>{plate&&!failed&&<img className="instrument-art scene-motion" src={plate} alt="" decoding="async" data-ready={ready} onLoad={e=>{const image=e.currentTarget;if(typeof image.decode==='function')image.decode().catch(()=>{}).then(()=>{if(image.isConnected)setReady(true)});else setReady(true)}} onError={()=>{setReady(false);setFailed(true)}}/>}{!ready&&<svg className="instrument-scenic-fallback" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false"><ScenicBackdrop look={look}/></svg>}<svg viewBox="0 0 320 204" focusable="false"><Art/></svg></figure>
});
