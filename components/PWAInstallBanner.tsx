'use client';
import {useEffect,useState} from 'react';

type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};

/** The service worker caches only static public artwork and an offline help page.
 * Authenticated pages, API responses and health information are never cached.
 */
export function PWAInstallBanner(){
 const [canInstall,setCanInstall]=useState<InstallEvent|null>(null);
 const [mobile,setMobile]=useState(false);
 const [ios,setIos]=useState(false);
 const [open,setOpen]=useState(false);
 const [dismissed,setDismissed]=useState(true);
 useEffect(()=>{
  const mobileDevice=window.matchMedia('(max-width: 720px)').matches;
  const iosDevice=/iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone=window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator&{standalone?:boolean}).standalone===true;
  setMobile(mobileDevice);setIos(iosDevice);
  setDismissed(standalone || sessionStorage.getItem('fitflow-pwa-banner-dismissed')==='yes');
  if('serviceWorker' in navigator && window.location.protocol==='https:'){
   navigator.serviceWorker.register('/sw.js').catch(()=>{/* Installation remains optional. */});
  }
  const onInstall=(e:Event)=>{e.preventDefault();setCanInstall(e as InstallEvent);};
  window.addEventListener('beforeinstallprompt',onInstall);
  const onInstalled=()=>setDismissed(true);
  window.addEventListener('appinstalled',onInstalled);
  return()=>{window.removeEventListener('beforeinstallprompt',onInstall);window.removeEventListener('appinstalled',onInstalled)};
 },[]);
 if(!mobile||dismissed)return null;
 return <aside className="pwa-install-banner" aria-label="نصب فیت‌فلو روی گوشی">
  <div className="pwa-install-symbol" aria-hidden="true">✦</div>
  <div className="pwa-install-content"><b>FitFlow روی گوشی تو</b><span>از صفحه اصلی گوشی سریع‌تر وارد برنامه شو.</span>
  {open&&<p>{ios?'در Safari روی دکمه اشتراک‌گذاری بزن و گزینه Add to Home Screen را انتخاب کن.':'در منوی مرورگر گزینه Install app یا Add to Home Screen را انتخاب کن.'}</p>}</div>
  {canInstall?<button className="button small" onClick={async()=>{await canInstall.prompt();const result=await canInstall.userChoice;if(result.outcome==='accepted')setDismissed(true);setCanInstall(null)}}>نصب</button>:<button className="button secondary small" onClick={()=>setOpen(v=>!v)}>{open?'بستن راهنما':'روش نصب'}</button>}
  <button className="pwa-install-dismiss" aria-label="بستن پیشنهاد نصب" onClick={()=>{sessionStorage.setItem('fitflow-pwa-banner-dismissed','yes');setDismissed(true)}}>×</button>
 </aside>;
}
