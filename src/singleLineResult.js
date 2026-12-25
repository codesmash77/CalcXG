import {useLayoutEffect,useState} from 'react';

// Presentation only. The value is never truncated, reformatted, rounded or parsed.
export function resultSizeTier(value){
 const length=Array.from(value).length;
 return length<=8?'short':length<=13?'medium':length<=22?'long':'wide';
}

export function useSingleLineResult(viewport,value,enabled=true){
 const [overflow,setOverflow]=useState(false);
 useLayoutEffect(()=>{
  const element=viewport.current;
  if(!enabled||!element){setOverflow(false);return;}
  let alive=true;
  // Show the leading significant digits for a newly computed value. Resizing
  // or loading a font should not reset a reader's horizontal position.
  element.scrollLeft=0;
  const measure=()=>{
   if(!alive)return;
   setOverflow(element.clientWidth>0&&element.scrollWidth>element.clientWidth+1);
  };
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(element);
  if(element.firstElementChild)observer?.observe(element.firstElementChild);
  window.addEventListener('resize',measure,{passive:true});
  const fonts=document.fonts;
  fonts?.addEventListener?.('loadingdone',measure);
  fonts?.ready?.then(measure,()=>{});
  measure();
  return()=>{
   alive=false;observer?.disconnect();window.removeEventListener('resize',measure);
   fonts?.removeEventListener?.('loadingdone',measure);
  };
 },[viewport,value,enabled]);
 return overflow;
}

// Arrow/Home/End navigate a focused overflowing result without changing the
// calculation. All other calculator shortcuts still use the original handler.
export function scrollResultKeys(event){
 if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.target!==event.currentTarget)return;
 const el=event.currentTarget,max=Math.max(0,el.scrollWidth-el.clientWidth);
 if(max<=1)return;
 const step=Math.max(40,Math.round(el.clientWidth*.7));
 let next;
 if(event.key==='ArrowLeft')next=el.scrollLeft-step;
 else if(event.key==='ArrowRight')next=el.scrollLeft+step;
 else if(event.key==='Home')next=0;
 else if(event.key==='End')next=max;
 else return;
 event.preventDefault();el.scrollLeft=Math.min(max,Math.max(0,next));
}
