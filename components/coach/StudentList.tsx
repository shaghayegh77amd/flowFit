'use client';
import {useState} from 'react';
import Link from 'next/link';
import {FitIcon} from '@/components/ui/FitIcon';
type Student={id:string;full_name:string;program_title:string;status:'published'|'draft'|'new';last_check_in?:string};
const FILTERS=[{key:'all',label:'همه'},{key:'new',label:'بدون برنامه'},{key:'draft',label:'پیش‌نویس'},{key:'published',label:'برنامه فعال'}] as const;
const STATUS={published:{label:'برنامه فعال',tone:'green'},draft:{label:'پیش‌نویس',tone:'orange'},new:{label:'بدون برنامه',tone:''}} as const;
export function StudentList({students}:{students:Student[]}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<typeof FILTERS[number]['key']>('all');
 const q=query.trim().toLowerCase();
 const shown=students.filter(x=>(filter==='all'||x.status===filter)&&x.full_name.toLowerCase().includes(q));
 const count=(k:string)=>k==='all'?students.length:students.filter(s=>s.status===k).length;
 return <section className="sa-card cp-students" id="students" aria-labelledby="students-title">
  <div className="sa-row-between"><div><h2 id="students-title">شاگردهای من</h2><p className="sa-muted-small">برای دیدن پرسشنامه، چک‌این‌ها و برنامه‌ها روی شاگرد بزن.</p></div></div>
  {students.length>0&&<div className="cp-list-tools">
   <label className="cp-search"><FitIcon name="search" size={18}/><span className="sr-only">جستجوی شاگرد</span><input type="search" placeholder="جستجو با نام…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   <div className="cp-filters" role="group" aria-label="فیلتر وضعیت">{FILTERS.map(f=><button key={f.key} type="button" aria-pressed={filter===f.key} className={filter===f.key?'chip active':'chip'} onClick={()=>setFilter(f.key)}>{f.label} <span className="cp-count">{count(f.key).toLocaleString('fa-IR')}</span></button>)}</div>
  </div>}
  {students.length===0?<div className="cp-empty"><FitIcon name="users" size={26}/><b>هنوز شاگردی متصل نشده</b><p>با «دعوت شاگرد» یک لینک اختصاصی بساز و برای شاگرد بفرست. بعد از ثبت‌نام و تکمیل پرسشنامه، اینجا نمایش داده می‌شه.</p></div>
  :<ul className="cp-student-rows">
   <li className="cp-student-row head" aria-hidden="true"><span>شاگرد</span><span>آخرین برنامه</span><span>وضعیت</span><span>آخرین چک‌این</span></li>
   {shown.map(s=><li key={s.id}><Link className="cp-student-row" href={`/coach/students/${s.id}`}>
    <span className="cp-student-name"><span className="avatar mini" aria-hidden="true">{s.full_name.charAt(0)||'؟'}</span><b>{s.full_name}</b></span>
    <span className="cp-student-program">{s.program_title}</span>
    <span><span className={`pill ${STATUS[s.status].tone}`}>{STATUS[s.status].label}</span></span>
    <span className="cp-student-check"><span className="cp-mobile-label">آخرین چک‌این: </span>{s.last_check_in??'—'}</span>
    <FitIcon name="chevron" size={16} className="cp-row-chevron"/>
   </Link></li>)}
   {shown.length===0&&<li className="cp-empty small">شاگردی با این جستجو یا فیلتر پیدا نشد.</li>}
  </ul>}
 </section>;
}
