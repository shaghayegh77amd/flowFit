'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {FitIcon} from '@/components/ui/FitIcon';
export type NavLink = {href:string;label:string;icon:string};
// Student detail and program pages live under the coach home in the navigation.
const isActive=(pathname:string,href:string)=>href==='/coach'?pathname==='/coach'||pathname.startsWith('/coach/students'):href==='/student'?pathname==='/student':pathname===href||pathname.startsWith(href+'/');
export function NavLinks({items,vertical=false}:{items:NavLink[];vertical?:boolean}){
 const pathname=usePathname();
 return <nav aria-label="ناوبری اصلی" className={vertical?'nav-links vertical':'nav-links'}>{items.map(x=>{
  const active=!x.href.includes('#')&&isActive(pathname,x.href);
  const iconName=x.href.includes("library")?"book":x.href.includes("reviews")||x.href.includes("form-check")?"video":x.href.includes("meals")?"food":x.href.includes("workouts")?"dumbbell":x.href.includes("progress")?"chart":x.href.includes("check-in")?"calendar":x.href.includes("profile")?"user":x.href==='/coach'?"users":"home";
  return <Link key={x.href} href={x.href} aria-current={active?'page':undefined} className={active?'active':''}><span className="nav-icon" aria-hidden="true"><FitIcon name={iconName} size={21}/></span><span>{x.label}</span></Link>;
 })}</nav>;
}
