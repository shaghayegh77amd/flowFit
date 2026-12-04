'use client';
import {useState} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';

function youtubeEmbed(s:string){try{const u=new URL(s);if(u.protocol!=='https:')return null;let id='';if(u.hostname==='youtu.be')id=u.pathname.slice(1);if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){id=u.pathname.startsWith('/shorts/')?u.pathname.split('/')[2]:u.searchParams.get('v')??'';}return /^[A-Za-z0-9_-]{11}$/.test(id)?`https://www.youtube-nocookie.com/embed/${id}`:null;}catch{return null;}}

/** Plays only the coach-attached tutorial. Without one, the card stays fully usable. */
export function ExerciseTutorial({name,videoUrl}:{name:string;videoUrl:string|null}){
 const [open,setOpen]=useState(false);
 const url=videoUrl&&/^https:\/\//.test(videoUrl)?videoUrl:null;const embed=url?youtubeEmbed(url):null;
 if(!url)return <p className="sa-no-video"><FitIcon name="video" size={15}/> برای این حرکت ویدیوی آموزشی ثبت نشده؛ نکات مربی رو دنبال کن.</p>;
 if(!embed)return <a href={url} rel="noopener noreferrer" target="_blank" className="sa-tutorial-link"><FitIcon name="play" size={16}/> ویدیوی آموزشی مربی</a>;
 return <div className="sa-tutorial">{open?<div className="sa-tutorial-frame"><iframe src={`${embed}?rel=0`} title={`آموزش ${name}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; web-share" allowFullScreen/></div>
  :<button type="button" className="sa-tutorial-link" onClick={()=>setOpen(true)} aria-expanded={false}><FitIcon name="play" size={16}/> پخش ویدیوی آموزشی</button>}</div>;
}
