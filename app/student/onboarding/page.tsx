import {redirect} from 'next/navigation';
import {AppShell} from '@/components/AppShell';
import {OnboardingWizard} from '@/components/student/OnboardingWizard';
import {requireStudent,getCoachName} from '@/lib/student/server';
import {answersFromProfile,resumeStep} from '@/lib/student/profile';

export default async function OnboardingPage(){
 const {supabase,profile,studentProfile}=await requireStudent({allowIncompleteOnboarding:true});
 if(studentProfile?.onboarding_completed_at)redirect('/student');
 const {data:membership}=await supabase.from('coach_students').select('coach_id').eq('student_id',profile.id).maybeSingle();
 const coachName=await getCoachName(supabase,membership?.coach_id);
 return <AppShell role="student" name={profile.full_name} minimal><main className="page sa-page sa-narrow">
  <OnboardingWizard studentId={profile.id} coachName={coachName} hasRow={Boolean(studentProfile)}
   initialAnswers={answersFromProfile(studentProfile,profile.full_name)} initialStep={resumeStep(studentProfile,profile.full_name)}/>
 </main></AppShell>;
}
