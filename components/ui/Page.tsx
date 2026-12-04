import Link from 'next/link';
import type {ComponentProps,ReactNode} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';

type IconName = ComponentProps<typeof FitIcon>['name'];

export function PageHeader({eyebrow,title,subtitle,back,action}:{eyebrow?:string;title:ReactNode;subtitle?:ReactNode;back?:{href:string;label:string};action?:ReactNode}){
 return <header className="sa-page-head">
  {back&&<Link className="sa-back" href={back.href}><FitIcon name="arrow" size={16}/> {back.label}</Link>}
  <div className="sa-page-head-row"><div className="sa-page-head-copy">{eyebrow&&<span className="sa-eyebrow">{eyebrow}</span>}<h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action&&<div className="sa-page-head-action">{action}</div>}</div>
 </header>;
}

export function EmptyState({icon,title,children,action,tone='violet'}:{icon:IconName;title:string;children?:ReactNode;action?:ReactNode;tone?:'violet'|'peach'|'mint'}){
 return <section className={`sa-empty sa-tone-${tone}`}><span className="sa-empty-icon" aria-hidden="true"><FitIcon name={icon} size={28}/></span><h2>{title}</h2>{children&&<div className="sa-empty-text">{children}</div>}{action&&<div className="sa-empty-action">{action}</div>}</section>;
}

export function Notice({tone='info',icon='bell',title,children,action}:{tone?:'info'|'warn'|'success'|'peach';icon?:IconName;title:string;children?:ReactNode;action?:ReactNode}){
 return <section className={`sa-notice sa-notice-${tone}`} role={tone==='warn'?'status':undefined}><span className="sa-notice-icon" aria-hidden="true"><FitIcon name={icon} size={20}/></span><div className="sa-notice-copy"><b>{title}</b>{children&&<div>{children}</div>}</div>{action&&<div className="sa-notice-action">{action}</div>}</section>;
}

export function StatTile({icon,label,value,unit,hint}:{icon:IconName;label:string;value:ReactNode;unit?:string;hint?:ReactNode}){
 return <div className="sa-stat"><span className="sa-stat-icon" aria-hidden="true"><FitIcon name={icon} size={19}/></span><span className="sa-stat-label">{label}</span><strong className="sa-stat-value">{value}{unit&&<small> {unit}</small>}</strong>{hint&&<span className="sa-stat-hint">{hint}</span>}</div>;
}

export function SectionTitle({title,action,id}:{title:string;action?:ReactNode;id?:string}){
 return <div className="sa-section-title" id={id}><h2>{title}</h2>{action}</div>;
}

export function Skeleton({lines=3,tall=false}:{lines?:number;tall?:boolean}){
 return <div className={`sa-skeleton-card ${tall?'tall':''}`} aria-hidden="true">{Array.from({length:lines},(_,i)=><span key={i} className="sa-skeleton-line" style={{width:`${92-i*17}%`}}/>)}</div>;
}

/** Keeps plain-text coach content readable: one paragraph / list item per line. */
export function splitLines(text:string){return text.split(/\r?\n/).map(s=>s.replace(/^\s*(?:[-•*]|\d+[.)\-]|[۰-۹]+[.)\-])\s*/,'').trim()).filter(Boolean);}
