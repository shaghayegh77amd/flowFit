import Link from 'next/link';
import {notFound} from 'next/navigation';
import {AppShell} from '@/components/AppShell';
import {FitIcon} from '@/components/ui/FitIcon';
import {PageHeader} from '@/components/student/ui';
import {WorkoutSession} from '@/components/student/WorkoutSession';
import type {Submission} from '@/components/student/ExerciseCard';
import {requireStudent,getActiveProgram,getWorkoutPlan} from '@/lib/student/server';
import {workoutDayTitle} from '@/lib/catalog';
import {demoInfoFor} from '@/lib/exerciseAnimations';
import {getExerciseMascot} from '@/lib/exerciseMascot';
import {faNumber} from '@/lib/student/dates';

export default async function WorkoutDayPage({params}:{params:Promise<{day:string}>}){
 const {day}=await params;const index=Number(day);if(!Number.isInteger(index)||index<0||index>6)notFound();
 const {supabase,profile}=await requireStudent();
 const program=await getActiveProgram(supabase,profile.id);if(!program)notFound();
 const plan=await getWorkoutPlan(supabase,program.id);
 const exercises=plan.exercises.filter(e=>e.day_index===index);if(!exercises.length)notFound();
 const {data:submissions}=await supabase.from('form_checks').select('id,exercise_id,status,coach_feedback,created_at,reviewed_at')
  .eq('student_id',profile.id).in('exercise_id',exercises.map(e=>e.id)).order('created_at',{ascending:false});
 const info=plan.days.find(d=>d.day_index===index);
 // Resolved here so the student bundle never carries the animation manifest.
 const demos=Object.fromEntries(exercises.map(e=>[e.id,demoInfoFor(e)]));
 // The coach assigns the mascot; existing programs pick up a change on the next page load.
 const {mascot:character}=await getExerciseMascot(supabase,profile.id);
 const sessions=[...new Set(plan.exercises.map(e=>e.day_index))].sort((a,b)=>a-b),pos=sessions.indexOf(index);
 const prev=sessions[pos-1],next=sessions[pos+1];

 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader back={{href:'/student/workouts',label:'همه جلسه‌ها'}} eyebrow={`جلسه ${faNumber(index+1)} · ${program.title}`} title={workoutDayTitle(plan.days,index)}
   subtitle={info?.description||`${faNumber(exercises.length)} حرکت · ${faNumber(exercises.reduce((n,e)=>n+(e.sets??0),0))} ست · به ترتیب مربی`}/>
  <WorkoutSession exercises={exercises} submissions={(submissions??[]) as Submission[]} programId={program.id} studentId={profile.id} coachId={program.coach_id} demos={demos} character={character}/>
  <nav className="sa-session-pager" aria-label="جلسه‌های دیگر">
   {prev!==undefined?<Link href={`/student/workouts/day/${prev}`}><FitIcon name="arrow" size={15}/> {workoutDayTitle(plan.days,prev)}</Link>:<span/>}
   {next!==undefined&&<Link href={`/student/workouts/day/${next}`}>{workoutDayTitle(plan.days,next)} <FitIcon name="arrow-left" size={15}/></Link>}
  </nav>
 </main></AppShell>;
}
