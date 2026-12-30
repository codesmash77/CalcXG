import React, {useEffect,useId,useRef,useState} from 'react';
import './BrandMark.css';

// One original XG monogram, thirteen materials. Geometry never changes with
// theme or animation. The static favicon uses these same four silhouettes.
export const XG_PATHS=Object.freeze({upper:'M10 14H21L32 26L26 33Z',lower:'M29 35L40 47H29L24 40Z',cross:'M7 52 38 13H50L18 52Z',g:'M45 20H61L56 26H46L35 39L40 45H49L53 39H46L50 34H62L54 51H38L28 40Z'});
export function BrandMark(){
 const mark=useRef(null),[visible,setVisible]=useState(true);
 const id='calc-xg-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
 const plate=id+'-plate',metal=id+'-metal',gmetal=id+'-g';
 useEffect(()=>{
  const element=mark.current;
  if(!element||typeof IntersectionObserver!=='function')return;
  const observer=new IntersectionObserver(entries=>{
   const entry=entries.find(item=>item.target===element);
   if(entry)setVisible(entry.isIntersecting);
  },{threshold:0});
  observer.observe(element);return()=>observer.disconnect();
 },[]);
 return <svg ref={mark} className="calculator-mark" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" focusable="false" data-brand-visible={visible} data-mark-system="xg-thirteen">
  <defs>
   <linearGradient id={plate} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="var(--mark-plate,#211c29)"/><stop offset="1" stopColor="#09090b"/></linearGradient>
   <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="var(--mark-sheen,#fff8ef)"/><stop offset=".44" stopColor="var(--mark-mid,#a7afb9)"/><stop offset=".5" stopColor="var(--mark-sheen,#fff8ef)"/><stop offset="1" stopColor="var(--mark-edge,#e53e50)"/></linearGradient>
   <linearGradient id={gmetal} x1="0" y1="1" x2="1" y2="0" gradientUnits="objectBoundingBox"><stop stopColor="var(--mark-edge,#e53e50)"/><stop offset=".55" stopColor="var(--mark-mid,#a7afb9)"/><stop offset="1" stopColor="var(--mark-sheen,#fff8ef)"/></linearGradient>
  </defs>
  <path className="calc-xg-plate" fill={'url(#'+plate+')'} stroke="var(--mark-edge,#e53e50)" strokeWidth="1.15" d="M11 1h42l10 10v42l-10 10H11L1 53V11Z"/>
  <g className="calc-xg-silhouette" stroke="var(--mark-sheen,#fff8ef)" strokeWidth=".42" strokeLinejoin="round">
   <path data-xg-part="upper" d={XG_PATHS.upper} fill={'url(#'+metal+')'}/>
   <path data-xg-part="lower" d={XG_PATHS.lower} fill={'url(#'+metal+')'}/>
   <path data-xg-part="g" d={XG_PATHS.g} fill={'url(#'+gmetal+')'}/>
   <path data-xg-part="cross" d={XG_PATHS.cross} fill={'url(#'+metal+')'}/>
  </g>
  <g className="calc-xg-glint" fill="none" stroke="var(--mark-sheen,#fff8ef)" strokeWidth="1.05" strokeLinecap="round"><path d="M11 49 40 14H46"/><path d="M45 21 58 21"/><path d="M40 49H53"/></g>
  <path className="calc-xg-edge-flare" d="M8 53 18 53 31 37 17 49Z" fill="var(--mark-edge,#e53e50)"/>
 </svg>;
}
