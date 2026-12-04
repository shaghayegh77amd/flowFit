'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {friendlyError} from '@/lib/student/errors';
import {formatBytes,uploadToSignedUrl,UploadError,validateVideo,videoExtension,videoMime} from '@/lib/student/video';

type Phase = 'pick'|'review'|'uploading'|'done';

export function ExerciseVideoUpload({studentId,coachId,programId,exerciseId,exerciseName,onClose}:{studentId:string;coachId:string;programId:string;exerciseId:string;exerciseName:string;onClose:()=>void}){
 const router=useRouter();
 const [phase,setPhase]=useState<Phase>('pick'),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState('');
 const [note,setNote]=useState(''),[progress,setProgress]=useState(0),[error,setError]=useState('');
 const abort=useRef<AbortController|null>(null);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
 useEffect(()=>()=>abort.current?.abort(),[]);

 function pick(f:File|undefined){
  setError('');if(!f)return;
  const problem=validateVideo(f);if(problem){setError(problem);return;}
  if(preview)URL.revokeObjectURL(preview);
  setFile(f);setPreview(URL.createObjectURL(f));setPhase('review');
 }
 async function upload(){
  if(!file)return;
  const mime=videoMime(file)!;
  setError('');setProgress(0);setPhase('uploading');
  abort.current=new AbortController();
  const db=createClient();
  // A fresh object path per attempt: retries never collide with a partial upload.
  const path=`${studentId}/${programId}/${exerciseId}/${crypto.randomUUID()}.${videoExtension(mime)}`;
  try{
   const {data:signed,error:signError}=await db.storage.from('exercise-videos').createSignedUploadUrl(path);
   if(signError||!signed)throw signError??new Error('Upload URL unavailable');
   await uploadToSignedUrl(signed.signedUrl,file,mime,setProgress,abort.current.signal);
   const {error:insertError}=await db.from('form_checks').insert({student_id:studentId,coach_id:coachId,program_id:programId,exercise_id:exerciseId,storage_path:path,student_note:note.trim()});
   if(insertError){await db.storage.from('exercise-videos').remove([path]);throw insertError;}
   setPhase('done');router.refresh();
  }catch(e){
   if(e instanceof UploadError&&e.status===-1){setPhase('review');setError('ارسال لغو شد. هر وقت آماده بودی دوباره بفرست.');return;}
   setPhase('review');
   setError(friendlyError(e as {message?:string;status?:number},'ارسال ویدیو انجام نشد. فایل هنوز انتخاب‌شده‌ست؛ دوباره تلاش کن.'));
  }
 }

 return <div className="sa-upload" role="region" aria-label={`ارسال ویدیوی ${exerciseName}`}>
  <div className="sa-row-between"><b><FitIcon name="camera" size={17}/> ارسال ویدیوی اجرای حرکت</b>{phase!=='uploading'&&<button type="button" className="sa-icon-button" aria-label="بستن" onClick={onClose}><FitIcon name="x" size={17}/></button>}</div>
  {phase==='pick'&&<>
   <div className="sa-upload-choices">
    <label className="sa-upload-choice"><input type="file" accept="video/*" capture="environment" onChange={e=>pick(e.target.files?.[0])}/><FitIcon name="camera" size={22}/><b>ضبط ویدیو</b><small>با دوربین گوشی</small></label>
    <label className="sa-upload-choice"><input type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" onChange={e=>pick(e.target.files?.[0])}/><FitIcon name="upload" size={22}/><b>انتخاب فایل</b><small>MP4، MOV یا WebM تا ۳۰ مگابایت</small></label>
   </div>
   <p className="sa-privacy"><FitIcon name="shield" size={15}/> ویدیو در فضای خصوصی ذخیره می‌شه و فقط خودت و مربی‌ات می‌تونید ببینیدش؛ لینک عمومی ساخته نمی‌شه. یک ست کامل از زاویه‌ای که کل بدن دیده بشه کافیه.</p>
  </>}
  {(phase==='review'||phase==='uploading')&&file&&<>
   <video className="sa-upload-preview" src={preview} controls playsInline preload="metadata"/>
   <p className="sa-muted-small">{file.name} · {formatBytes(file.size)}</p>
   {phase==='review'&&<label className="sa-field">چه چیزی رو مربی بررسی کنه؟ (اختیاری)<textarea rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="مثلاً در پایین رفتن اسکوات زانوم درد می‌گیره"/></label>}
  </>}
  {phase==='uploading'&&<div className="sa-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)} aria-label="پیشرفت ارسال">
   <div className="sa-progress-track"><span style={{width:`${Math.round(progress*100)}%`}}/></div><span>{progress<1?`در حال ارسال… ${Math.round(progress*100).toLocaleString('fa-IR')}٪`:'در حال ثبت برای مربی…'}</span></div>}
  {error&&<p className="error" role="alert">{error}</p>}
  {phase==='review'&&<div className="sa-form-actions"><button type="button" className="secondary" onClick={()=>{setFile(null);setPhase('pick');setError('');}}>فایل دیگر</button><button type="button" onClick={upload}>{error?'تلاش دوباره':'ارسال برای مربی'}</button></div>}
  {phase==='uploading'&&<div className="sa-form-actions"><button type="button" className="secondary" onClick={()=>abort.current?.abort()} disabled={progress>=1}>لغو ارسال</button></div>}
  {phase==='done'&&<div className="sa-upload-done" role="status"><FitIcon name="check" size={22}/><div><b>ویدیو برای مربی ارسال شد</b><p>وضعیت «منتظر بررسی» است. وقتی مربی بازخورد بده، همین‌جا و در «ویدیوهای من» نمایش داده می‌شه.</p></div><button type="button" className="secondary small" onClick={onClose}>بستن</button></div>}
 </div>;
}
