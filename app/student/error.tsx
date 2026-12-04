'use client';
import Link from 'next/link';
import {FitIcon} from '@/components/ui/FitIcon';
import {isNetworkError,isSessionError} from '@/lib/student/errors';

export default function StudentError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 const session=isSessionError(error),offline=isNetworkError(error)||(typeof navigator!=='undefined'&&!navigator.onLine);
 return <main className="page sa-page sa-narrow"><section className="sa-empty sa-tone-peach" role="alert">
  <span className="sa-empty-icon" aria-hidden="true"><FitIcon name="alert" size={28}/></span>
  <h2>{session?'نشست ورود منقضی شده':offline?'اتصال برقرار نیست':'نمایش این صفحه ممکن نشد'}</h2>
  <div className="sa-empty-text">{session?'برای امنیت حسابت، دوباره وارد شو. اطلاعات ذخیره‌شده‌ات محفوظه.':offline?'اینترنت رو بررسی کن و دوباره تلاش کن. چیزی از اطلاعات ذخیره‌شده‌ات پاک نشده.':'یک خطای موقت رخ داد. دوباره تلاش کن؛ اگر تکرار شد، چند دقیقه بعد سر بزن.'}</div>
  <div className="sa-empty-action">{session?<Link className="button" href="/login">ورود دوباره</Link>:<button onClick={reset}><FitIcon name="refresh" size={16}/> تلاش دوباره</button>}<Link className="button secondary" href="/student">خانه</Link></div>
 </section></main>;
}
