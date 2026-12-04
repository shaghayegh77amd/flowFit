import Link from 'next/link';
import {signOut} from '@/lib/actions/auth';
import {NavLinks,type NavLink} from '@/components/NavLinks';
import {PWAInstallBanner} from '@/components/PWAInstallBanner';
import {Brand} from '@/components/ui/Brand';
import {FitIcon} from '@/components/ui/FitIcon';
import {getIdentity} from '@/lib/auth';
const coachLinks:NavLink[]=[{href:'/coach',label:'شاگردها و داشبورد',icon:'◫'},{href:'/coach/library',label:'کتابخانه غذا و تمرین',icon:'▦'},{href:'/coach/reviews',label:'بررسی ویدیوها',icon:'▷'}];
const mobileCoachLinks:NavLink[]=[{href:'/coach',label:'شاگردها',icon:'⌂'},{href:'/coach/library',label:'کتابخانه',icon:'▦'},{href:'/coach/reviews',label:'ویدیوها',icon:'▷'}];
const studentLinks:NavLink[]=[{href:'/student',label:'خانه',icon:'⌂'},{href:'/student/meals',label:'غذا',icon:'♧'},{href:'/student/workouts',label:'تمرین',icon:'◇'},{href:'/student/progress',label:'پیشرفت',icon:'▥'},{href:'/student/check-in',label:'چک‌این',icon:'✓'},{href:'/student/form-check',label:'ویدیوهای من',icon:'▷'},{href:'/student/profile',label:'پروفایل',icon:'◉'}];
const primaryStudentLinks=[studentLinks[0],studentLinks[1],studentLinks[2],studentLinks[3],studentLinks[6]];

function SignOut({compact=false}:{compact?:boolean}){
 return <form action={signOut} className={compact?'shell-signout compact':'shell-signout'}><button type="submit" className="quiet small" aria-label="خروج از حساب"><FitIcon name="logout" size={17}/><span>خروج</span></button></form>;
}

export async function AppShell({role,name,children,minimal=false}:{role:'coach'|'student';name:string;children:React.ReactNode;minimal?:boolean}){
 const isCoach=role==='coach';
 // Accounts that are both coach and student can jump between the two panels.
 const roles=(await getIdentity())?.roles;
 const other=isCoach?(roles?.student?{href:'/student',label:'پنل شاگرد'}:null):(roles?.coach?{href:'/coach',label:'پنل مربی'}:null);
 const switcher=other&&<Link href={other.href} className="button secondary small role-switch" title={`رفتن به ${other.label}`}><FitIcon name="refresh" size={15}/><span>{other.label}</span></Link>;
 const initial=name?.trim()?.charAt(0)||'F';
 if(minimal)return <div className="shell student-layout sa-minimal"><div className="shell-content"><header className="topbar"><div className="topbar-left"><Brand/></div><div className="topbar-right">{switcher}<SignOut/></div></header>{children}</div></div>;
 return <div className={`shell ${isCoach?'coach-layout':'student-layout'}`}>
 <a className="skip-link" href="#main">رفتن به محتوای اصلی</a>
 {isCoach&&<aside className="sidebar"><div className="sidebar-brand"><Brand href="/coach"/><span>پنل مربی</span></div><NavLinks vertical items={coachLinks}/><div className="sidebar-foot"><p>FitFlow · نسخه آزمایشی</p></div></aside>}
 <div className="shell-content"><header className="topbar">
  <div className="topbar-left"><span className={isCoach?'topbar-brand-mobile':''}><Brand href={isCoach?'/coach':'/student'}/></span></div>
  <div className="topbar-center">{!isCoach&&<NavLinks items={primaryStudentLinks}/>}</div>
  <div className="topbar-right">{switcher}
   {isCoach?<span className="topbar-user"><span className="avatar" aria-hidden="true">{initial}</span><span className="user-info"><b>{name||'کاربر'}</b><small>مربی</small></span></span>
    :<Link href="/student/profile" className="topbar-user" aria-label={`پروفایل ${name||''}`}><span className="avatar" aria-hidden="true">{initial}</span><span className="user-info"><b>{name||'کاربر'}</b><small>شاگرد</small></span></Link>}
   <SignOut compact={!isCoach}/></div></header>
 <div id="main" className="shell-main">{children}</div>
 <PWAInstallBanner/><footer className="footer">FitFlow · برنامه ورزشی و غذایی فقط طبق نظر مربی · اطلاعات تمرینی و سلامتی خصوصی هستند.</footer>
 </div>
 <div className="mobile-nav"><NavLinks items={isCoach?mobileCoachLinks:primaryStudentLinks}/></div>
 </div>;
}
