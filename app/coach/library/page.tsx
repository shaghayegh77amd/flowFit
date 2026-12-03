import {AppShell} from '@/components/AppShell';
import {LibraryManager} from '@/components/coach/LibraryManager';
import {requireRole} from '@/lib/auth';
export default async function LibraryPage(){const {supabase,profile}=await requireRole('coach');
 const [{data:foods},{data:exercises}]=await Promise.all([
  supabase.from('coach_food_library').select('*').eq('coach_id',profile.id).order('created_at',{ascending:false}),
  supabase.from('coach_exercise_library').select('*').eq('coach_id',profile.id).order('created_at',{ascending:false})
 ]);
 return <AppShell role="coach" name={profile.full_name}><main className="page"><div className="headline"><div><span className="eyebrow">قابل استفاده مجدد</span><h1>کتابخانه مربی</h1><p>هر غذا یا حرکت رو یک بار اضافه کن و برای شاگردهای مختلف استفاده کن.</p></div></div>
 <LibraryManager coachId={profile.id} foods={foods??[]} exercises={exercises??[]}/></main></AppShell>;
}
