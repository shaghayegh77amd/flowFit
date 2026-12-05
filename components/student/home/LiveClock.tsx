'use client';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import {zonedNow} from '@/lib/student/time';

type Clock={nowMs:number;tz:string};
const ClockContext=createContext<Clock|null>(null);

const TICK_MS=30_000;
const STALE_AFTER_HIDDEN_MS=5*60_000;
const COOKIE='ff_tz';

/**
 * Live clock for the time-aware Home. The first render uses the server's instant so the
 * markup hydrates identically; after mount the clock follows the device and re-ticks every
 * 30 s, on focus and when the app returns from the background. A new local date (midnight,
 * or reopening after days) or a long background stay refetches the server data once.
 * The device time zone is reported in a cookie so the server computes "today" in it.
 */
export function LiveClock({initialNow,tz,today,children}:{initialNow:number;tz:string;today:string;children:ReactNode}){
 const router=useRouter();
 const [nowMs,setNowMs]=useState(initialNow);
 const refreshedFor=useRef<string|null>(null);

 useEffect(()=>{
  let hiddenAt=0;
  const refreshOnce=(key:string)=>{if(refreshedFor.current===key)return;refreshedFor.current=key;router.refresh();};
  const device=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const saved=document.cookie.split('; ').find(c=>c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length+1);
  if(device&&decodeURIComponent(saved??'')!==device){
   document.cookie=`${COOKIE}=${encodeURIComponent(device)}; path=/; max-age=31536000; samesite=lax`;
   if(device!==tz)refreshOnce(`tz-${device}`);
  }
  const tick=()=>{
   const n=Date.now();setNowMs(n);
   const date=zonedNow(n,tz).date;
   if(date!==today)refreshOnce(date);
  };
  const onVisibility=()=>{
   if(document.visibilityState==='hidden'){hiddenAt=Date.now();return;}
   tick();
   if(hiddenAt&&Date.now()-hiddenAt>STALE_AFTER_HIDDEN_MS)refreshOnce(`resume-${hiddenAt}`);
  };
  const onPageShow=(e:PageTransitionEvent)=>{if(e.persisted){tick();refreshOnce(`bfcache-${Date.now()}`);}};
  tick();
  const id=window.setInterval(tick,TICK_MS);
  document.addEventListener('visibilitychange',onVisibility);
  window.addEventListener('focus',tick);
  window.addEventListener('pageshow',onPageShow);
  return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',tick);window.removeEventListener('pageshow',onPageShow);};
 },[tz,today,router]);

 return <ClockContext.Provider value={{nowMs,tz}}>{children}</ClockContext.Provider>;
}

export function useClock(){
 const c=useContext(ClockContext);
 if(!c)throw new Error('useClock must be used inside <LiveClock>');
 return c;
}
