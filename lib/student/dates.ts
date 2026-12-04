// Calendar helpers for the student app. Weeks start on Saturday (day 0), matching
// the week_start / day_of_week contract enforced by the weekly-plan RPCs.
export const WEEK_DAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'] as const;

const pad = (n:number) => String(n).padStart(2,'0');
export function isoDate(d:Date){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
/** Parses YYYY-MM-DD as a local calendar date (noon avoids DST edge cases). */
export function parseIsoDate(s:string){const [y,m,d]=s.split('-').map(Number);return new Date(y,(m??1)-1,d??1,12);}
export function addDays(s:string,days:number){const d=parseIsoDate(s);d.setDate(d.getDate()+days);return isoDate(d);}
/** 0 = Saturday … 6 = Friday. */
export function weekDayIndex(date=new Date()){return (date.getDay()+1)%7;}
export function weekStart(date=new Date()){const d=new Date(date.getFullYear(),date.getMonth(),date.getDate(),12);d.setDate(d.getDate()-weekDayIndex(d));return isoDate(d);}
export const shiftWeek=(start:string,weeks:number)=>addDays(start,weeks*7);
export const dateOfWeekDay=(start:string,day:number)=>addDays(start,day);

const fa=(s:string,opts:Intl.DateTimeFormatOptions)=>parseIsoDate(s).toLocaleDateString('fa-IR',opts);
export const shortDate=(s:string)=>fa(s,{month:'short',day:'numeric'});
export const longDate=(s:string)=>fa(s,{year:'numeric',month:'long',day:'numeric'});
export const dayOfMonth=(s:string)=>fa(s,{day:'numeric'});
export function weekRangeLabel(start:string){return `${shortDate(start)} تا ${shortDate(addDays(start,6))}`;}
export function relativeWeekLabel(start:string,today=new Date()){
 const current=weekStart(today);
 if(start===current)return 'این هفته';
 if(start===shiftWeek(current,1))return 'هفته بعد';
 if(start===shiftWeek(current,-1))return 'هفته قبل';
 return weekRangeLabel(start);
}
/** Whole days from a to b (positive when b is later). */
export function daysBetween(a:string,b:string){return Math.round((parseIsoDate(b).getTime()-parseIsoDate(a).getTime())/86400000);}
/** Formats a timestamp (ISO with time) as a Persian date. */
export const timestampDate=(s:string)=>new Date(s).toLocaleDateString('fa-IR',{year:'numeric',month:'long',day:'numeric'});
export const faNumber=(n:number,maxFraction=1)=>n.toLocaleString('fa-IR',{maximumFractionDigits:maxFraction});
