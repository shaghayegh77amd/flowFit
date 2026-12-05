// One scheduling model for the student app. The coach defines the sessions (day_index);
// the student only decides WHEN they happen:
//  - a recurring template (weekday → start time, optional preferred session), and
//  - the optional weekly planner (explicit day assignments for one week).
// For a week with a saved weekly plan, that plan decides which session falls on which
// day; the template only contributes the start time of those weekdays. Without one,
// the template applies. Weekday patterns only: even/odd calendar dates are not supported.
// Pure functions — the caller passes the clock.
import {addDays,daysBetween} from './dates';
import {timeToMinutes,zonedNow,zonedTimeToEpoch} from './time';

export type ScheduleSlot={day_of_week:number;start_time:string;workout_day_index:number|null};
export type WeekAssignment={day_of_week:number;workout_day_index:number};
export type Occurrence={date:string;dayOfWeek:number;session:number;time:string|null;source:'week-plan'|'recurring'};
export type ExerciseRef={id:string;day_index:number};
export type CompletionLog={exercise_id:string;performed_on:string;completed:boolean};

/** Upcoming / due windows around a scheduled start, in minutes. */
export const HOME_WINDOWS={soonMinutes:120,dueEarlyMinutes:20,dueLateMinutes:90};
export type HomeWindows=typeof HOME_WINDOWS;

const byDate=(a:Occurrence,b:Occurrence)=>a.date.localeCompare(b.date);

/**
 * Validates a template before it is saved: weekdays unique, times valid, preferred
 * sessions unique and part of the coach plan. Returns Persian messages keyed by weekday
 * ('form' for whole-schedule problems).
 */
export function validateSchedule(slots:ScheduleSlot[],sessions:number[]){
 const errors:Record<string,string>={};const seenDays=new Set<number>(),seenSessions=new Set<number>();
 if(slots.length>7)errors.form='حداکثر هفت روز در هفته.';
 for(const s of slots){
  const k=String(s.day_of_week);
  if(!Number.isInteger(s.day_of_week)||s.day_of_week<0||s.day_of_week>6){errors.form='روز نامعتبر.';continue;}
  if(seenDays.has(s.day_of_week))errors[k]='این روز دو بار انتخاب شده.';
  seenDays.add(s.day_of_week);
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.start_time))errors[k]='ساعت شروع رو مشخص کن.';
  if(s.workout_day_index!==null){
   if(!sessions.includes(s.workout_day_index))errors[k]='این جلسه در برنامه مربی وجود نداره.';
   else if(seenSessions.has(s.workout_day_index))errors[k]='هر جلسه فقط برای یک روز هفته قابل انتخابه.';
   seenSessions.add(s.workout_day_index);
  }
 }
 return errors;
}

/** Occurrences of one week (weekStart = Saturday). Never invents sessions. */
export function resolveWeek({weekStart,sessions,template,weekPlan}:{weekStart:string;sessions:number[];template:ScheduleSlot[];weekPlan:WeekAssignment[]}):Occurrence[]{
 if(!sessions.length)return [];
 const timeFor=(day:number)=>template.find(s=>s.day_of_week===day)?.start_time??null;
 if(weekPlan.length){
  return weekPlan.filter(a=>sessions.includes(a.workout_day_index))
   .map(a=>({date:addDays(weekStart,a.day_of_week),dayOfWeek:a.day_of_week,session:a.workout_day_index,time:timeFor(a.day_of_week),source:'week-plan' as const}))
   .sort(byDate);
 }
 const slots=[...template].sort((a,b)=>a.day_of_week-b.day_of_week);
 const chosen=new Map<number,number>(),used=new Set<number>();
 // Keep explicit, still-valid preferences first; then fill the rest in the coach's order.
 for(const s of slots)if(s.workout_day_index!==null&&sessions.includes(s.workout_day_index)&&!used.has(s.workout_day_index)){chosen.set(s.day_of_week,s.workout_day_index);used.add(s.workout_day_index);}
 const remaining=sessions.filter(x=>!used.has(x));
 for(const s of slots)if(!chosen.has(s.day_of_week)){const next=remaining.shift();if(next!==undefined)chosen.set(s.day_of_week,next);}
 return slots.filter(s=>chosen.has(s.day_of_week))
  .map(s=>({date:addDays(weekStart,s.day_of_week),dayOfWeek:s.day_of_week,session:chosen.get(s.day_of_week)!,time:s.start_time,source:'recurring' as const}));
}

/** Dates on which each session was fully completed (every exercise marked done that day). */
export function completedSessionDates(exercises:ExerciseRef[],logs:CompletionLog[]){
 const doneByDate=new Map<string,Set<string>>();
 for(const l of logs)if(l.completed){const s=doneByDate.get(l.performed_on)??new Set<string>();s.add(l.exercise_id);doneByDate.set(l.performed_on,s);}
 const bySession=new Map<number,string[]>();
 for(const e of exercises){const list=bySession.get(e.day_index)??[];list.push(e.id);bySession.set(e.day_index,list);}
 const out=new Map<number,string[]>();
 for(const [session,ids] of bySession){
  const dates=[...doneByDate].filter(([,done])=>ids.every(id=>done.has(id))).map(([d])=>d).sort();
  if(dates.length)out.set(session,dates);
 }
 return out;
}

