'use client';
import {useState} from 'react';
function youtubeEmbed(s:string){try{const u=new URL(s);if(u.protocol!=='https:')return null;let id='';if(u.hostname==='youtu.be')id=u.pathname.slice(1);if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){id=u.pathname.startsWith('/shorts/')?u.pathname.split('/')[2]:u.searchParams.get('v')??'';}return /^[A-Za-z0-9_-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}`:null;}catch{return null;}}
export function ExerciseTutorial({name,instructions,videoUrl}:{name:string;instructions:string;videoUrl:string|null}){
 const [expanded,setExpanded]=useState(false);const url=videoUrl&&/^https:\/\//.test(videoUrl)?videoUrl:null;const embed=url?youtubeEmbed(url):null;
 return <div className="exercise-tutorial"><div className="row between"><b>🎬 آموزش حرکت و نکات صحیح</b><button className="secondary small" type="button" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{expanded?'بستن':'مشاهده آموزش'}</button></div>
 {expanded&&<div className="stack tight section-sm"><div className="note"><b>{name} — نکات اجرا</b><p>{instructions||'مربی هنوز توضیح اختصاصی برای این حرکت ثبت نکرده است.'}</p></div>{embed?<div className="tutorial-video"><iframe src={embed} title={`آموزش ${name}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div>:url?<a href={url} rel="noopener noreferrer" target="_blank" className="button secondary small">باز کردن ویدیوی آموزشی ↗</a>:<div className="preview-note">برای این حرکت هنوز ویدیوی تأییدشده ثبت نشده. مربی می‌تونه ویدیوی مخصوص خودش رو به کتابخانه اضافه کنه.</div>}</div>}
 </div>;
}
