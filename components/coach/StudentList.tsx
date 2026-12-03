'use client';
import {useState} from 'react';
import Link from 'next/link';
type Student={id:string;full_name:string;program_title:string;status:'published'|'draft'|'new';last_check_in?:string};
export function StudentList({students}:{students:Student[]}){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<'all'|'new'|'draft'|'published'>('all');
 const shown=students.filter(x=>(filter==='all'||x.status===filter)&&x.full_name.includes(query.trim()));
 return <section className="card"><div className="row between"><div><h2>شاگردهای من</h2><p className="muted small-text">برای دیدن سابقه، برنامه‌ها و ساخت نسخه جدید روی یک شاگرد بزن.</p></div><span className="pill">{students.length} نفر</span></div>
  <div className="row section-sm"><label className="search-input"><span aria-hidden="true">⌕</span><input aria-label="جستجوی شاگرد" placeholder="جستجو با نام شاگرد..." value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="chip-row"><button className={filter==='all'?'chip active':'chip'} onClick={()=>setFilter('all')}>همه</button><button className={filter==='new'?'chip active':'chip'} onClick={()=>setFilter('new')}>جدید</button><button className={filter==='draft'?'chip active':'chip'} onClick={()=>setFilter('draft')}>پیش‌نویس</button><button className={filter==='published'?'chip active':'chip'} onClick={()=>setFilter('published')}>فعال</button></div></div>
  <div className="table-wrap"><table className="table"><thead><tr><th>نام شاگرد</th><th>آخرین برنامه</th><th>وضعیت</th><th>آخرین چک‌این</th><th></th></tr></thead><tbody>{shown.map(s=><tr key={s.id}><td><div className="row"><span className="avatar mini">{s.full_name.charAt(0)||'؟'}</span><b>{s.full_name}</b></div></td><td>{s.program_title}</td><td><span className={`pill ${s.status==='published'?'green':s.status==='draft'?'orange':''}`}>{s.status==='published'?'برنامه فعال':s.status==='draft'?'پیش‌نویس':'شاگرد جدید'}</span></td><td>{s.last_check_in??'—'}</td><td><Link className="button secondary small" href={`/coach/students/${s.id}`}>مشاهده ←</Link></td></tr>)}</tbody></table>{shown.length===0&&<div className="empty">شاگردی با این شرایط پیدا نشد.</div>}</div>
 </section>;
}
