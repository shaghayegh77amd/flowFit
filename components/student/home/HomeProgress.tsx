import Link from 'next/link';
import {FitIcon} from '@/components/ui/FitIcon';
import {faNumber} from '@/lib/student/dates';
import type {programJourney} from '@/lib/student/progress';

/**
 * Adherence: sessions actually completed this week (every exercise marked done) against the
 * sessions planned. A scheduled session alone never counts. Drawn as a ring.
 */
export function WeeklyRing({done,target,scheduled}:{done:number;target:number;scheduled:boolean}){
 const R=30,C=2*Math.PI*R,ratio=target?Math.min(1,done/target):0;
 return <section className="hm-ring-card sa-card" aria-labelledby="hm-ring-title">
  <span className="hm-label" id="hm-ring-title">تمرین این هفته</span>
  <div className="hm-ring-row">
   <svg className="hm-ring" viewBox="0 0 76 76" width={72} height={72} role="img" aria-label={`${faNumber(done)} از ${faNumber(target)} جلسه این هفته کامل شده`}>
    <circle cx="38" cy="38" r={R} className="hm-ring-track"/>
    <circle cx="38" cy="38" r={R} className="hm-ring-value" strokeDasharray={C} strokeDashoffset={C*(1-ratio)} style={{['--hm-ring-c' as string]:C}} transform="rotate(-90 38 38)"/>
    <text x="38" y="44" textAnchor="middle" className="hm-ring-text">{faNumber(done)}<tspan className="hm-ring-of">/{faNumber(target)}</tspan></text>
   </svg>
   <p><b>جلسه کامل</b><small>{scheduled?'از زمان‌بندی این هفته':'از جلسه‌های برنامه'}</small></p>
  </div>
 </section>;
}

type Journey=ReturnType<typeof programJourney>;
const MAX_SEGMENTS=12;

/**
 * Elapsed program time from the coach's start / end dates — not adherence. Drawn as a
 * segmented week track so it reads differently from the completion ring.
 */
export function JourneyCard({journey,title}:{journey:Journey;title:string}){
 const head=<span className="hm-label" id="hm-journey-title">مسیر برنامه</span>;
 if(journey.state==='undated')return <section className="hm-journey sa-card" aria-labelledby="hm-journey-title">{head}<p className="hm-journey-main">{title}</p><small className="sa-muted-small">مربی تاریخ شروع و پایان دوره رو مشخص نکرده.</small></section>;
 const total=journey.totalWeeks,current=journey.state==='active'?journey.week:journey.state==='ended'?total+1:0;
 const segments=total<=MAX_SEGMENTS;
 const main=journey.state==='active'?<>هفته <b>{faNumber(journey.week)}</b> از {faNumber(total)}</>:journey.state==='upcoming'?<>شروع تا <b>{faNumber(journey.startsIn)}</b> روز دیگه</>:<>دوره {faNumber(total)} هفته‌ای تمام شد</>;
 const hint=journey.state==='active'?(journey.daysLeft===0?'امروز آخرین روز دوره‌ست':`${faNumber(journey.daysLeft)} روز تا پایان دوره`):journey.state==='upcoming'?`${faNumber(total)} هفته`:'برای دوره بعد با مربی هماهنگ کن';
 const pct=journey.state==='active'?Math.round(journey.dayOf/journey.totalDays*100):journey.state==='ended'?100:0;
 return <section className="hm-journey sa-card" aria-labelledby="hm-journey-title">{head}
  <p className="hm-journey-main">{main}</p>
  {segments?<ol className="hm-weeks" aria-hidden="true">{Array.from({length:total},(_,i)=><li key={i} className={i+1<current?'past':i+1===current?'now':''}/>)}</ol>
   :<span className="hm-track journey" aria-hidden="true"><span style={{width:`${pct}%`}}/></span>}
  <small className="sa-muted-small">{hint}</small>
 </section>;
}

export function ProgressHeader(){
 return <div className="sa-section-title"><h2>پیشرفت تو</h2><Link href="/student/progress" className="sa-text-link">جزئیات <FitIcon name="arrow-left" size={14}/></Link></div>;
}