export function sessionProgress(exercises:ExerciseRef[],logs:CompletionLog[],session:number,date:string){
 const ids=new Set(exercises.filter(e=>e.day_index===session).map(e=>e.id));
 const done=new Set(logs.filter(l=>l.completed&&l.performed_on===date&&ids.has(l.exercise_id)).map(l=>l.exercise_id)).size;
 return {done,total:ids.size};
}

export type HeroPhase='later'|'soon'|'due'|'passed'|'anytime';
export type HeroState=
 |{kind:'no-sessions'}
 |{kind:'unscheduled';session:number|null;allDoneThisWeek:boolean}
 |{kind:'rest';next:Occurrence|null}
 |{kind:'today';occurrence:Occurrence;phase:HeroPhase;minutesUntil:number|null;next:Occurrence|null}
 |{kind:'in-progress';occurrence:Occurrence|{session:number;date:string;time:null};progress:{done:number;total:number}}
 |{kind:'done';session:number;completedOn:string;next:Occurrence|null};

export function phaseFor(minutesUntil:number,w:HomeWindows=HOME_WINDOWS):HeroPhase{
 if(minutesUntil>w.soonMinutes)return 'later';
 if(minutesUntil>w.dueEarlyMinutes)return 'soon';
 if(minutesUntil>=-w.dueLateMinutes)return 'due';
 return 'passed';
}

/**
 * The state of the Home workout card at instant `nowMs` in zone `tz`.
 * `occurrences` covers this week and next. A passed start time never marks anything
 * missed or completed: only saved exercise logs count as completion.
 */
export function computeHero({nowMs,tz,occurrences,sessions,exercises,logs,weekStart,windows=HOME_WINDOWS}:{
 nowMs:number;tz:string;occurrences:Occurrence[];sessions:number[];exercises:ExerciseRef[];logs:CompletionLog[];weekStart:string;windows?:HomeWindows;
}):HeroState{
 if(!sessions.length)return {kind:'no-sessions'};
 const now=zonedNow(nowMs,tz),today=now.date;
 const completed=completedSessionDates(exercises,logs);
 const doneThisWeek=(s:number)=>completed.get(s)?.find(d=>d>=weekStart&&d<=today)??null;
 const sorted=[...occurrences].sort(byDate);
 const thisWeekEnd=addDays(weekStart,6);
 const next=sorted.find(o=>o.date>today&&!(o.date<=thisWeekEnd&&doneThisWeek(o.session)))??null;
 const todays=sorted.find(o=>o.date===today);

 if(todays){
  const doneOn=doneThisWeek(todays.session);
  if(doneOn)return {kind:'done',session:todays.session,completedOn:doneOn,next};
  const progress=sessionProgress(exercises,logs,todays.session,today);
  if(progress.done>0)return {kind:'in-progress',occurrence:todays,progress};
  if(!todays.time)return {kind:'today',occurrence:todays,phase:'anytime',minutesUntil:null,next};
  const minutesUntil=Math.round((zonedTimeToEpoch(today,todays.time,tz)-nowMs)/60000);
  return {kind:'today',occurrence:todays,phase:phaseFor(minutesUntil,windows),minutesUntil,next};
 }
 // Not scheduled today: acknowledge work actually logged today before anything else.
 for(const s of sessions){
  const p=sessionProgress(exercises,logs,s,today);
  if(p.total&&p.done===p.total)return {kind:'done',session:s,completedOn:today,next};
 }
 for(const s of sessions){
  const p=sessionProgress(exercises,logs,s,today);
  if(p.done>0)return {kind:'in-progress',occurrence:{session:s,date:today,time:null},progress:p};
 }
 if(!sorted.length){
  const open=sessions.find(s=>!doneThisWeek(s));
  return {kind:'unscheduled',session:open??sessions[0]??null,allDoneThisWeek:open===undefined};
 }
 return {kind:'rest',next};
}

/** Completed vs planned sessions this week. Planned = scheduled occurrences, or every coach session when unscheduled. */
export function weeklyCompletion({occurrences,sessions,exercises,logs,weekStart,today}:{occurrences:Occurrence[];sessions:number[];exercises:ExerciseRef[];logs:CompletionLog[];weekStart:string;today:string}){
 const completed=completedSessionDates(exercises,logs);
 const done=sessions.filter(s=>completed.get(s)?.some(d=>d>=weekStart&&d<=today)).length;
 const weekOcc=occurrences.filter(o=>o.date>=weekStart&&o.date<=addDays(weekStart,6));
 return {done,target:weekOcc.length||sessions.length,scheduled:weekOcc.length>0};
}

/** Whole days until an occurrence, for "فردا" / "۳ روز دیگه" labels. */
export const daysUntil=(today:string,o:Pick<Occurrence,'date'>)=>daysBetween(today,o.date);

/** Default sessions for newly picked weekdays: the coach order, skipping those already used. */
export function suggestSession(slots:ScheduleSlot[],sessions:number[]){
 const used=new Set(slots.map(s=>s.workout_day_index).filter((x):x is number=>x!==null));
 return sessions.find(s=>!used.has(s))??null;
}

/** Sort key for time-of-day comparisons. */
export const slotMinutes=(s:Pick<ScheduleSlot,'start_time'>)=>timeToMinutes(s.start_time);
