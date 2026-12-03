'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@/lib/supabase/browser';
export type FormCheckRow = {id:string;storage_path:string;student_note:string;coach_feedback:string;status:string;created_at:string;student_id:string;exercise_id:string};
export function VideoFeedbackList({role,rows,names}:{role:'student'|'coach';rows:FormCheckRow[];names:Record<string,string>}){
 const router=useRouter();const [open,setOpen]=useState<Record<string,string>>({}),[feedback,setFeedback]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function view(item:FormCheckRow){setError('');const {data,error:err}=await createClient().storage.from('exercise-videos').createSignedUrl(item.storage_path,60*10);
 if(err||!data?.signedUrl){setError('دسترسی به ویدیو ممکن نبود.');return;}setOpen(o=>({...o,[item.id]:data.signedUrl}));}
 async function review(item:FormCheckRow){setError('');setNotice('');const note=feedback[item.id]??item.coach_feedback;
 if(!note.trim()){setError('برای ثبت بازخورد، یک توضیح بنویس.');return;}
 setBusy(item.id);const {error:err}=await createClient().from('form_checks').update({coach_feedback:note.trim(),status:'reviewed',reviewed_at:new Date().toISOString()}).eq('id',item.id);
 if(err)setError('ثبت بازخورد ناموفق بود: '+err.message);else{setNotice('بازخورد ثبت شد ✓');router.refresh();}setBusy('');}
 return <div className="stack">{error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="success" role="status">{notice}</p>}
 {rows.map(item=><div className="card" key={item.id}><div className="row between"><div><b>{names[item.exercise_id]??'تمرین'} {role==='coach'&&<span className="muted small-text">· {names[item.student_id]??'شاگرد'}</span>}</b><p className="muted small-text">{new Date(item.created_at).toLocaleDateString('fa-IR')}</p></div><span className={`pill ${item.status==='reviewed'?'green':'orange'}`}>{item.status==='reviewed'?'بررسی‌شده':'منتظر بررسی'}</span></div>
 {item.student_note&&<div className="note">توضیح شاگرد: {item.student_note}</div>}
 {!open[item.id]?<button className="secondary small section-sm" onClick={()=>view(item)}>▶ مشاهده خصوصی ویدیو</button>:<video src={open[item.id]} controls playsInline preload="metadata" style={{width:'100%',maxHeight:340,borderRadius:16,marginTop:16,background:'#201733'}}/>}
 {role==='coach'?<div className="stack tight section-sm"><label>بازخورد مربی<textarea rows={3} maxLength={3000} value={feedback[item.id]??item.coach_feedback} onChange={e=>setFeedback(x=>({...x,[item.id]:e.target.value}))} placeholder="ایراد اجرا، نکته اصلاحی، یا تأیید حرکت"/></label><button disabled={Boolean(busy)} onClick={()=>review(item)}>{busy===item.id?'در حال ذخیره...':'ثبت بازخورد مربی'}</button></div>:item.coach_feedback?<div className="note section-sm"><b>بازخورد مربی:</b> {item.coach_feedback}</div>:<p className="muted small-text">مربی هنوز پاسخی ثبت نکرده.</p>}
 </div>)}{rows.length===0&&<div className="card empty">هنوز ویدیویی برای بررسی وجود نداره.</div>}</div>;
}
