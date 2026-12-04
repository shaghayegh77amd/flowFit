import {Skeleton} from '@/components/student/ui';

export default function StudentLoading(){
 return <div className="shell student-layout"><div className="shell-content"><main className="page sa-page" aria-busy="true" aria-label="در حال بارگذاری">
  <div className="sa-skeleton-head"><span className="sa-skeleton-line" style={{width:'30%'}}/><span className="sa-skeleton-line big" style={{width:'55%'}}/></div>
  <Skeleton lines={3} tall/>
  <div className="sa-two-col"><Skeleton lines={4}/><Skeleton lines={4}/></div>
  <span className="sr-only" role="status">در حال بارگذاری…</span>
 </main></div></div>;
}
