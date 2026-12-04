// Server-only: depends on next/headers through requireRole.
import {redirect} from 'next/navigation';
import {requireRole} from '@/lib/auth';
import type {MealOption,ProgramSummary,WorkoutDay,WorkoutExercise} from '@/lib/catalog';
import type {StudentProfile} from './profile';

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
