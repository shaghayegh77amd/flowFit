// Server-only: depends on next/headers through requireRole.
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {requireRole} from '@/lib/auth';
import type {MealOption,ProgramSummary,WorkoutDay,WorkoutExercise} from '@/lib/catalog';
import type {StudentProfile} from './profile';
import {isMissingRelation} from './errors';
import {DEFAULT_TIMEZONE,isValidTimeZone,normalizeTime,weekdayOf,zonedNow} from './time';
import {addDays} from './dates';
import type {ScheduleSlot} from './schedule';

type Supabase = Awaited<ReturnType<typeof requireRole>>['supabase'];
const PROGRAM_COLUMNS='id,title,coach_id,status,starts_on,ends_on,published_at,created_at,coach_notes,source_document_date';

/**
 * Authenticated student with their persistent profile. Students who have not
 * finished the initial questionnaire are sent to onboarding first.
 */
export async function requireStudent({allowIncompleteOnboarding=false}:{allowIncompleteOnboarding?:boolean}={}){
 const identity=await requireRole('student');
 const {data}=await identity.supabase.from('student_profiles').select('*').eq('student_id',identity.profile.id).maybeSingle();
 const studentProfile=(data as StudentProfile|null)??null;
 if(!allowIncompleteOnboarding&&!studentProfile?.onboarding_completed_at)redirect('/student/onboarding');
 return {...identity,studentProfile};
}

/** Latest published program. RLS already hides drafts; the filter documents intent. */
export async function getActiveProgram(supabase:Supabase,studentId:string){
 const {data}=await supabase.from('programs').select(PROGRAM_COLUMNS).eq('student_id',studentId).eq('status','published')
  .order('published_at',{ascending:false}).limit(1).maybeSingle();
 return (data as ProgramSummary|null)??null;
}

export async function getProgramHistory(supabase:Supabase,studentId:string){
 const {data}=await supabase.from('programs').select(PROGRAM_COLUMNS).eq('student_id',studentId).eq('status','published')
  .order('published_at',{ascending:false});
 return (data as ProgramSummary[]|null)??[];
}

export async function getMealOptions(supabase:Supabase,programId:string){
 const {data}=await supabase.from('meal_options').select('*').eq('program_id',programId).order('created_at');
 return (data as MealOption[]|null)??[];
}

export async function getWorkoutPlan(supabase:Supabase,programId:string){
 const [{data:exercises},{data:days}]=await Promise.all([
  supabase.from('workout_exercises').select('*').eq('program_id',programId).order('day_index').order('sort_order'),
  supabase.from('workout_days').select('*').eq('program_id',programId).order('day_index'),
 ]);
 return {exercises:(exercises as WorkoutExercise[]|null)??[],days:(days as WorkoutDay[]|null)??[]};
}

export async function getCoachName(supabase:Supabase,coachId:string|null|undefined){
 if(!coachId)return null;
 const {data}=await supabase.from('profiles').select('full_name').eq('id',coachId).maybeSingle();
 return data?.full_name?.trim()||null;
}

export type StudentPreferences={timezone:string|null;meal_times:Record<string,string>;weight_reminder_snoozed_until:string|null};
/** Cookie the student app sets from the device clock (see components/student/home/LiveClock.tsx). */
export const TZ_COOKIE='ff_tz';

/**
 * Recurring workout times and Home preferences (migration 0012). `available` is false
 * while the migration is not applied, so pages can explain instead of failing.
 */
export async function getScheduleSettings(supabase:Supabase,studentId:string){
 const [{data:slots,error:slotError},{data:prefs,error:prefError}]=await Promise.all([
  supabase.from('student_workout_schedule').select('day_of_week,start_time,workout_day_index').eq('student_id',studentId).order('day_of_week'),
  supabase.from('student_preferences').select('timezone,meal_times,weight_reminder_snoozed_until').eq('student_id',studentId).maybeSingle(),
 ]);
 const schedule:ScheduleSlot[]=(slots??[]).map(s=>({day_of_week:Number(s.day_of_week),start_time:normalizeTime(s.start_time)??'09:00',workout_day_index:s.workout_day_index===null?null:Number(s.workout_day_index)}));
 const p=prefs as {timezone?:string;meal_times?:Record<string,string>;weight_reminder_snoozed_until?:string|null}|null;
 const preferences:StudentPreferences={timezone:p?.timezone??null,meal_times:p?.meal_times??{},weight_reminder_snoozed_until:p?.weight_reminder_snoozed_until??null};
 const available=!(slotError&&isMissingRelation(slotError))&&!(prefError&&isMissingRelation(prefError));
 return {schedule,preferences,available};
}

/**
 * The student's clock for this request: the device zone reported by the app's cookie,
 * else the saved preference, else the product default. Never the server's zone.
 */
export async function getStudentClock(savedTimezone?:string|null){
 const jar=await cookies();
 const fromCookie=decodeURIComponent(jar.get(TZ_COOKIE)?.value??'');
 const tz=isValidTimeZone(fromCookie)?fromCookie:isValidTimeZone(savedTimezone)?savedTimezone:DEFAULT_TIMEZONE;
 const nowMs=Date.now(),now=zonedNow(nowMs,tz);
 const weekStart=addDays(now.date,-weekdayOf(now.date));
 return {tz,nowMs,today:now.date,minutes:now.minutes,weekStart};
}
