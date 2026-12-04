import {ALL_FIELDS,activityLabel,locationLabel} from '@/lib/student/profile';
import {faNumber,timestampDate} from '@/lib/student/dates';
import {EmptyState} from '@/components/student/ui';

export type CheckInRow = {id:string;created_at:string;weight_kg:number|null;changes:Record<string,{from:unknown;to:unknown}>|null;notes:string;
 adherence_score:number|null;energy_score:number|null;goal_changed:boolean;goal_note:string;limits_changed:boolean;limits_note:string};

const LABELS:Record<string,string>={weight_kg:'وزن',...Object.fromEntries(ALL_FIELDS.map(f=>[f.name,f.label]))};
function show(field:string,v:unknown){
 if(v===null||v===undefined||v==='')return 'ثبت نشده';
 if(field==='training_location')return locationLabel(String(v));
 if(field==='activity_level')return activityLabel(String(v));
 if(typeof v==='number')return faNumber(v);
 return String(v);
}

/** Field-by-field "before → after" of each check-in, computed server-side on submit. */
export function CheckInChanges({row}:{row:CheckInRow}){
 const entries=Object.entries(row.changes??{});
 // Check-ins saved before structured summaries only carry the legacy flags.
 if(!entries.length&&(row.goal_changed||row.limits_changed))return <ul className="sa-change-list">
  {row.goal_changed&&<li><span>هدف</span><b>{row.goal_note}</b></li>}{row.limits_changed&&<li><span>محدودیت‌ها</span><b>{row.limits_note}</b></li>}</ul>;
 if(!entries.length)return <p className="sa-muted-small">بدون تغییر نسبت به دوره قبل.</p>;
 return <ul className="sa-change-list">{entries.map(([field,c])=><li key={field}><span>{LABELS[field]??field}</span><s>{show(field,c.from)}</s><b>{show(field,c.to)}</b></li>)}</ul>;
}

export function CheckInHistory({rows}:{rows:CheckInRow[]}){
 if(!rows.length)return <EmptyState icon="calendar" title="هنوز چک‌اینی ثبت نکردی">اولین چک‌این، تغییرات نسبت به پرسشنامه اولیه رو برای مربی ثبت می‌کنه.</EmptyState>;
 return <ol className="sa-checkin-history">{rows.map(r=><li key={r.id} className="sa-card"><div className="sa-row-between"><b>{timestampDate(r.created_at)}</b><span className="sa-tag">{r.weight_kg!==null?`${faNumber(Number(r.weight_kg))} کیلوگرم`:'وزن ثبت نشده'}</span></div>
  <CheckInChanges row={r}/>
  {(r.adherence_score||r.energy_score)&&<p className="sa-muted-small">{r.adherence_score?`پایبندی ${faNumber(r.adherence_score)} از ۵`:''}{r.adherence_score&&r.energy_score?' · ':''}{r.energy_score?`انرژی ${faNumber(r.energy_score)} از ۵`:''}</p>}
  {r.notes&&<p className="sa-quote">«{r.notes}»</p>}</li>)}</ol>;
}
