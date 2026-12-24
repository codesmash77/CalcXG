import React, {useEffect,useId,useRef,useState} from 'react';
import './BrandMark.css';

// The original approved CalcXG sigil, rendered as live vector paths rather
// than an opaque image. Its favicon and theme artwork remain unmodified.
export function BrandMark(){
 const mark=useRef(null),[visible,setVisible]=useState(true);
 const gradient='calc-mark-'+useId().replace(/:/g,'');
 useEffect(()=>{
  const element=mark.current;
  if(!element||typeof IntersectionObserver!=='function')return;
  const observer=new IntersectionObserver(entries=>{
   const entry=entries.find(item=>item.target===element);
   if(entry)setVisible(entry.isIntersecting);
  },{threshold:0});
  observer.observe(element);return()=>observer.disconnect();
 },[]);
 return <svg ref={mark} className="calculator-mark" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" focusable="false" data-brand-visible={visible}>
  <defs><linearGradient id={gradient} x2=".82" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#19171e"/><stop offset="1" stopColor="#09090b"/></linearGradient></defs>
  <path fill={'url(#'+gradient+')'} stroke="#3b333b" strokeWidth="1.5" d="M11 1h42l10 10v42l-10 10H11L1 53V11Z"/>
  <path className="calc-sigil-orbit" fill="#f0ebe1" d="M41 10C26 9 13 20 13 34c0 7 3 13 8 17l5-7c-4-5-5-11-2-17 3-8 10-13 17-17Zm-12 37-5 7c11 5 23 1 30-8-8 4-17 5-25 1Z"/>
  <path className="calc-sigil-spark" fill="#dd4856" d="m47 16 6-7-2 11-7 3Z"/>
  <g className="calc-sigil-pulse" fill="#c6beb9">
   <path d="M34 32h4v5h-4z"/><path d="M42 32h4v5h-4z"/><path d="M50 32h4v5h-4z"/>
  </g>
 </svg>;
}
