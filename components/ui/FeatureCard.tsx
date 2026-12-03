import Link from 'next/link';
import {FitIcon} from './FitIcon';
import {FoodArt} from './FoodArt';
export function FeatureCard({kind,title,description,href,detail}:{kind:'food'|'workout';title:string;description:string;href:string;detail:string}){
 return <Link className={`v2-feature-card v2-feature-${kind}`} href={href}>
  <div className="v2-feature-copy"><span className="v2-feature-index">{kind==='food'?'NUTRITION / 01':'TRAINING / 02'}</span><h2>{title}</h2><p>{description}</p><span className="v2-feature-cta">{detail} <FitIcon name="arrow-left" size={17}/></span></div>
  <div className="v2-feature-illustration" aria-hidden="true">{kind==='food'?<FoodArt size={145}/>:<div className="v2-weight-art"><span/><b/><i/><em/></div>}</div>
 </Link>;
}
