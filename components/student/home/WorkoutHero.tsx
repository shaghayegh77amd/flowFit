'use client';
import Link from 'next/link';
import type {ReactNode} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {WEEK_DAYS,faNumber,shortDate} from '@/lib/student/dates';
import {computeHero,daysUntil,type CompletionLog,type ExerciseRef,type Occurrence} from '@/lib/student/schedule';
import {clockLabel,durationLabel,zonedNow} from '@/lib/student/time';
import {useClock} from './LiveClock';

type Props={
 sessions:number[];exercises:ExerciseRef[];logs:CompletionLog[];occurrences:Occurrence[];weekStart:string;
 titles:Record<number,string>;summaries:Record<number,string>;hasSchedule:boolean;scheduleAvailable:boolean;mascotSrc:string;
 /** Smaller presentation when no workout is relevant right now (the meal card leads instead). */
 compact?:boolean;
};
type Tone='calm'|'soon'|'due'|'done';

const sessionHref=(s:number)=>`/student/workouts/day/${s}`;
const SCHEDULE_HREF='/student/workouts/schedule';

/**
 * The single primary card of the Home. Its state follows the live clock in the student's
 * zone (see lib/student/schedule.ts computeHero). Only one primary action is shown.
 */
export function WorkoutHero(p:Props){
 const {nowMs,tz}=useClock();
 const today=zonedNow(nowMs,tz).date;
 const state=computeHero({nowMs,tz,occurrences:p.occurrences,sessions:p.sessions,exercises:p.exercises,logs:p.logs,weekStart:p.weekStart});
 const title=(s:number)=>p.titles[s]??`جلسه ${faNumber(s+1)}`;
 const when=(o:Occurrence)=>{const d=daysUntil(today,o);const day=d===0?'امروز':d===1?'فردا':`${WEEK_DAYS[o.dayOfWeek]}${d>6?` ${shortDate(o.date)}`:''}`;return o.time?`${day} · ساعت ${clockLabel(o.time)}`:day;};
 const nextLine=(o:Occurrence|null)=>o?<p className="hm-hero-next"><FitIcon name="calendar" size={15}/> جلسه بعدی: <b>{title(o.session)}</b> · {when(o)}</p>:null;
 const scheduleLink=p.scheduleAvailable&&<Link className="hm-hero-link" href={SCHEDULE_HREF}><FitIcon name="clock" size={15}/> {p.hasSchedule?'زمان‌بندی تمرین':'تعیین زمان تمرین'}</Link>;

 let tone:Tone='calm',kicker:ReactNode,heading:ReactNode,meta:ReactNode=null,extra:ReactNode=null,primary:ReactNode=null,secondary:ReactNode=null,mascot=false;
 switch(state.kind){
  case 'no-sessions':
   kicker=<><FitIcon name="dumbbell" size={15}/> برنامه تمرینی</>;heading='هنوز جلسه تمرینی منتشر نشده';
   meta='وقتی مربی جلسه‌ها رو منتشر کنه، تمرین بعدی‌ات همین‌جا نمایش داده می‌شه.';break;
  case 'today':{
   const o=state.occurrence;heading=title(o.session);meta=p.summaries[o.session];
   const at=o.time?` · ساعت ${clockLabel(o.time)}`:'';
   if(state.phase==='later'){
    kicker=<><FitIcon name="clock" size={15}/> تمرین امروز{at}</>;
    if(state.minutesUntil!==null&&state.minutesUntil<=12*60)extra=<p className="hm-countdown"><span>{durationLabel(state.minutesUntil)}</span> دیگه</p>;
    secondary=<Link className="button secondary hm-hero-cta" href={sessionHref(o.session)}>جزئیات جلسه <FitIcon name="arrow-left" size={16}/></Link>;
   }else if(state.phase==='soon'){
    tone='soon';kicker=<><FitIcon name="bell" size={15}/> تمرین نزدیکه{at}</>;
    extra=<p className="hm-countdown strong"><span>{durationLabel(state.minutesUntil!)}</span> تا شروع</p>;
    primary=<Link className="button hm-hero-cta" href={sessionHref(o.session)}>مرور حرکات جلسه <FitIcon name="arrow-left" size={16}/></Link>;
   }else if(state.phase==='due'||state.phase==='anytime'){
    tone='due';mascot=true;kicker=<><FitIcon name="sparkles" size={15}/> {state.phase==='due'?'وقت تمرینه':'تمرین امروز'}{at}</>;
    primary=<Link className="button hm-hero-start" href={sessionHref(o.session)}><FitIcon name="play" size={18}/> شروع تمرین</Link>;
   }else{
    kicker=<><FitIcon name="clock" size={15}/> تمرین امروز{at}</>;
    extra=<p className="hm-hero-note">ساعتش گذشته، ولی هنوز می‌تونی امروز انجامش بدی.</p>;
    primary=<Link className="button hm-hero-cta" href={sessionHref(o.session)}><FitIcon name="play" size={16}/> شروع تمرین</Link>;
   }
   secondary=secondary??(o.time?null:scheduleLink);
   break;}
  case 'in-progress':{
   const o=state.occurrence,{done,total}=state.progress;tone='due';mascot=true;
   kicker=<><FitIcon name="dumbbell" size={15}/> در حال انجام</>;heading=title(o.session);
   extra=<div className="hm-hero-progress" aria-label={`${faNumber(done)} از ${faNumber(total)} حرکت انجام شده`}><span><b>{faNumber(done)}</b> از {faNumber(total)} حرکت</span><span className="hm-track"><span style={{width:`${Math.round(done/Math.max(1,total)*100)}%`}}/></span></div>;
   primary=<Link className="button hm-hero-start" href={sessionHref(o.session)}><FitIcon name="play" size={18}/> ادامه تمرین</Link>;
   break;}
  case 'done':
   tone='done';kicker=<><FitIcon name="check" size={15}/> {state.completedOn===today?'تمرین امروز انجام شد':'این جلسه رو این هفته انجام دادی'}</>;
   heading=title(state.session);meta=state.completedOn===today?'همه حرکت‌ها ثبت شدن. خسته نباشی!':`ثبت‌شده در ${shortDate(state.completedOn)}`;
   extra=nextLine(state.next);
   secondary=<Link className="hm-hero-link" href={sessionHref(state.session)}><FitIcon name="list" size={15}/> مشاهده ثبت‌ها</Link>;
   break;
  case 'rest':
   kicker=<><FitIcon name="moon" size={15}/> امروز تمرینی نداری</>;
   if(state.next){heading=<>جلسه بعدی: {title(state.next.session)}</>;meta=<>{when(state.next)} · {p.summaries[state.next.session]}</>;
    secondary=<Link className="button secondary hm-hero-cta" href={sessionHref(state.next.session)}>جزئیات جلسه <FitIcon name="arrow-left" size={16}/></Link>;}
   else{heading='در دو هفته آینده تمرینی زمان‌بندی نشده';meta='همه جلسه‌ها از برنامه تمرینی در دسترس‌اند.';
    secondary=<Link className="button secondary hm-hero-cta" href="/student/workouts">برنامه تمرینی <FitIcon name="arrow-left" size={16}/></Link>;}
   break;
  case 'unscheduled':
   if(state.allDoneThisWeek){tone='done';kicker=<><FitIcon name="check" size={15}/> این هفته</>;heading='همه جلسه‌های این هفته انجام شد';meta='آفرین! جلسه‌ها از برنامه تمرینی همیشه در دسترس‌اند.';break;}
   kicker=<><FitIcon name="dumbbell" size={15}/> جلسه پیشنهادی بعدی</>;heading=title(state.session!);meta=p.summaries[state.session!];
   extra=p.scheduleAvailable?<p className="hm-hero-note">زمان تمرینت رو مشخص کن تا خانه به‌موقع یادت بیاره.</p>:null;
   secondary=<Link className="button secondary hm-hero-cta" href={sessionHref(state.session!)}>مشاهده جلسه <FitIcon name="arrow-left" size={16}/></Link>;
   break;
 }
 const showScheduleLink=scheduleLink&&state.kind!=='no-sessions'&&secondary!==scheduleLink;

 return <section className={`hm-hero hm-hero--${tone}${p.compact?' hm-hero--compact':''}`} aria-labelledby="hm-hero-title">
  <div className="hm-hero-body">
   <span className="hm-hero-kicker">{kicker}</span>
   <h2 id="hm-hero-title">{heading}</h2>
   {meta&&<p className="hm-hero-meta">{meta}</p>}
   {extra}
   {(primary||secondary||showScheduleLink)&&<div className="hm-hero-actions">{primary}{secondary}{showScheduleLink&&scheduleLink}</div>}
  </div>
  {/* eslint-disable-next-line @next/next/no-img-element -- static local mascot, decorative */}
  {mascot&&<img className="hm-hero-mascot" src={p.mascotSrc} alt="" width={96} height={96} decoding="async"/>}
 </section>;
}

/** Whether a workout is the thing to act on now; otherwise the meal card takes the lead. */
export const workoutIsRelevant=(s:ReturnType<typeof computeHero>)=>s.kind==='today'||s.kind==='in-progress'||(s.kind==='unscheduled'&&!s.allDoneThisWeek);
