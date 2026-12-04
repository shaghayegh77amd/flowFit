'use client';
import {useEffect} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';

/**
 * Fixed feedback for actions whose result would otherwise render out of view
 * (long editors). Success clears itself; errors stay until dismissed or replaced.
 * Callers only show success after the backend call has returned without error.
 */
export function Toast({error,message,onDismiss}:{error:string;message:string;onDismiss:()=>void}){
 useEffect(()=>{
  if(!message||error)return;
  const t=setTimeout(onDismiss,4500);return()=>clearTimeout(t);
 },[message,error,onDismiss]);
 const text=error||message;
 return <div className="ff-toast-region" aria-live={error?'assertive':'polite'} role={error?'alert':'status'}>
  {text&&<div className={`ff-toast ${error?'error':'success'}`}><FitIcon name={error?'alert':'check'} size={18}/><span>{text}</span>
   <button type="button" className="ff-toast-close" aria-label="بستن پیام" onClick={onDismiss}><FitIcon name="x" size={16}/></button></div>}
 </div>;
}
