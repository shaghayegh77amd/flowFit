import {FitIcon} from '@/components/ui/FitIcon';
import {faNumber,isoDate,shortDate} from '@/lib/student/dates';
import {programPeriod} from '@/lib/student/progress';

/** Shows the coach-defined period; renders nothing when the coach set no dates. */
export function ProgramPeriodBadge({startsOn,endsOn,inverse=false}:{startsOn:string|null;endsOn:string|null;inverse?:boolean}){
 const period=programPeriod(startsOn,endsOn,isoDate(new Date()));
 if(!period)return null;
 const range=startsOn&&endsOn?`${shortDate(startsOn)} تا ${shortDate(endsOn)}`:startsOn?`از ${shortDate(startsOn)}`:`تا ${shortDate(endsOn!)}`;
 const state=period.state==='upcoming'?`شروع ${faNumber(period.days)} روز دیگه`:period.state==='ended'?'دوره تمام شده':period.days!==null&&period.days!==undefined?`${faNumber(period.days)} روز باقی‌مانده`:'در حال اجرا';
 return <span className={`sa-period ${inverse?'inverse':''} ${period.state}`}><FitIcon name="calendar" size={14}/> {range} · {state}</span>;
}
