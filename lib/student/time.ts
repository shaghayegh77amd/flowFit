// Time-zone aware clock helpers. Every "what time is it for the student" question goes
// through an IANA zone (the student's), never the server's zone. Pure: callers pass the
// instant (epoch ms), so tests drive a fake clock.
export const DEFAULT_TIMEZONE='Asia/Tehran';

const pad=(n:number)=>String(n).padStart(2,'0');

export function isValidTimeZone(tz:unknown):tz is string{
 if(typeof tz!=='string'||!tz||tz.length>64)return false;
 try{new Intl.DateTimeFormat('en-US',{timeZone:tz});return true;}catch{return false;}
}

const formatters=new Map<string,Intl.DateTimeFormat>();
function wallClock(ms:number,tz:string){
 let f=formatters.get(tz);
 if(!f){f=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'});formatters.set(tz,f);}
 const o:Record<string,number>={};
 for(const p of f.formatToParts(new Date(ms)))if(p.type!=='literal')o[p.type]=Number(p.value);
 return {y:o.year,m:o.month,d:o.day,h:o.hour%24,min:o.minute,s:o.second};
}

/** 0 = Saturday … 6 = Friday for a YYYY-MM-DD calendar date (zone independent). */
export function weekdayOf(date:string){const [y,m,d]=date.split('-').map(Number);return (new Date(Date.UTC(y,m-1,d)).getUTCDay()+1)%7;}

export type ZonedNow={date:string;minutes:number;weekday:number};
/** The student's local calendar date, minutes since local midnight and weekday. */
export function zonedNow(ms:number,tz:string):ZonedNow{
 const p=wallClock(ms,tz),date=`${p.y}-${pad(p.m)}-${pad(p.d)}`;
 return {date,minutes:p.h*60+p.min,weekday:weekdayOf(date)};
}

/** Offset of `tz` from UTC at instant `ms`, in ms. */
function offsetAt(ms:number,tz:string){const p=wallClock(ms,tz);return Date.UTC(p.y,p.m-1,p.d,p.h,p.min,p.s)-Math.floor(ms/1000)*1000;}

/**
 * The instant at which the wall clock in `tz` reads `date time`. Two passes handle a DST
 * change between the guess and the answer; a wall time skipped by a spring-forward gap
 * resolves to the instant just after the gap.
 */
export function zonedTimeToEpoch(date:string,time:string,tz:string){
 const [y,m,d]=date.split('-').map(Number),[hh,mm]=time.split(':').map(Number);
 const wall=Date.UTC(y,m-1,d,hh,mm);
 const first=wall-offsetAt(wall,tz),second=wall-offsetAt(first,tz);
 const reads=(ms:number)=>{const p=wallClock(ms,tz);return Date.UTC(p.y,p.m-1,p.d,p.h,p.min)===wall;};
 if(reads(first))return first;
 if(reads(second))return second;
 return Math.max(first,second); // inside a spring-forward gap

}

/** "HH:MM" or "HH:MM:SS" → "HH:MM"; anything else → null. */
export function normalizeTime(value:unknown){
 if(typeof value!=='string')return null;
 const m=/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(value.trim());
 return m?`${m[1]}:${m[2]}`:null;
}
export const timeToMinutes=(t:string)=>{const [h,m]=t.split(':').map(Number);return h*60+m;};
export const minutesToTime=(n:number)=>{const v=((Math.round(n)%1440)+1440)%1440;return `${pad(Math.floor(v/60))}:${pad(v%60)}`;};

const FA_DIGITS='۰۱۲۳۴۵۶۷۸۹';
export const faDigits=(s:string)=>s.replace(/\d/g,d=>FA_DIGITS[Number(d)]);
/** "09:00" → "۹:۰۰". */
export function clockLabel(time:string){const [h,m]=time.split(':');return faDigits(`${Number(h)}:${m}`);}

/** Human Persian duration for a positive number of minutes: "۴۵ دقیقه", "۲ ساعت و ۱۵ دقیقه". */
export function durationLabel(minutes:number){
 const total=Math.max(0,Math.round(minutes));
 if(total<1)return 'کمتر از یک دقیقه';
 if(total<60)return `${faDigits(String(total))} دقیقه`;
 const h=Math.floor(total/60),m=total%60;
 if(h>=24){const days=Math.round(h/24);return `${faDigits(String(days))} روز`;}
 return m?`${faDigits(String(h))} ساعت و ${faDigits(String(m))} دقیقه`:`${faDigits(String(h))} ساعت`;
}

/** Greeting by local hour. */
export function greetingFor(minutes:number){
 const h=Math.floor(minutes/60);
 return h>=4&&h<12?'صبح بخیر':h>=12&&h<16?'ظهر بخیر':h>=16&&h<20?'عصر بخیر':'شب بخیر';
}
