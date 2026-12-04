'use client';
import {useId,useState,type ReactNode} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {EXERCISE_CATEGORIES,MEALS,type MealType} from '@/lib/catalog';
import {fa,type ExerciseForm,type FieldErrors,type FoodForm} from './model';
import type {DraftItem} from './useProgramDraft';
import {AnimationPicker,AnimationThumb} from './AnimationPicker';

type Common={editable:boolean;expanded:boolean;errors?:FieldErrors;onToggle:()=>void;onRemove:()=>void;onFieldEdited:(field:string)=>void};

/** Label + control + inline error; the control gets its a11y wiring from `bind`. */
function useFields(errors:FieldErrors|undefined,onFieldEdited:(f:string)=>void){
 const uid=useId();
 const bind=(name:string)=>({id:`${uid}-${name}`,name,'aria-invalid':errors?.[name]?true:undefined,'aria-describedby':errors?.[name]?`${uid}-${name}-err`:undefined});
 const field=(name:string,label:ReactNode,control:ReactNode,opts:{className?:string;hint?:ReactNode;required?:boolean}={})=><div className={`sa-field pb-field ${opts.className??''}`}>
  <label htmlFor={`${uid}-${name}`}>{label}{opts.required&&<span className="pe-required" aria-hidden="true"> *</span>}</label>{control}
  {opts.hint&&!errors?.[name]&&<span className="sa-field-hint">{opts.hint}</span>}
  {errors?.[name]&&<span className="sa-field-error" id={`${uid}-${name}-err`}>{errors[name]}</span>}
 </div>;
 return {uid,bind,field,edited:onFieldEdited};
}

function Status({item}:{item:DraftItem<unknown>}){
 return item.isNew?<span className="sa-tag peach">جدید · ذخیره‌نشده</span>:item.dirty?<span className="pb-dirty">ذخیره‌نشده</span>:null;
}

export function RemovedCard({name,onRestore}:{name:string;onRestore:()=>void}){
 return <div className="pb-card removed"><FitIcon name="x" size={15}/><span>«{name||'بدون نام'}» با ذخیره، حذف می‌شود.</span><button type="button" className="quiet small" onClick={onRestore}><FitIcon name="refresh" size={14}/> بازگردانی</button></div>;
}

function CardActions({name,expanded,onToggle,onRemove,moreId,children}:{name:string;expanded:boolean;onToggle:()=>void;onRemove:()=>void;moreId:string;children?:ReactNode}){
 return <div className="pb-card-actions">{children}
  <button type="button" className={`quiet small ${expanded?'on':''}`} aria-expanded={expanded} aria-controls={moreId} onClick={onToggle} aria-label={`جزئیات بیشتر ${name}`}><FitIcon name="list" size={15}/><span>جزئیات</span></button>
  <button type="button" className="danger small" onClick={onRemove} aria-label={`حذف ${name}`}><FitIcon name="x" size={15}/></button>
 </div>;
}

/** A note field that stays a one-line link until it has content or the coach opens it. */
function NoteField({value,label,placeholder,open,inputProps,onOpen,onChange,field}:{value:string;label:string;placeholder:string;open:boolean;inputProps:Record<string,unknown>;onOpen:()=>void;onChange:(v:string)=>void;field:(name:string,label:ReactNode,control:ReactNode)=>ReactNode}){
 if(!value&&!open)return <button type="button" className="pb-add-note" onClick={onOpen}><FitIcon name="plus" size={13}/> {label}</button>;
 return field('instructions',label,<textarea {...inputProps} rows={2} maxLength={4000} value={value} placeholder={placeholder} autoFocus={open&&!value} onChange={e=>onChange(e.target.value)}/>);
}

