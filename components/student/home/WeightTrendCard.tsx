'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {daysBetween,faNumber,shortDate} from '@/lib/student/dates';
import {weightWindow,type WeightPoint} from '@/lib/student/progress';
import {FitIcon} from '@/components/ui/FitIcon';
import {WeightEntryForm} from './WeightEntry';

type Range=28|90|'all';
const RANGES:{key:Range;label:string}[]=[{key:28,label:'۴ هفته'},{key:90,label:'۳ ماه'},{key:'all',label:'همه'}];
const SOURCE:Record<WeightPoint['source'],string>={profile:'پرسشنامه اولیه','check-in':'چک‌این ماهانه',weekly:'ثبت هفتگی'};

/**
 * Compact weight trend from saved values only (onboarding, check-ins, weekly weigh-ins).
 * x is proportional to real dates; no smoothing, no projection. One point shows the value
 * without implying a trend. The change is described neutrally; it is called "in line with
 * your goal" only when the student's own goal states a direction.
 */
export function WeightTrendCard({points,today,goal,goalDirection,canRecord}:{points:WeightPoint[];today:string;goal:string;goalDirection:'lose'|'gain'|null;canRecord:boolean}){
 const span=points.length>1?daysBetween(points[0].date,points.at(-1)!.date):0;
 const available=RANGES.filter(r=>r.key==='all'||(span>r.key&&weightWindow(points,today,r.key).length>=2));
 const [range,setRange]=useState<Range>(available.some(r=>r.key===90)&&span>180?90:'all');
 const [adding,setAdding]=useState(false);
 const shown=useMemo(()=>weightWindow(points,today,range),[points,today,range]);
 const current=points.at(-1),previous=points.at(-2);
 const delta=current&&previous?Math.round((current.weight-previous.weight)*10)/10:null;
 const aligned=delta!==null&&delta!==0&&goalDirection!==null&&((goalDirection==='lose')===(delta<0));

 return <section className="hm-weight sa-card" aria-labelledby="hm-weight-title">
  <header className="hm-card-head">
   <div><span className="hm-label" id="hm-weight-title">روند وزن</span>
    {current?<p className="hm-weight-now"><b>{faNumber(current.weight)}</b> <small>کیلوگرم</small></p>:<p className="hm-weight-now empty">—</p>}
    {current&&<small className="sa-muted-small">{shortDate(current.date)} · {SOURCE[current.source]}</small>}
   </div>
   {canRecord&&!adding&&<button type="button" className="secondary small" onClick={()=>setAdding(true)}><FitIcon name="plus" size={15}/> ثبت وزن</button>}
  </header>
  {adding&&<WeightEntryForm lastWeight={current?.weight??null} compact onDone={()=>setAdding(false)}/>}
  {points.length>=2?<>
   <TrendSvg points={shown.length>=2?shown:points}/>
   <div className="hm-weight-foot">
    <span>قبلی: <b>{faNumber(previous!.weight)}</b> · {shortDate(previous!.date)}</span>
    {delta!==null&&<span className={`hm-delta ${aligned?'aligned':''}`}>{delta===0?'بدون تغییر':`${faNumber(Math.abs(delta))} کیلوگرم ${delta<0?'کمتر':'بیشتر'}`}{aligned&&' · هم‌سو با هدفت'}</span>}
   </div>
   {available.length>1&&<div className="hm-segmented" role="group" aria-label="بازه نمودار">{available.map(r=><button key={String(r.key)} type="button" aria-pressed={range===r.key} onClick={()=>setRange(r.key)}>{r.label}</button>)}</div>}
  </>:<p className="hm-empty-note">{points.length?'برای دیدن روند، ثبت بعدی لازمه. یک عدد هنوز روند نیست.':'هنوز وزنی ثبت نشده.'}</p>}
  <footer className="hm-weight-goal">{goal?<span><FitIcon name="target" size={13}/> هدف تو: {goal}</span>:<span/>}<Link className="sa-text-link" href="/student/progress">جزئیات <FitIcon name="arrow-left" size={13}/></Link></footer>
 </section>;
}

function TrendSvg({points}:{points:WeightPoint[]}){
 const W=320,H=104,P={t:14,r:10,b:22,l:10};
 const t0=Date.parse(points[0].date),t1=Date.parse(points.at(-1)!.date),dt=Math.max(1,t1-t0);
 const ws=points.map(p=>p.weight),lo=Math.min(...ws),hi=Math.max(...ws);
 // At least a 2 kg window so small day-to-day noise is not drawn as a dramatic swing.
 const pad=Math.max(0,(2-(hi-lo))/2),min=lo-pad-0.3,max=hi+pad+0.3;
 // Time runs right → left, matching the RTL reading order of the other charts.
 const x=(d:string)=>W-P.r-((Date.parse(d)-t0)/dt)*(W-P.l-P.r);
 const y=(w:number)=>P.t+((max-w)/(max-min))*(H-P.t-P.b);
 const line=points.map((p,i)=>`${i?'L':'M'}${x(p.date).toFixed(1)},${y(p.weight).toFixed(1)}`).join(' ');
 const area=`${line} L${x(points.at(-1)!.date).toFixed(1)},${H-P.b} L${x(points[0].date).toFixed(1)},${H-P.b} Z`;
 const last=points.at(-1)!;
 const label=`نمودار وزن: ${points.map(p=>`${shortDate(p.date)} ${faNumber(p.weight)} کیلوگرم`).join('، ')}`;
 return <figure className="hm-trend"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
  <defs><linearGradient id="hm-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#694AD6" stopOpacity=".16"/><stop offset="1" stopColor="#694AD6" stopOpacity="0"/></linearGradient></defs>
  <line x1={P.l} x2={W-P.r} y1={H-P.b} y2={H-P.b} className="hm-trend-base"/>
  <path d={area} fill="url(#hm-trend-fill)"/>
  <path d={line} className="hm-trend-line" pathLength={1}/>
  {points.map((p,i)=>i<points.length-1&&points.length<=16&&<circle key={p.date} cx={x(p.date)} cy={y(p.weight)} r={2.6} className="hm-trend-dot"/>)}
  <circle cx={x(last.date)} cy={y(last.weight)} r={5} className="hm-trend-last"/>
  <text x={W-P.r} y={H-6} textAnchor="end" className="hm-trend-axis">{shortDate(points[0].date)}</text>
  <text x={P.l} y={H-6} textAnchor="start" className="hm-trend-axis">{shortDate(last.date)}</text>
 </svg></figure>;
}
