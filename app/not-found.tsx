import Link from 'next/link';
import {Brand} from '@/components/ui/Brand';
import {FitIcon} from '@/components/ui/FitIcon';

export default function NotFound(){
 return <main className="auth-wrap"><section className="auth-card center">
  <div className="logo"><Brand/></div>
  <span className="sa-empty-icon" aria-hidden="true" style={{margin:'0 auto 12px'}}><FitIcon name="alert" size={26}/></span>
  <h1>این صفحه پیدا نشد</h1>
  <p className="muted">ممکنه لینک قدیمی باشه، یا این برنامه دیگه در دسترس تو نباشه.</p>
  <Link className="button block" href="/">بازگشت به FitFlow</Link>
 </section></main>;
}
