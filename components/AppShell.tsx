import Link from 'next/link';
import {signOut} from '@/lib/actions/auth';
import {NavLinks,type NavLink} from '@/components/NavLinks';
import {PWAInstallBanner} from '@/components/PWAInstallBanner';
const coachLinks:NavLink[]=[{href:'/coach',label:'داشبورد',icon:'◫'},{href:'/coach/library',label:'کتابخانه غذا و تمرین',icon:'▦'},{href:'/coach/reviews',label:'بررسی ویدیوها',icon:'▷'}];
const mobileCoachLinks:NavLink[]=[{href:'/coach',label:'خانه',icon:'⌂'},{href:'/coach#students',label:'شاگردها',icon:'◉'},{href:'/coach/library',label:'کتابخانه',icon:'▦'},{href:'/coach/reviews',label:'ویدیوها',icon:'▷'}];
const studentLinks:NavLink[]=[{href:'/student',label:'خانه',icon:'⌂'},{href:'/student/meals',label:'برنامه غذایی',icon:'♧'},{href:'/student/workouts',label:'تمرین‌ها',icon:'◇'},{href:'/student/progress',label:'پیشرفت',icon:'▥'},{href:'/student/check-in',label:'چک‌این',icon:'✓'},{href:'/student/form-check',label:'ویدیوهای من',icon:'▷'},{href:'/student/profile',label:'پروفایل',icon:'◉'}];
export function AppShell({role,name,children}:{role:'coach'|'student';name:string;children:React.ReactNode}){
 const isCoach=role==='coach',links=isCoach?coachLinks:studentLinks;
 return <div className={`shell ${isCoach?'coach-layout':'student-layout'}`}>
 {isCoach&&<aside className="sidebar"><div className="sidebar-brand"><Link href="/coach" className="brand"><span className="brand-mark">✦</span> FitFlow</Link><span>پنل مدیریت مربی</span></div><NavLinks vertical items={coachLinks}/><div className="sidebar-foot"><div className="sidebar-tip"><span>✧</span><b>کار کمتر، مربیگری بهتر</b><p>برنامه‌های پرتکرار رو از کتابخانه انتخاب کن.</p></div><p>FitFlow · نسخه آزمایشی</p></div></aside>}
 <div className="shell-content"><header className="topbar"><div className="topbar-left">{!isCoach&&<Link href="/student" className="brand"><span className="brand-mark">✦</span> FitFlow</Link>}{isCoach&&<div className="breadcrumbs"><span>فضای کاری مربی</span><b>FitFlow</b></div>}</div>
 <div className="topbar-center">{!isCoach&&<NavLinks items={studentLinks.slice(0,4)}/>}</div>
 <div className="topbar-right"><span className="avatar">{name?.trim()?.charAt(0)||'F'}</span><div className="user-info"><b>{name||'کاربر'}</b><small>{isCoach?'مربی':'شاگرد'}</small></div><form action={signOut}><button type="submit" className="quiet small" title="خروج از حساب">خروج</button></form></div></header>
 {children}
 <PWAInstallBanner/><footer className="footer">FitFlow · برنامه ورزشی و غذایی فقط طبق نظر مربی · اطلاعات تمرینی و سلامتی خصوصی هستند.</footer>
 </div>
 <div className="mobile-nav"><NavLinks items={isCoach?mobileCoachLinks:[studentLinks[0],studentLinks[1],studentLinks[2],studentLinks[3],studentLinks[6]]}/></div>
 </div>;
}
