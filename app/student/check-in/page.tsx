import {AppShell} from '@/components/AppShell';
import {CheckInForm} from '@/components/student/CheckInForm';
import {Notice,PageHeader,SectionTitle} from '@/components/student/ui';
import {CheckInHistory,type CheckInRow} from '@/components/student/CheckInHistory';
import {requireStudent} from '@/lib/student/server';
import {answersFromProfile} from '@/lib/student/profile';
import {faNumber,longDate} from '@/lib/student/dates';
import {checkInStatus} from '@/lib/student/progress';

export default async function CheckInPage(){
 const {supabase,profile,studentProfile}=await requireStudent();
 const {data:history}=await supabase.from('check_ins').select('id,created_at,weight_kg,changes,notes,adherence_score,energy_score,goal_changed,goal_note,limits_changed,limits_note')
  .eq('student_id',profile.id).order('created_at',{ascending:false}).limit(24);
 const rows=(history??[]) as CheckInRow[];
 const status=checkInStatus(rows[0]?.created_at??null,studentProfile?.onboarding_completed_at??null);
 const lastWeight=rows.find(r=>r.weight_kg!==null)?.weight_kg??studentProfile?.weight_kg??null;
 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader eyebrow="چک‌این ماهانه" title="وضعیت این ماه" subtitle="لازم نیست پرسشنامه رو تکرار کنی؛ وزن امروز و تغییرات رو ثبت کن."/>
  {status.state==='ok'&&<Notice tone="info" icon="calendar" title={`چک‌این بعدی: ${longDate(status.dueOn)} (${faNumber(status.daysLeft)} روز دیگه)`}>اگر تغییر مهمی داشتی (مثل آسیب یا داروی جدید)، الان هم می‌تونی ثبت کنی.</Notice>}
  <CheckInForm current={answersFromProfile(studentProfile,profile.full_name)} lastWeight={lastWeight===null?null:Number(lastWeight)}/>
  <SectionTitle title="چک‌این‌های قبلی"/>
  <CheckInHistory rows={rows}/>
 </main></AppShell>;
}
