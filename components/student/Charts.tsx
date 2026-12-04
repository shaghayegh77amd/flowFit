import {faNumber,shortDate} from '@/lib/student/dates';

/** Line chart of recorded weights. Points are exact saved values; no smoothing or trend line.
 * Time runs right → left to match the RTL reading order (and BarChart). */
export function WeightChart({points}:{points:{date:string;weight:number}[]}){
 const W=640,H=220,P={t:24,r:44,b:34,l:16};
 const ws=points.map(p=>p.weight),min=Math.floor(Math.min(...ws)-1),max=Math.ceil(Math.max(...ws)+1);
 const x=(i:number)=>points.length===1?(P.l+W-P.r)/2:W-P.r-(i*(W-P.l-P.r))/(points.length-1);
 const y=(w:number)=>P.t+((max-w)*(H-P.t-P.b))/(max-min||1);
 const ticks=[min,(min+max)/2,max];
 const label=`نمودار وزن: ${points.map(p=>`${shortDate(p.date)} ${faNumber(p.weight)} کیلوگرم`).join('، ')}`;
 return <figure className="sa-chart"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none">
  {ticks.map(t=><g key={t}><line x1={P.l} x2={W-P.r} y1={y(t)} y2={y(t)} className="sa-chart-grid"/><text x={W-P.r+8} y={y(t)+4} className="sa-chart-axis" textAnchor="start">{faNumber(t)}</text></g>)}
  {points.length>1&&<polyline className="sa-chart-line" points={points.map((p,i)=>`${x(i)},${y(p.weight)}`).join(' ')}/>}
  {points.map((p,i)=><g key={`${p.date}-${i}`}><circle cx={x(i)} cy={y(p.weight)} r={5} className="sa-chart-dot"/>
   {(points.length<=8||i===0||i===points.length-1)&&<text x={x(i)} y={H-10} className="sa-chart-axis" textAnchor="middle">{shortDate(p.date)}</text>}
   {(points.length<=6||i===points.length-1)&&<text x={x(i)} y={y(p.weight)-11} className="sa-chart-value" textAnchor="middle">{faNumber(p.weight)}</text>}</g>)}
 </svg></figure>;
}

/** Count per bucket (e.g. training days per week). */
export function BarChart({bars,unit}:{bars:{label:string;value:number;current?:boolean}[];unit:string}){
 const max=Math.max(1,...bars.map(b=>b.value));
 return <figure className="sa-bars" aria-label={bars.map(b=>`${b.label}: ${faNumber(b.value)} ${unit}`).join('، ')} role="img">
  {bars.map((b,i)=><div key={i} className={`sa-bar ${b.current?'current':''}`}><span className="sa-bar-value">{b.value?faNumber(b.value):''}</span><span className="sa-bar-track"><span style={{height:`${(b.value/max)*100}%`}}/></span><span className="sa-bar-label">{b.label}</span></div>)}
 </figure>;
}

/** Tiny inline trend of top weight per session. */
export function Sparkline({values}:{values:number[]}){
 if(values.length<2)return null;
 const W=96,H=28,min=Math.min(...values),max=Math.max(...values);
 const pts=values.map((v,i)=>`${(i*W)/(values.length-1)},${H-3-((v-min)*(H-6))/(max-min||1)}`).join(' ');
 return <svg className="sa-spark" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true"><polyline points={pts}/></svg>;
}
