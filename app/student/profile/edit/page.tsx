import {AppShell} from '@/components/AppShell';
import {Notice,PageHeader} from '@/components/student/ui';
import {ProfileSectionForm} from '@/components/student/ProfileSectionForm';
import {requireStudent} from '@/lib/student/server';
import {ONBOARDING_STEPS,answersFromProfile} from '@/lib/student/profile';

export default async function ProfileEditPage({searchParams}:{searchParams:Promise<{section?:string}>}){
 const {section}=await searchParams;
 const {profile,studentProfile}=await requireStudent();
 const key=ONBOARDING_STEPS.some(s=>s.key===section)?section!:ONBOARDING_STEPS[0].key;
 return <AppShell role="student" name={profile.full_name}><main className="page sa-page sa-narrow">
  <PageHeader back={{href:'/student/profile',label:'پروفایل'}} eyebrow="ویرایش پروفایل" title="به‌روزرسانی اطلاعات"/>
  <Notice tone="info" icon="calendar" title="تغییر ماهانه داری؟">برای وزن، هدف یا محدودیت‌های جدید بهتره از چک‌این ماهانه استفاده کنی تا مربی تاریخچه تغییرات رو ببینه.</Notice>
  <ProfileSectionForm key={key} studentId={profile.id} section={key} initialAnswers={answersFromProfile(studentProfile,profile.full_name)}/>
 </main></AppShell>;
}
