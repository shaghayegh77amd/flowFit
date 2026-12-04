import {Skeleton} from '@/components/ui/Page';

export default function CoachLoading(){
 return <div className="shell coach-layout"><div className="shell-content"><main className="page sa-page coach-page" aria-busy="true" aria-label="در حال بارگذاری">
  <div className="sa-skeleton-head"><span className="sa-skeleton-line" style={{width:'22%'}}/><span className="sa-skeleton-line big" style={{width:'40%'}}/></div>
  <Skeleton lines={2}/>
  <div className="sa-two-col"><Skeleton lines={5} tall/><Skeleton lines={5} tall/></div>
  <span className="sr-only" role="status">در حال بارگذاری…</span>
 </main></div></div>;
}
