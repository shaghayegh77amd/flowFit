import Link from 'next/link';

/** The FitFlow wordmark; a link when `href` is given. */
export function Brand({href}:{href?:string}){
 const inner=<><span className="brand-mark" aria-hidden="true">✦</span> FitFlow</>;
 return href?<Link href={href} className="brand" aria-label="FitFlow — خانه">{inner}</Link>:<span className="brand">{inner}</span>;
}
