import {FitIcon} from '@/components/ui/FitIcon';
import {exerciseCategoryName,type MealOption,type WorkoutExercise} from '@/lib/catalog';

const fa=(n:number)=>n.toLocaleString('fa-IR');

/** One approved food option in the coach's list. */
export function FoodRow({option,editable,busy,active,onEdit,onRemove,onApprove}:{option:MealOption;editable:boolean;busy:boolean;active:boolean;onEdit:()=>void;onRemove:()=>void;onApprove:()=>void}){
 const review=option.review_status==='needs_review';
 return <article className={`pe-row ${active?'active':''} ${review?'review':''}`}>
  <div className="pe-row-main">
   <div className="pe-row-title"><b>{option.name}</b>{option.max_per_week&&<span className="pill orange">حداکثر {fa(option.max_per_week)} بار در هفته</span>}</div>
   <p className="pe-row-portion"><FitIcon name="target" size={13}/> {option.portion||'مقدار ثبت نشده'}</p>
   {option.instructions&&<p className="pe-row-note">{option.instructions}</p>}
   <div className="pe-row-meta">
    {(option.recipe_steps?.trim()||option.recipe_url)&&<span className="sa-tag">دستور پخت</span>}
    {option.instagram_url&&<span className="sa-tag">اینستاگرام</span>}
    {option.image_url&&<span className="sa-tag">تصویر</span>}
    {option.library_food_id&&<a href={`/coach/library#food-${option.library_food_id}`}>در کتابخانه ↗</a>}
   </div>
   {review&&<div className="review-box"><b><FitIcon name="alert" size={14}/> نیازمند بازبینی</b>{option.review_note&&<p className="small-text">{option.review_note}</p>}{editable&&<button className="small" disabled={busy} onClick={onApprove}>مقایسه کردم، تأیید</button>}</div>}
  </div>
  {editable&&<div className="pe-row-actions"><button type="button" className="secondary small" onClick={onEdit} aria-label={`ویرایش ${option.name}`}><FitIcon name="edit" size={15}/><span>ویرایش</span></button><button type="button" className="danger small" disabled={busy} onClick={onRemove} aria-label={`حذف ${option.name}`}><FitIcon name="x" size={15}/></button></div>}
 </article>;
}

/** One exercise of a workout day, with move up / down controls. */
export function ExerciseRow({exercise,index,count,editable,busy,active,onEdit,onRemove,onMove}:{exercise:WorkoutExercise;index:number;count:number;editable:boolean;busy:boolean;active:boolean;onEdit:()=>void;onRemove:()=>void;onMove:(dir:-1|1)=>void}){
 return <article className={`pe-row ${active?'active':''}`}>
  <span className="pe-row-index" aria-hidden="true">{fa(index+1)}</span>
  <div className="pe-row-main">
   <div className="pe-row-title"><b>{exercise.name_fa}</b><span className="sa-tag">{exerciseCategoryName(exercise.category||'main')}</span></div>
   {exercise.name_en&&<p className="pe-row-en" dir="ltr" lang="en">{exercise.name_en}</p>}
   <p className="pe-row-dose"><b>{exercise.sets!==null?`${fa(exercise.sets)} ست × `:''}<bdi>{exercise.reps}</bdi>{exercise.per_side?' · هر سمت':''}</b>{exercise.rest_seconds!==null&&<span> · استراحت {fa(exercise.rest_seconds)} ثانیه</span>}</p>
   {exercise.instructions&&<p className="pe-row-note">{exercise.instructions}</p>}
   <div className="pe-row-meta">{exercise.video_url?<a href={exercise.video_url} target="_blank" rel="noopener noreferrer"><FitIcon name="play" size={13}/> ویدیوی آموزشی</a>:<span className="pe-muted">بدون ویدیوی آموزشی</span>}{exercise.library_exercise_id&&<a href={`/coach/library#exercise-${exercise.library_exercise_id}`}>در کتابخانه ↗</a>}</div>
   {exercise.review_note&&<p className="review-box small-text"><FitIcon name="alert" size={14}/> {exercise.review_note}</p>}
  </div>
  {editable&&<div className="pe-row-actions">
   <div className="pe-move" role="group" aria-label={`ترتیب ${exercise.name_fa}`}><button type="button" className="quiet small" disabled={busy||index===0} onClick={()=>onMove(-1)} aria-label="انتقال به بالا">▲</button><button type="button" className="quiet small" disabled={busy||index===count-1} onClick={()=>onMove(1)} aria-label="انتقال به پایین">▼</button></div>
   <button type="button" className="secondary small" onClick={onEdit} aria-label={`ویرایش ${exercise.name_fa}`}><FitIcon name="edit" size={15}/><span>ویرایش</span></button><button type="button" className="danger small" disabled={busy} onClick={onRemove} aria-label={`حذف ${exercise.name_fa}`}><FitIcon name="x" size={15}/></button>
  </div>}
 </article>;
}
