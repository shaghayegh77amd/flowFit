'use client';
import {FitIcon} from '@/components/ui/FitIcon';
import {relativeWeekLabel,shiftWeek,weekRangeLabel} from '@/lib/student/dates';

export function WeekSwitcher({week,onChange,disabled}:{week:string;onChange:(w:string)=>void;disabled?:boolean}){
 return <div className="sa-week-switcher" role="group" aria-label="انتخاب هفته">
  <button type="button" className="sa-icon-button" disabled={disabled} onClick={()=>onChange(shiftWeek(week,-1))} aria-label="هفته قبل"><FitIcon name="arrow" size={18}/></button>
  <div className="sa-week-label" aria-live="polite"><b>{relativeWeekLabel(week)}</b><small>{weekRangeLabel(week)}</small></div>
  <button type="button" className="sa-icon-button" disabled={disabled} onClick={()=>onChange(shiftWeek(week,1))} aria-label="هفته بعد"><FitIcon name="arrow-left" size={18}/></button>
 </div>;
}