export function FoodCard({item,onChange,...c}:Common&{item:DraftItem<FoodForm>;onChange:(patch:Partial<FoodForm>)=>void}){
 const f=item.form,{uid,bind,field,edited}=useFields(c.errors,c.onFieldEdited);
 const [noteOpen,setNoteOpen]=useState(false);
 const set=(k:keyof FoodForm)=>(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>{onChange({[k]:e.target.value} as Partial<FoodForm>);edited(k);};
 const moreId=`${uid}-more`,name=f.name||'غذای بدون نام';
 const general=c.errors?._;
 if(!c.editable)return <article className="pb-card readonly" id={`pb-item-${item.id}`}>
  <div className="pb-card-title"><b>{f.name}</b>{f.max_per_week&&<span className="pill orange">حداکثر {fa(Number(f.max_per_week))} بار در هفته</span>}</div>
  <p className="pb-card-portion"><FitIcon name="target" size={13}/> {f.portion||'مقدار ثبت نشده'}</p>
  {f.instructions&&<p className="pb-card-note">{f.instructions}</p>}
 </article>;
 return <article className={`pb-card ${item.isNew?'is-new':''} ${c.errors?'has-error':''}`} id={`pb-item-${item.id}`} aria-label={name}>
  <header className="pb-card-head">
   <div className="pb-card-title"><b>{name}</b><Status item={item}/>{f.max_per_week&&<span className="pill orange">حداکثر {fa(Number(f.max_per_week))} بار در هفته</span>}</div>
   <CardActions name={name} expanded={c.expanded} onToggle={c.onToggle} onRemove={c.onRemove} moreId={moreId}/>
  </header>
  {field('portion','مقدار تأییدشده',<input {...bind('portion')} value={f.portion} maxLength={300} placeholder="مثلاً ۱۵۰ گرم مرغ + ۱۲۰ گرم برنج پخته" onChange={set('portion')}/>,
   {required:true,hint:item.suggestedPortion!==undefined&&f.portion===item.suggestedPortion?'مقدار پیشنهادی کتابخانه است؛ برای این شاگرد بررسی و دقیق کن.':undefined})}
  <NoteField value={f.instructions} label="توضیح مربی" placeholder="نکات مصرف، جایگزین مجاز یا توضیح اختصاصی" open={noteOpen||c.expanded} inputProps={bind('instructions')} onOpen={()=>setNoteOpen(true)} onChange={v=>{onChange({instructions:v});edited('instructions');}} field={field}/>
  {general&&<p className="sa-field-error" role="alert">{general}</p>}
  {c.expanded&&<div className="pb-card-more" id={moreId}>
   <div className="pb-grid">
    {field('name','نام غذا',<input {...bind('name')} value={f.name} maxLength={120} onChange={set('name')}/>,{required:true,className:'span-2'})}
    {field('meal_type','وعده',<select {...bind('meal_type')} value={f.meal_type} onChange={e=>{onChange({meal_type:e.target.value as MealType});}}>{MEALS.map(m=><option key={m.key} value={m.key}>{m.title}</option>)}</select>,{hint:'تغییر وعده، گزینه را به آن وعده منتقل می‌کند.'})}
    {field('max_per_week','حداکثر در هفته',<input {...bind('max_per_week')} inputMode="numeric" value={f.max_per_week} placeholder="بدون محدودیت" onChange={set('max_per_week')}/>)}
    {field('ingredients','مواد لازم (هر مورد یک خط)',<textarea {...bind('ingredients')} rows={3} maxLength={2000} value={f.ingredients} onChange={set('ingredients')}/>,{className:'span-2'})}
    {field('recipe_steps','طرز تهیه (هر مرحله یک خط)',<textarea {...bind('recipe_steps')} rows={3} maxLength={4000} value={f.recipe_steps} onChange={set('recipe_steps')}/>,{className:'span-2'})}
    {field('image_url','لینک تصویر',<input {...bind('image_url')} dir="ltr" inputMode="url" value={f.image_url} placeholder="https://…" onChange={set('image_url')}/>,{className:'span-2'})}
    {field('recipe_url','لینک دستور پخت',<input {...bind('recipe_url')} dir="ltr" inputMode="url" value={f.recipe_url} placeholder="https://…" onChange={set('recipe_url')}/>)}
    {field('instagram_url','لینک اینستاگرام',<input {...bind('instagram_url')} dir="ltr" inputMode="url" value={f.instagram_url} placeholder="https://www.instagram.com/reel/…" onChange={set('instagram_url')}/>)}
   </div>
  </div>}
 </article>;
}

export function ExerciseCard({item,index,canUp,canDown,dayOptions,onMove,onMoveDay,onChange,...c}:Common&{item:DraftItem<ExerciseForm>;index:number;canUp:boolean;canDown:boolean;dayOptions:{value:number;label:string}[];onMove:(dir:-1|1)=>void;onMoveDay:(day:number)=>void;onChange:(patch:Partial<ExerciseForm>)=>void}){
 const f=item.form,{uid,bind,field,edited}=useFields(c.errors,c.onFieldEdited);
 const [noteOpen,setNoteOpen]=useState(false);
 const set=(k:keyof ExerciseForm)=>(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>{onChange({[k]:e.target.value} as Partial<ExerciseForm>);edited(k);};
 const moreId=`${uid}-more`,name=f.name_fa||'حرکت بدون نام';
 const general=c.errors?._;
 if(!c.editable)return <article className="pb-card readonly" id={`pb-item-${item.id}`}>
  <div className="pb-card-title"><span className="pe-row-index" aria-hidden="true">{fa(index+1)}</span><AnimationThumb animationKey={f.animation_key} nameEn={f.name_en} size={36}/><b>{f.name_fa}</b></div>
  <p className="pb-card-dose"><b>{f.sets?`${fa(Number(f.sets))} ست × `:''}<bdi>{f.reps}</bdi></b>{f.rest_seconds&&<span>، استراحت {fa(Number(f.rest_seconds))} ثانیه</span>}</p>
  {f.instructions&&<p className="pb-card-note">{f.instructions}</p>}
 </article>;
 return <article className={`pb-card ${item.isNew?'is-new':''} ${c.errors?'has-error':''}`} id={`pb-item-${item.id}`} aria-label={name}>
  <header className="pb-card-head">
   <div className="pb-card-title"><span className="pe-row-index" aria-hidden="true">{fa(index+1)}</span><AnimationThumb animationKey={f.animation_key} nameEn={f.name_en}/><span className="pb-card-names"><b>{name}</b>{f.name_en&&<small dir="ltr" lang="en">{f.name_en}</small>}</span><Status item={item}/></div>
   <CardActions name={name} expanded={c.expanded} onToggle={c.onToggle} onRemove={c.onRemove} moreId={moreId}>
    <span className="pb-move" role="group" aria-label={`ترتیب ${name}`}>
     <button type="button" className="quiet small" disabled={!canUp} onClick={()=>onMove(-1)} aria-label={`انتقال ${name} به بالا`}>▲</button>
     <button type="button" className="quiet small" disabled={!canDown} onClick={()=>onMove(1)} aria-label={`انتقال ${name} به پایین`}>▼</button>
    </span>
   </CardActions>
  </header>
  <div className="pb-dose">
   {field('sets','ست',<input {...bind('sets')} inputMode="numeric" value={f.sets} placeholder="—" onChange={set('sets')}/>)}
   {field('reps','تکرار / زمان',<input {...bind('reps')} value={f.reps} maxLength={60} placeholder="۱۲ یا ۴۵ ثانیه" onChange={set('reps')}/>,{required:true})}
   {field('rest_seconds','استراحت (ث)',<input {...bind('rest_seconds')} inputMode="numeric" value={f.rest_seconds} placeholder="—" onChange={set('rest_seconds')}/>)}
  </div>
  <NoteField value={f.instructions} label="نکات اجرا" placeholder="نکات فرم صحیح برای شاگرد" open={noteOpen||c.expanded} inputProps={bind('instructions')} onOpen={()=>setNoteOpen(true)} onChange={v=>{onChange({instructions:v});edited('instructions');}} field={field}/>
  {general&&<p className="sa-field-error" role="alert">{general}</p>}
  {c.expanded&&<div className="pb-card-more" id={moreId}>
   <div className="pb-grid">
    {field('name_fa','نام فارسی',<input {...bind('name_fa')} value={f.name_fa} maxLength={120} onChange={set('name_fa')}/>,{required:true})}
    {field('name_en','نام انگلیسی',<input {...bind('name_en')} dir="ltr" lang="en" value={f.name_en} maxLength={120} onChange={set('name_en')}/>)}
    {field('category','بخش تمرین',<select {...bind('category')} value={f.category} onChange={set('category')}>{EXERCISE_CATEGORIES.map(x=><option key={x.key} value={x.key}>{x.title}</option>)}</select>)}
    {field('day_index','روز',<select {...bind('day_index')} value={f.day_index} onChange={e=>onMoveDay(Number(e.target.value))}>{dayOptions.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select>,{hint:'تغییر روز، حرکت را به آخر آن روز منتقل می‌کند.'})}
    <div className="span-2"><AnimationPicker id={`${uid}-animation`} value={f.animation_key} nameFa={f.name_fa} nameEn={f.name_en} onChange={k=>{onChange({animation_key:k});edited('animation_key');}}/></div>
   </div>
  </div>}
 </article>;
}

