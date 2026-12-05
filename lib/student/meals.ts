// Which meal section is relevant right now. Only sections that exist in the coach's
// program are considered; times are soft defaults the student can adjust, never rules.
import {normalizeTime,timeToMinutes} from './time';

/** Typical local times per meal section. Pre-workout follows the workout when one is scheduled today. */
export const DEFAULT_MEAL_TIMES:Record<string,string>={fasting:'06:30',breakfast:'08:00',snack1:'10:30',lunch:'13:30',snack2:'17:00',dinner:'20:30',bedtime:'22:30'};
/** A meal counts as "now" from `earlyMinutes` before to `lateMinutes` after its time. */
export const MEAL_WINDOW={earlyMinutes:30,lateMinutes:75};
export const PREWORKOUT_LEAD_MINUTES=60;

export type MealPick={key:string;minutes:number|null;when:'now'|'next'|'tomorrow'|'anytime'};

/** Effective time of each present meal section, ascending. */
export function mealTimeline(types:string[],prefs:Record<string,unknown>,workoutTime:string|null){
 const out:{key:string;minutes:number}[]=[];
 for(const key of types){
  const pref=normalizeTime(prefs[key]);
  if(key==='preworkout'){
   const t=pref?timeToMinutes(pref):workoutTime?timeToMinutes(workoutTime)-PREWORKOUT_LEAD_MINUTES:null;
   if(t!==null&&t>=0)out.push({key,minutes:t});
   continue;
  }
  const t=pref??DEFAULT_MEAL_TIMES[key];
  if(t)out.push({key,minutes:timeToMinutes(t)});
 }
 return out.sort((a,b)=>a.minutes-b.minutes);
}

/** The current meal, else the next one today, else tomorrow's first. */
export function pickMeal({nowMinutes,types,prefs={},workoutTime=null,tomorrowWorkoutTime=null,window=MEAL_WINDOW}:{
 nowMinutes:number;types:string[];prefs?:Record<string,unknown>;workoutTime?:string|null;tomorrowWorkoutTime?:string|null;window?:typeof MEAL_WINDOW;
}):MealPick|null{
 if(!types.length)return null;
 const today=mealTimeline(types,prefs,workoutTime);
 const current=today.find(m=>nowMinutes>=m.minutes-window.earlyMinutes&&nowMinutes<m.minutes+window.lateMinutes);
 if(current)return {key:current.key,minutes:current.minutes,when:'now'};
 const upcoming=today.find(m=>m.minutes>nowMinutes);
 if(upcoming)return {key:upcoming.key,minutes:upcoming.minutes,when:'next'};
 const tomorrow=mealTimeline(types,prefs,tomorrowWorkoutTime)[0];
 if(tomorrow)return {key:tomorrow.key,minutes:tomorrow.minutes,when:'tomorrow'};
 return {key:types[0],minutes:null,when:'anytime'};
}

/** Cleans a meal-times object for saving: known present sections only, valid HH:MM. */
export function cleanMealTimes(input:Record<string,string>,types:string[]){
 const out:Record<string,string>={};
 for(const k of types){const t=normalizeTime(input[k]);if(t)out[k]=t;}
 return out;
}
