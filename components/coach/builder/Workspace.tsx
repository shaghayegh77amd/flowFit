'use client';
import {useEffect,useRef,useSyncExternalStore,type ReactNode} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';

/** Must match the breakpoints in app-system.css ("Program builder workspace"). */
export const WIDE_QUERY='(min-width:1280px)';
export const STEPPER_QUERY='(max-width:899px)';

export function useMediaQuery(query:string){
 return useSyncExternalStore(
  notify=>{const m=window.matchMedia(query);m.addEventListener('change',notify);return()=>m.removeEventListener('change',notify);},
  ()=>window.matchMedia(query).matches,
  ()=>false);
}

/**
 * Three regions: section navigation, the active meal/day, and the library.
 * Desktop: a fixed-height grid whose regions scroll independently.
 * Below 900px: one region at a time (`step`), scrolled by the document.
 */
export function Workspace({step,label,nav,main,library}:{step:'nav'|'items';label:string;nav:ReactNode;main:ReactNode;library:ReactNode|null}){
 const ref=useRef<HTMLDivElement>(null);
 const first=useRef(true);
 useEffect(()=>{
  if(first.current){first.current=false;return;}
  // Stepper only: start each step at its top instead of where the previous step was scrolled.
  if(window.matchMedia(STEPPER_QUERY).matches&&ref.current&&ref.current.getBoundingClientRect().top<0)ref.current.scrollIntoView({block:'start',behavior:'instant'});
 },[step]);
 return <div ref={ref} className={`pb ${library?'has-library':''}`} data-step={step} aria-label={label} role="region">
  <nav className="pb-region pb-nav" aria-label={`فهرست ${label}`}>{nav}</nav>
  <section className="pb-region pb-main" aria-live="off">{main}</section>
  {library&&<aside className="pb-region pb-library" aria-label="کتابخانه">{library}</aside>}
 </div>;
}

/** Side drawer (tablet) / full-screen sheet (phone) for the library when it has no column of its own. */
export function LibraryDrawer({open,title,onClose,children,footer}:{open:boolean;title:string;onClose:()=>void;children:ReactNode;footer?:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const d=ref.current;if(!d)return;
  if(open&&!d.open){d.showModal();d.querySelector<HTMLInputElement>('input[type="search"]')?.focus({preventScroll:true});}
  if(!open&&d.open)d.close();
 },[open]);
 return <dialog ref={ref} className="lib-dialog pb-lib-dialog" aria-labelledby="pb-lib-dialog-title" onCancel={e=>{e.preventDefault();onClose();}} onClose={()=>{if(open)onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
  {open&&<div className="lib-sheet">
   <header className="lib-sheet-head"><div><span className="sa-eyebrow">کتابخانه</span><h2 id="pb-lib-dialog-title">{title}</h2></div>
    <button type="button" className="sa-icon-button" aria-label="بستن کتابخانه" onClick={onClose}><FitIcon name="x" size={18}/></button></header>
   <div className="pb-lib-dialog-body">{children}</div>
   <footer className="lib-sheet-foot">{footer}<button type="button" onClick={onClose}>تمام</button></footer>
  </div>}
 </dialog>;
}

export function NavItem({active,onClick,badge,title,meta,dirty,done,id}:{active:boolean;onClick:()=>void;badge:ReactNode;title:string;meta:ReactNode;dirty?:boolean;done?:boolean;id?:string}){
 return <button type="button" id={id} className={`pb-nav-item ${active?'active':''}`} aria-current={active?'true':undefined} onClick={onClick}>
  <span className="pb-nav-badge" aria-hidden="true">{badge}</span>
  <span className="pb-nav-copy"><b>{title}</b><small>{meta}</small></span>
  {dirty?<span className="pb-unsaved-dot" title="تغییر ذخیره‌نشده"><span className="sr-only">تغییر ذخیره‌نشده</span></span>
   :done&&<span className="pb-done" title="ذخیره‌شده"><FitIcon name="check" size={14}/><span className="sr-only">ذخیره‌شده</span></span>}
  <FitIcon name="arrow-left" size={15}/>
 </button>;
}

/** Up/Down moves between sibling nav buttons, as in a list. */
export function onNavKey(e:React.KeyboardEvent<HTMLElement>){
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
 const items=[...e.currentTarget.querySelectorAll<HTMLButtonElement>('.pb-nav-item')];
 const i=items.indexOf(document.activeElement as HTMLButtonElement);if(i<0)return;
 e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
}
