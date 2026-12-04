'use client';
import {memo,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {characterLabel,type MascotCharacter,type PickedDemo} from '@/lib/exerciseDemo';

const REDUCED='(prefers-reduced-motion: reduce)';
function useReducedMotion(){
 return useSyncExternalStore(
  notify=>{const m=window.matchMedia(REDUCED);m.addEventListener('change',notify);return()=>m.removeEventListener('change',notify);},
  ()=>window.matchMedia(REDUCED).matches,
  ()=>true, // server render shows the still poster; motion starts after hydration
 );
}
/** True once the element is near the viewport; animations never load for cards far down the list. */
function useNearViewport<T extends Element>(){
 const ref=useRef<T>(null),[near,setNear]=useState(false);
 useEffect(()=>{
  const el=ref.current;if(!el||near)return;
  if(typeof IntersectionObserver==='undefined'){setNear(true);return;}
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){setNear(true);io.disconnect();}},{rootMargin:'240px 0px'});
  io.observe(el);return()=>io.disconnect();
 },[near]);
 return [ref,near] as const;
}

/** Still poster with the looping animation layered on top once it has loaded. */
function DemoMedia({demo,play,large=false}:{demo:PickedDemo;play:boolean;large?:boolean}){
 const [loaded,setLoaded]=useState(false);
 const size=large?320:256;
 return <span className={`sa-demo-media ${loaded&&play?'is-playing':''}`}>
  {/* eslint-disable-next-line @next/next/no-img-element -- static pre-sized assets; next/image would re-encode the animation */}
  <img className="sa-demo-poster" src={demo.sources.poster} alt="" width={size} height={size} loading="lazy" decoding="async"/>
  {play&&<picture>
   <source srcSet={demo.sources.webp} type="image/webp"/>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img className="sa-demo-anim" src={demo.sources.gif} alt="" width={size} height={size} decoding="async" onLoad={()=>setLoaded(true)}/>
  </picture>}
 </span>;
}

type Props={demo:PickedDemo|null;exerciseName:string;preferred:MascotCharacter};

/**
 * The FitFlow mascot demonstrating an exercise. Lazy: only a small poster loads until the card is near
 * the screen; with reduced motion the poster stays still until the student asks to play it.
 */
export const ExerciseDemo=memo(function ExerciseDemo({demo,exerciseName,preferred}:Props){
 const reduced=useReducedMotion();
 const [ref,near]=useNearViewport<HTMLDivElement>();
 const dialog=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(false),[playLarge,setPlayLarge]=useState(false);
 useEffect(()=>{const d=dialog.current;if(!d)return;if(open&&!d.open)d.showModal();if(!open&&d.open)d.close();},[open]);

 if(!demo)return <div className="sa-demo missing" role="note">
  <span className="sa-demo-missing-icon" aria-hidden="true"><FitIcon name="image" size={22}/></span>
  <span>انیمیشن این حرکت هنوز آماده نیست؛ نکات مربی را دنبال کن.</span>
 </div>;

 const label=`انیمیشن آموزشی ${exerciseName}`;
 return <div className="sa-demo" ref={ref}>
  <button type="button" className="sa-demo-tile" onClick={()=>{setPlayLarge(!reduced);setOpen(true);}} aria-haspopup="dialog" aria-label={`بزرگ‌نمایی ${label}`}>
   <DemoMedia demo={demo} play={near&&!reduced}/>
   <span className="sa-demo-zoom" aria-hidden="true"><FitIcon name={reduced?'play':'search'} size={13}/></span>
  </button>
  {demo.fallback&&<small className="sa-demo-note">نسخه {characterLabel(preferred)} آماده نیست؛ {characterLabel(demo.character)} نمایش داده می‌شود.</small>}
  <dialog ref={dialog} className="sa-demo-dialog" aria-label={label} onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
   {open&&<div className="sa-demo-sheet">
    <header><h2>{exerciseName}</h2><button type="button" className="sa-icon-button" onClick={()=>setOpen(false)} aria-label="بستن"><FitIcon name="x" size={18}/></button></header>
    <div className="sa-demo-stage"><DemoMedia demo={demo} play={playLarge} large/></div>
    {reduced&&<button type="button" className="secondary small" onClick={()=>setPlayLarge(p=>!p)}><FitIcon name="play" size={14}/> {playLarge?'توقف انیمیشن':'پخش انیمیشن'}</button>}
    <p className="sa-demo-disclaimer">{demo.verified&&<span className="sa-tag mint"><FitIcon name="check" size={12}/> فرم تأییدشده</span>} این انیمیشن راهنمای تصویری است و جای راهنمایی مربی را نمی‌گیرد؛ نکات مربی را در کارت حرکت ببین.</p>
   </div>}
  </dialog>
 </div>;
});
