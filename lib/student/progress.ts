// Derived views over data the student actually saved. Nothing here estimates,
// scores or extrapolates: every number is traceable to a stored row.
import {addDays,daysBetween,isoDate} from './dates';

export type SetLog = {reps:string;weight_kg:number|null;done:boolean};
export type LogRow = {exercise_id:string;performed_on:string;completed:boolean;weight_kg:number|null;actual_reps:string;set_logs?:SetLog[]|null};
export type WeightPoint = {date:string;weight:number;source:'profile'|'check-in'};

/** Onboarding weight first, then every check-in weight, oldest → newest. */
export function weightSeries(baseline:{weight:number|null;date:string|null},checkIns:{created_at:string;weight_kg:number|null}[]){
 const points:WeightPoint[]=[];
 if(baseline.weight!==null&&baseline.date)points.push({date:baseline.date.slice(0,10),weight:Number(baseline.weight),source:'profile'});
 for(const c of [...checkIns].sort((a,b)=>a.created_at.localeCompare(b.created_at)))
  if(c.weight_kg!==null)points.push({date:c.created_at.slice(0,10),weight:Number(c.weight_kg),source:'check-in'});
 return points;
}

/** Completed exercises grouped per training date, newest first. */
export function sessionHistory(logs:LogRow[]){
 const byDate=new Map<string,{date:string;completed:number;logged:number}>();
 for(const l of logs){const row=byDate.get(l.performed_on)??{date:l.performed_on,completed:0,logged:0};row.logged++;if(l.completed)row.completed++;byDate.set(l.performed_on,row);}
 return [...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date));
}

export function heaviestSet(log:LogRow){
 const fromSets=(log.set_logs??[]).map(s=>s.weight_kg).filter((w):w is number=>w!==null&&w!==undefined).map(Number);
 if(fromSets.length)return Math.max(...fromSets);
 return log.weight_kg===null?null:Number(log.weight_kg);
}

/** Per-exercise history with the heaviest logged weight per session. */
export function exerciseHistory(logs:LogRow[]){
 const map=new Map<string,{exercise_id:string;sessions:{date:string;top:number|null;reps:string;completed:boolean}[]}>();
 for(const l of [...logs].sort((a,b)=>a.performed_on.localeCompare(b.performed_on))){
  const entry=map.get(l.exercise_id)??{exercise_id:l.exercise_id,sessions:[]};
  entry.sessions.push({date:l.performed_on,top:heaviestSet(l),reps:l.actual_reps,completed:l.completed});
  map.set(l.exercise_id,entry);
 }
 return [...map.values()].map(e=>{
  const weights=e.sessions.map(s=>s.top).filter((w):w is number=>w!==null);
  return {...e,best:weights.length?Math.max(...weights):null,last:e.sessions.at(-1)!};
 }).sort((a,b)=>b.last.date.localeCompare(a.last.date));
}

export const CHECK_IN_INTERVAL_DAYS=30;
/** Monthly check-in status relative to the last saved check-in (or onboarding). */
export function checkInStatus(lastCheckIn:string|null,onboardedAt:string|null,today=isoDate(new Date())){
 const anchor=(lastCheckIn??onboardedAt)?.slice(0,10)??null;
 if(!anchor)return {state:'due' as const,dueOn:today,daysLeft:0};
 const dueOn=addDays(anchor,CHECK_IN_INTERVAL_DAYS);const daysLeft=daysBetween(today,dueOn);
 return {state:daysLeft<=0?'due' as const:daysLeft<=5?'soon' as const:'ok' as const,dueOn,daysLeft};
}

/** Where today falls inside the coach-defined program period, if one was set. */
export function programPeriod(startsOn:string|null,endsOn:string|null,today=isoDate(new Date())){
 if(!startsOn&&!endsOn)return null;
 if(startsOn&&daysBetween(today,startsOn)>0)return {state:'upcoming' as const,days:daysBetween(today,startsOn)};
 if(endsOn){const left=daysBetween(today,endsOn);if(left<0)return {state:'ended' as const,days:-left};
  const total=startsOn?daysBetween(startsOn,endsOn)+1:null;
  return {state:left<=7?'ending' as const:'active' as const,days:left,total,elapsed:total!==null?total-left-1:null};}
 return {state:'active' as const,days:null,total:null,elapsed:null};
}
