import type {ReactNode} from 'react';
type Name = 'home'|'food'|'dumbbell'|'calendar'|'chart'|'user'|'users'|'video'|'book'|'sparkles'|'arrow'|'arrow-left'|'check'|'plus'|'clock'|'heart'|'search'|'edit'|'layers'|'shield'|'bell'|'sun'|'target'|'play'|'upload'|'chevron'|'camera'|'image'|'alert'|'x'|'list'|'logout'|'link'|'refresh'|'scale'|'moon';
const paths:Record<Name,ReactNode> = {
 home:<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>,
 food:<path d="M4 3v7a4 4 0 0 0 4 4V3M8 14v7M13 3v18M20 3c-5 2-6 9-3 12h3V3z"/>,
 dumbbell:<path d="M3 8v8M6 6v12M18 6v12M21 8v8M6 12h12"/>,
 calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h3M8 18h3"/></>,
 chart:<path d="M4 20V11M10 20V5M16 20v-8M22 20V9"/>,
 user:<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
 users:<><circle cx="9" cy="9" r="3.5"/><path d="M2.5 21a6.5 6.5 0 0 1 13 0M16 6a3 3 0 0 1 0 6M18 15a6 6 0 0 1 4 6"/></>,
 video:<><rect x="2" y="5" width="15" height="14" rx="3"/><path d="m17 10 5-3v10l-5-3M8 9l4 3-4 3z"/></>,
 book:<path d="M12 6c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1zm0 0v15"/>,
 sparkles:<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/>,
 arrow:<path d="m19 12-7-7m7 7-7 7m7-7H5"/>,
 'arrow-left':<path d="m5 12 7-7m-7 7 7 7m-7-7h14"/>,
 check:<path d="m4 12 5 5 11-11"/>,
 plus:<path d="M12 5v14M5 12h14"/>,
 clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></>,
 heart:<path d="M20 8c0 5-8 11-8 11S4 13 4 8a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3z"/>,
 search:<><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></>,
 edit:<path d="m4 20 4.5-1 11-11-3.5-3.5-11 11L4 20zM14 6l4 4"/>,
 layers:<path d="m12 3 10 6-10 6L2 9zM2 14l10 6 10-6"/>,
 shield:<><path d="M12 2 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6z"/><path d="m8 12 3 3 5-6"/></>,
 bell:<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20a2 2 0 0 0 4 0"/>,
 sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/></>,
 target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
 play:<><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/></>,
 upload:<path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>,
 chevron:<path d="m15 18-6-6 6-6"/>,
 camera:<><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></>,
 image:<><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></>,
 alert:<><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/></>,
 x:<path d="M6 6l12 12M18 6 6 18"/>,
 list:<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>,
 logout:<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10"/>,
 link:<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>,
 refresh:<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>,
 scale:<><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 9a5 5 0 0 1 8 0l-3 3"/></>,
 moon:<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>
};
export function FitIcon({name,size=20,className=''}:{name:Name;size?:number;className?:string}){
 return <svg aria-hidden="true" focusable="false" className={`fit-icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
