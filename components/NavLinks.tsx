'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {FitIcon} from '@/components/ui/FitIcon';
export type NavLink = {href:string;label:string;icon:string};
export function NavLinks({items,vertical=false}:{items:NavLink[];vertical?:boolean}){
 const pathname=usePathname();
 return <nav aria-label="ناوبری اصلی" className={vertical?'nav-links vertical':'nav-links'}>{items.map(x=>{
  const path=x.href.split('#')[0];const active=!x.href.includes('#') && (pathname===path||(path!=='/coach'&&path!=='/student'&&pathname.startsWith(path+'/')));
  const iconName=x.href.includes("library")?"book":x.href.includes("reviews")||x.href.includes("form-check")?"video":x.href.includes("meals")?"food":x.href.includes("workouts")?"dumbbell":x.href.includes("progress")?"chart":x.href.includes("check-in")?"calendar":x.href.includes("profile")||x.href.includes("#students")?"user":"home";
  return <Link key={x.href} href={x.href} aria-current={active?'page':undefined} className={active?'active':''}><span className="nav-icon" aria-hidden="true"><FitIcon name={iconName} size={21}/></span><span>{x.label}</span></Link>;
 })}</nav>;
}
