// Derived views over data the student actually saved. Nothing here estimates,
// scores or extrapolates: every number is traceable to a stored row.
import {addDays,daysBetween,isoDate} from './dates';

export type SetLog = {reps:string;weight_kg:number|null;done:boolean};
export type LogRow = {exercise_id:string;performed_on:string;completed:boolean;weight_kg:number|null;actual_reps:string;set_logs?:SetLog[]|null};
export type WeightPoint = {date:string;weight:number;source:'profile'|'check-in'|'weekly'};

/**
 * Onboarding weight first, then every check-in weight and weekly weigh-in, oldest → newest.
 * Weekly entries (migration 0012) are optional. When two sources share a date the weekly
 * entry wins, then the later check-in, so the chart never shows two values for one day.
 */
export function weightSeries(baseline:{weight:number|null;date:string|null},checkIns:{created_at:string;weight_kg:number|null}[],weekly:{measured_on:string;weight_kg:number|null}[]=[]){
 const byDate=new Map<string,WeightPoint>();
 const rank={profile:0,'check-in':1,weekly:2};
 const put=(p:WeightPoint)=>{const old=byDate.get(p.date);if(!old||rank[p.source]>=rank[old.source])byDate.set(p.date,p);};
 if(baseline.weight!==null&&baseline.date)put({date:baseline.date.slice(0,10),weight:Number(baseline.weight),source:'profile'});
 for(const c of [...checkIns].sort((a,b)=>a.created_at.localeCompare(b.created_at)))
  if(c.weight_kg!==null)put({date:c.created_at.slice(0,10),weight:Number(c.weight_kg),source:'check-in'});
 for(const w of weekly)if(w.weight_kg!==null)put({date:w.measured_on.slice(0,10),weight:Number(w.weight_kg),source:'weekly'});
 return [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
}

/**
 * The onboarding weight. The profile weight is overwritten by each check-in, so once a
 * check-in exists the baseline is the `from` value of the first check-in's change summary.
 */
export function baselineWeight(checks:{changes?:unknown}[],profileWeight:number|string|null|undefined){
 if(!checks.length)return profileWeight===null||profileWeight===undefined?null:Number(profileWeight);
 const from=(checks[0].changes as {weight_kg?:{from?:number|null}}|undefined)?.weight_kg?.from;
 return from===null||from===undefined?null:Number(from);
}

/** Points inside the last `days` days (inclusive of today); 'all' keeps everything. */
export function weightWindow(points:WeightPoint[],today:string,days:number|'all'){
 if(days==='all')return points;
 const from=addDays(today,-(days-1));
 return points.filter(p=>p.date>=from&&p.date<=today);
}

export const WEIGHT_INTERVAL_DAYS=7;
/**
 * Gentle weekly weigh-in reminder: due a week after the latest recorded weight from any
 * source, unless snoozed, and never alongside a due monthly check-in (which asks for weight).
 */
export function weightReminder({latest,today,snoozedUntil,checkInDue}:{latest:string|null;today:string;snoozedUntil:string|null;checkInDue:boolean}){
 const daysSince=latest?daysBetween(latest,today):null;
 const stale=daysSince===null||daysSince>=WEIGHT_INTERVAL_DAYS;
 const snoozed=Boolean(snoozedUntil&&snoozedUntil>today);
 return {due:stale&&!snoozed&&!checkInDue,daysSince,snoozed};
}

/** Direction the student's own goal points to, only when the goal states it explicitly. */
export function goalDirection(goal:string|null|undefined):'lose'|'gain'|null{
 const g=(goal??'').replace(/\u200c/g,' ');
 if(/کاهش\s*(وزن|چربی)|لاغر|چربی\s*سوزی/.test(g))return 'lose';
 if(/افزایش\s*(وزن|حجم)|حجم\s*عضلانی|عضله\s*سازی/.test(g))return 'gain';
 return null;
}

/** Where the active program stands in weeks, from the coach-defined dates only. */
export function programJourney(startsOn:string|null,endsOn:string|null,today=isoDate(new Date())){
 if(!startsOn||!endsOn)return {state:'undated' as const};
 if(today<startsOn)return {state:'upcoming' as const,startsIn:daysBetween(today,startsOn),totalWeeks:Math.max(1,Math.ceil((daysBetween(startsOn,endsOn)+1)/7))};
 const totalDays=daysBetween(startsOn,endsOn)+1,totalWeeks=Math.max(1,Math.ceil(totalDays/7));
 if(today>endsOn)return {state:'ended' as const,totalWeeks,endedAgo:daysBetween(endsOn,today)};
 const elapsed=daysBetween(startsOn,today);
 return {state:'active' as const,week:Math.min(totalWeeks,Math.floor(elapsed/7)+1),totalWeeks,daysLeft:daysBetween(today,endsOn),dayOf:elapsed+1,totalDays};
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
