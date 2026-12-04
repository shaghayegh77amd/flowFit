import Link from 'next/link';
import {FitIcon} from '@/components/ui/FitIcon';
import type {MealOption} from '@/lib/catalog';
import {faNumber} from '@/lib/student/dates';

/** Coach image when provided; otherwise a neutral meal badge (never a stock food photo). */
export function FoodThumb({food,icon,size='md'}:{food:Pick<MealOption,'image_url'|'name'>;icon:string;size?:'md'|'lg'}){
 return food.image_url
  // eslint-disable-next-line @next/next/no-img-element -- coach-supplied HTTPS images from arbitrary hosts
  ?<img className={`sa-food-thumb ${size}`} src={food.image_url} alt={food.name} loading="lazy" referrerPolicy="no-referrer"/>
  :<span className={`sa-food-thumb placeholder ${size}`} aria-hidden="true">{icon}</span>;
}

export function FoodCard({food,icon,index}:{food:MealOption;icon:string;index:number}){
 const hasRecipe=Boolean(food.recipe_steps.trim()||food.recipe_url);
 return <Link href={`/student/meals/food/${food.id}`} className="sa-food-card">
  <FoodThumb food={food} icon={icon}/>
  <span className="sa-food-body">
   <span className="sa-food-option">گزینه {faNumber(index+1)}</span>
   <b>{food.name}</b>
   <span className="sa-food-portion"><FitIcon name="target" size={13}/> {food.portion||'مقدار در جزئیات'}</span>
   <span className="sa-food-tags">
    {food.max_per_week&&<span className="sa-tag peach">حداکثر {faNumber(food.max_per_week)} بار در هفته</span>}
    {hasRecipe&&<span className="sa-tag">دستور پخت</span>}
    {food.instagram_url&&<span className="sa-tag">ویدیوی اینستاگرام</span>}
   </span>
  </span>
  <FitIcon name="chevron" size={16} className="sa-food-chevron"/>
 </Link>;
}
