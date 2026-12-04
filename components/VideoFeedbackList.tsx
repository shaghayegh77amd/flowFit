'use client';
import {useCallback,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {Toast} from '@/components/ui/Toast';
export type FormCheckRow = {id:string;storage_path:string;student_note:string;coach_feedback:string;status:string;created_at:string;student_id:string;exercise_id:string};
export function VideoFeedbackList({role,rows,names}:{role:'student'|'coach';rows:FormCheckRow[];names:Record<string,string>}){
 const router=useRouter();const [open,setOpen]=useState<Record<string,string>>({}),[feedback,setFeedback]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(''),[loadingVideo,setLoadingVideo]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const pendingCount=rows.filter(r=>r.status!=='reviewed').length;
 const [filter,setFilter]=useState<'pending'|'reviewed'|'all'>(role==='coach'&&pendingCount>0?'pending':'all');
 const dismiss=useCallback(()=>{setError('');setNotice('');},[]);
 async function view(item:FormCheckRow){setError('');setLoadingVideo(item.id);const {data,error:err}=await createClient().storage.from('exercise-videos').createSignedUrl(item.storage_path,60*10);
 setLoadingVideo('');if(err||!data?.signedUrl){setError('دسترسی به ویدیو ممکن نبود. دوباره تلاش کن.');return;}setOpen(o=>({...o,[item.id]:data.signedUrl}));}
 async function review(item:FormCheckRow){setError('');setNotice('');const note=feedback[item.id]??item.coach_feedback;
 if(!note.trim()){setError('برای ثبت بازخورد، یک توضیح بنویس.');document.getElementById(`feedback-${item.id}`)?.focus();return;}
 setBusy(item.id);const {error:err}=await createClient().from('form_checks').update({coach_feedback:note.trim(),status:'reviewed',reviewed_at:new Date().toISOString()}).eq('id',item.id);
 if(err)setError('ثبت بازخورد ناموفق بود: '+err.message);else{setNotice(`بازخورد ${names[item.student_id]?`برای ${names[item.student_id]} `:''}ثبت شد.`);router.refresh();}setBusy('');}
 const shown=rows.filter(r=>filter==='all'||(filter==='reviewed'?r.status==='reviewed':r.status!=='reviewed'));
 return <div className="sa-stack">
 {role==='coach'&&rows.length>0&&<div className="cp-filters" role="group" aria-label="فیلتر ویدیوها">{([['pending','منتظر بازخورد',pendingCount],['reviewed','بررسی‌شده',rows.length-pendingCount],['all','همه',rows.length]] as const).map(([k,l,n])=><button key={k} type="button" aria-pressed={filter===k} className={filter===k?'chip active':'chip'} onClick={()=>setFilter(k)}>{l} <span className="cp-count">{n.toLocaleString('fa-IR')}</span></button>)}</div>}
 {shown.map(item=>{const reviewed=item.status==='reviewed',draft=feedback[item.id]??item.coach_feedback;
  return <article className={`sa-card cp-video ${reviewed?'reviewed':''}`} key={item.id}>
  <div className="sa-row-between"><div><h2 className="cp-video-title">{names[item.exercise_id]??'تمرین'}</h2><p className="sa-muted-small">{role==='coach'&&<><b>{names[item.student_id]??'شاگرد'}</b> · </>}ارسال {new Date(item.created_at).toLocaleDateString('fa-IR')}</p></div><span className={`pill ${reviewed?'green':'orange'}`}>{reviewed?'بررسی‌شده':'منتظر بررسی'}</span></div>
  {item.student_note&&<p className="sa-quote">«{item.student_note}»</p>}
  {!open[item.id]?<button className="secondary small cp-video-play" disabled={loadingVideo===item.id} onClick={()=>view(item)}><FitIcon name="play" size={16}/> {loadingVideo===item.id?'در حال آماده‌سازی…':'پخش خصوصی ویدیو'}</button>:<video className="cp-video-player" src={open[item.id]} controls playsInline preload="metadata"/>}
  {role==='coach'?<div className="pe-form"><label className="sa-field">بازخورد مربی<textarea id={`feedback-${item.id}`} rows={3} maxLength={3000} value={draft} onChange={e=>setFeedback(x=>({...x,[item.id]:e.target.value}))} placeholder="ایراد اجرا، نکته اصلاحی، یا تأیید حرکت"/></label><div className="sa-form-actions"><button disabled={Boolean(busy)||(reviewed&&draft===item.coach_feedback)} onClick={()=>review(item)}>{busy===item.id?'در حال ذخیره...':reviewed?'به‌روزرسانی بازخورد':'ثبت بازخورد'}</button></div></div>
  :item.coach_feedback?<div className="sa-coach-cues"><b><FitIcon name="book" size={14}/> بازخورد مربی</b><p>{item.coach_feedback}</p></div>:<p className="sa-muted-small">مربی هنوز پاسخی ثبت نکرده.</p>}
 </article>;})}
 {rows.length===0&&<div className="sa-empty"><span className="sa-empty-icon" aria-hidden="true"><FitIcon name="video" size={26}/></span><h2>هنوز ویدیویی نرسیده</h2><p className="sa-empty-text">وقتی شاگرد از کارت یک حرکت ویدیوی اجرا بفرسته، اینجا برای بازخورد نمایش داده می‌شه.</p></div>}
 {rows.length>0&&shown.length===0&&<div className="cp-empty small">{filter==='pending'?'ویدیوی منتظر بررسی نداری.':'موردی نیست.'}</div>}
 <Toast error={error} message={notice} onDismiss={dismiss}/>
 </div>;
}
