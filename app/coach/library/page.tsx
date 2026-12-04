import {AppShell} from '@/components/AppShell';
import {LibraryManager} from '@/components/coach/LibraryManager';
import {PageHeader} from '@/components/ui/Page';
import {requireRole} from '@/lib/auth';
export default async function LibraryPage(){const {supabase,profile}=await requireRole('coach');
 const [{data:foods},{data:exercises}]=await Promise.all([
  supabase.from('coach_food_library').select('*').eq('coach_id',profile.id).order('created_at',{ascending:false}),
  supabase.from('coach_exercise_library').select('*').eq('coach_id',profile.id).order('created_at',{ascending:false})
 ]);
 return <AppShell role="coach" name={profile.full_name}><main className="page sa-page coach-page">
  <PageHeader eyebrow="قابل استفاده مجدد" title="کتابخانه من" subtitle="هر غذا یا حرکت رو یک بار اضافه کن و در برنامه همه شاگردها ازش استفاده کن. حذف از کتابخانه روی برنامه‌های فعلی اثری نداره."/>
  <LibraryManager coachId={profile.id} foods={foods??[]} exercises={exercises??[]}/>
 </main></AppShell>;
}
