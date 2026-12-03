'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import type {WorkoutExercise} from '@/lib/catalog';
export function SubmitFormCheck({programId,coachId,studentId,exercises,preselected}:{programId:string;coachId:string;studentId:string;exercises:WorkoutExercise[];preselected:string}){
 const router=useRouter();const [exerciseId,setExerciseId]=useState(exercises.some(x=>x.id===preselected)?preselected:exercises[0]?.id??'');
 const [file,setFile]=useState<File|null>(null),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();setError('');setDone(false);
 if(!file||!exerciseId){setError('ویدیو و حرکت موردنظر رو انتخاب کن.');return;}
 if(file.size>30*1024*1024){setError('حداکثر حجم ویدیو ۳۰ مگابایته.');return;}
 if(!['video/mp4','video/webm','video/quicktime'].includes(file.type)){setError('فرمت مجاز: MP4، WebM یا MOV.');return;}
 setBusy(true);const db=createClient();const ext=file.type==='video/webm'?'webm':file.type==='video/quicktime'?'mov':'mp4';const path=`${studentId}/${crypto.randomUUID()}.${ext}`;
 const upload=await db.storage.from('exercise-videos').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
 if(upload.error){setError('آپلود ویدیو ناموفق بود: '+upload.error.message);setBusy(false);return;}
 const {error:err}=await db.from('form_checks').insert({student_id:studentId,coach_id:coachId,program_id:programId,exercise_id:exerciseId,storage_path:path,student_note:note.trim()});
 if(err){await db.storage.from('exercise-videos').remove([path]);setError('ثبت درخواست ناموفق بود: '+err.message);}
 else{setDone(true);setFile(null);setNote('');router.refresh();}setBusy(false);
 }
 return <form className="card stack" onSubmit={submit}><h2>ویدیوی اجرای حرکت رو بفرست</h2><p className="muted">فقط مربی متصل به حسابت می‌تونه ویدیو رو ببینه و بازخورد بده. این قابلیت جایگزین معاینه یا نظارت حضوری نیست.</p>
 <label>حرکتی که می‌خوای بررسی بشه<select value={exerciseId} required onChange={e=>setExerciseId(e.target.value)}>{exercises.map(w=><option key={w.id} value={w.id}>روز {w.day_index+1} · {w.name_fa}</option>)}</select></label>
 <label>ویدیو (حداکثر ۳۰ مگابایت)<input type="file" accept="video/mp4,video/webm,video/quicktime" required onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
 <label>چه چیزی رو می‌خوای مربی بررسی کنه؟<textarea rows={3} value={note} maxLength={1000} onChange={e=>setNote(e.target.value)} placeholder="مثلاً در بخش پایین‌رفتن اسکوات شک دارم"/></label>
 {error&&<p className="error" role="alert">{error}</p>}{done&&<p className="success" role="status">ویدیو با موفقیت برای مربی ارسال شد ✓</p>}
 <button type="submit" disabled={busy}>{busy?'در حال ارسال...':'ارسال امن برای مربی'}</button></form>;
}
