'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import {FitIcon} from '@/components/ui/FitIcon';
import {EXERCISE_CATEGORIES,MEALS,type LibraryExercise,type LibraryFood,validHttpUrl} from '@/lib/catalog';
import {AnimationPicker} from '@/components/coach/builder/AnimationPicker';

export type EditorTarget =
 | {kind:'food';mode:'edit';item:LibraryFood}
 | {kind:'exercise';mode:'edit';item:LibraryExercise}
 | {kind:'food'|'exercise';mode:'new'}
 /** A coach-owned copy of a FitFlow starter item; the shipped original is never modified. */
 | {kind:'food';mode:'copy';seedKey:string;item:Partial<LibraryFood>}
 | {kind:'exercise';mode:'copy';seedKey:string;item:Partial<LibraryExercise>};

type Values = Record<string,string>;
type Field = {name:string;label:string;kind?:'text'|'textarea'|'url'|'select'|'animation';rows?:number;max:number;required?:boolean;extended?:boolean;dir?:'ltr';placeholder?:string;hint?:string;options?:{value:string;label:string}[];half?:boolean};

const FOOD_FIELDS:Field[]=[
 {name:'name',label:'نام غذا',required:true,max:120,placeholder:'مثلاً مرغ گریل لیمویی',half:true},
 {name:'meal_type',label:'دسته / وعده پیشنهادی',kind:'select',max:20,extended:true,half:true,options:[{value:'',label:'بدون دسته'},...MEALS.map(m=>({value:m.key,label:m.title}))]},
 {name:'portion',label:'اندازه سهم پیشنهادی',kind:'textarea',rows:2,max:300,placeholder:'مثلاً ۱۵۰ گرم مرغ + ۱۰۰ گرم برنج',hint:'در هر برنامه، مقدار نهایی را برای همان شاگرد تنظیم می‌کنی.'},
 {name:'description',label:'توضیح کوتاه',kind:'textarea',rows:2,max:1000,extended:true},
 {name:'ingredients',label:'مواد لازم و مقدارها',kind:'textarea',rows:4,max:2000,extended:true,placeholder:'هر مورد در یک خط\n۱۵۰ گرم سینه مرغ\nآب نصف لیمو'},
 {name:'instructions',label:'طرز تهیه / دستور پخت',kind:'textarea',rows:4,max:4000},
 {name:'image_url',label:'لینک تصویر غذا',kind:'url',max:2000,extended:true,dir:'ltr',placeholder:'https://…'},
 {name:'recipe_url',label:'لینک دستور پخت',kind:'url',max:2000,dir:'ltr',placeholder:'https://…'},
 {name:'instagram_url',label:'لینک ویدیوی اینستاگرام',kind:'url',max:2000,dir:'ltr',placeholder:'https://www.instagram.com/reel/…'},
];
const EXERCISE_FIELDS:Field[]=[
 {name:'name_fa',label:'نام فارسی',required:true,max:120,placeholder:'مثلاً پرس پا',half:true},
 {name:'name_en',label:'نام انگلیسی',max:120,dir:'ltr',placeholder:'Leg Press',half:true},
 {name:'category',label:'بخش تمرین',kind:'select',max:20,half:true,options:EXERCISE_CATEGORIES.map(c=>({value:c.key,label:c.title}))},
 {name:'muscle',label:'عضلات هدف',max:120,extended:true,half:true,placeholder:'مثلاً چهارسر ران، باسن'},
 {name:'equipment',label:'تجهیزات',max:120,extended:true,placeholder:'مثلاً دستگاه، دمبل، بدون وسیله'},
 {name:'description',label:'توضیح کوتاه',kind:'textarea',rows:2,max:1000,extended:true},
 {name:'instructions',label:'نکات اجرای صحیح',kind:'textarea',rows:4,max:4000},
 {name:'animation_key',label:'انیمیشن آموزشی',kind:'animation',max:80},
 {name:'image_url',label:'لینک تصویر یا تامبنیل',kind:'url',max:2000,extended:true,dir:'ltr',placeholder:'https://…'},
];

const toValues=(fields:Field[],item:Record<string,unknown>|undefined,kind:'food'|'exercise'):Values=>Object.fromEntries(fields.map(f=>{
 let v=item?.[f.name];
 // Imported foods show their source text as the portion until the coach sets one.
 if(f.name==='portion'&&!v&&typeof item?.source_text==='string')v=item.source_text;
 return [f.name,v===null||v===undefined?(f.name==='category'&&kind==='exercise'?'main':''):String(v)];
}));

export function LibraryEditor({target,extended,coachId,onClose,onSaved}:{target:EditorTarget;extended:boolean;coachId:string;onClose:()=>void;onSaved:(row:LibraryFood|LibraryExercise,verb:'created'|'updated')=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const fields=(target.kind==='food'?FOOD_FIELDS:EXERCISE_FIELDS).filter(f=>extended||!f.extended);
 const initial=useMemo(()=>toValues(fields,'item' in target?target.item as Record<string,unknown>:undefined,target.kind),
  // The form is mounted per target; recomputing on every render would reset typing.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  []);
 const [values,setValues]=useState<Values>(initial),[errors,setErrors]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const dirty=fields.some(f=>(values[f.name]??'')!==(initial[f.name]??''));
 const title=target.mode==='edit'?(target.kind==='food'?'ویرایش غذا':'ویرایش حرکت'):target.mode==='copy'?'کپی در کتابخانه من':(target.kind==='food'?'غذای جدید':'حرکت جدید');

 useEffect(()=>{const d=dialog.current;if(d&&!d.open){d.showModal();d.querySelector<HTMLElement>('.lib-fields [name]')?.focus();}return()=>{if(d?.open)d.close();};},[]);
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>e.preventDefault();window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);

 function requestClose(){
  if(busy)return;
  if(dirty&&!window.confirm('تغییرات ذخیره‌نشده کنار گذاشته شود؟'))return;
  onClose();
 }
 function validate(){
  const found:Record<string,string>={};
  for(const f of fields){
   const v=(values[f.name]??'').trim();
   if(f.required&&v.length<2)found[f.name]='حداقل ۲ حرف وارد کن.';
   else if(v.length>f.max)found[f.name]=`حداکثر ${f.max.toLocaleString('fa-IR')} کاراکتر.`;
   else if(f.kind==='url'&&v&&!validHttpUrl(v))found[f.name]='لینک باید کامل و با https:// شروع شود.';
  }
  return found;
 }
 async function save(e:React.FormEvent){
  e.preventDefault();setError('');
  const found=validate();setErrors(found);
  const first=Object.keys(found)[0];
  if(first){dialog.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();return;}
  const payload:Record<string,string|null>={};
  for(const f of fields){
   const v=(values[f.name]??'').trim();
   // animation_key is only sent when set or changed, so the form also works before migration 0010.
   if(f.kind==='animation'){if(target.mode==='edit'?v!==(initial[f.name]??''):Boolean(v))payload[f.name]=v||null;continue;}
   payload[f.name]=f.kind==='url'?validHttpUrl(v):f.name==='meal_type'?(v||null):v;
  }
  if(extended)payload.updated_at=new Date().toISOString();
  setBusy(true);
  const table=target.kind==='food'?'coach_food_library':'coach_exercise_library';
  const db=createClient();
  const result=target.mode==='edit'
   ?await db.from(table).update(payload).eq('id',target.item.id).eq('coach_id',coachId).select().maybeSingle()
   :await db.from(table).insert({...payload,coach_id:coachId,...(target.mode==='copy'?{external_key:target.seedKey}:{})}).select().single();
  setBusy(false);
  if(result.error){
   setError(result.error.code==='23505'?'این مورد قبلاً در کتابخانه‌ات کپی شده؛ نسخه خودت رو ویرایش کن.':`ذخیره انجام نشد. اتصال رو بررسی کن و دوباره تلاش کن. (${result.error.message})`);return;
  }
  // RLS hides rows the coach does not own: an update that matched nothing returns no row.
  if(!result.data){setError('این مورد پیدا نشد یا اجازه ویرایشش رو نداری. صفحه رو تازه کن.');return;}
  onSaved(result.data as LibraryFood|LibraryExercise,target.mode==='edit'?'updated':'created');
 }

 const image=validHttpUrl(values.image_url??'');
 return <dialog ref={dialog} className="lib-dialog" aria-labelledby="lib-dialog-title" onCancel={e=>{e.preventDefault();requestClose();}} onClick={e=>{if(e.target===e.currentTarget)requestClose();}}>
  <form className="lib-sheet" onSubmit={save} noValidate>
   <header className="lib-sheet-head"><div><span className="sa-eyebrow">{target.kind==='food'?'کتابخانه غذا':'کتابخانه تمرین'}</span><h2 id="lib-dialog-title">{title}</h2></div>
    <button type="button" className="sa-icon-button" aria-label="بستن" onClick={requestClose} disabled={busy}><FitIcon name="x" size={18}/></button></header>
   <div className="lib-sheet-body">
    {target.mode==='copy'&&<p className="sa-privacy"><FitIcon name="layers" size={15}/> این مورد از کتابخانه آماده FitFlow است. تغییرات فقط روی نسخه شخصی تو ذخیره می‌شه و نسخه اصلی دست نمی‌خوره.</p>}
    {target.mode==='edit'&&<p className="sa-privacy"><FitIcon name="shield" size={15}/> تغییرات فقط روی کتابخانه اعمال می‌شه؛ برنامه‌های ساخته‌شده و منتشرشده مقدارها و جزئیات خودشون رو نگه می‌دارن.</p>}
    {!extended&&<p className="sa-muted-small">فیلدهای تصویر، مواد لازم و دسته‌بندی بعد از اعمال migration شماره ۰۰۰۹ روی دیتابیس فعال می‌شن.</p>}
    <div className="lib-fields">{fields.map(f=>{const id=`lib-${f.name}`,err=errors[f.name],hint=f.hint?`${id}-hint`:'';
     const common={id,name:f.name,value:values[f.name]??'','aria-invalid':Boolean(err)||undefined,'aria-describedby':[hint,err?`${id}-err`:''].filter(Boolean).join(' ')||undefined,disabled:busy,
      onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>{const v=e.target.value;setValues(x=>({...x,[f.name]:v}));if(errors[f.name])setErrors(x=>{const n={...x};delete n[f.name];return n;});}};
     if(f.kind==='animation')return <div key={f.name} className="sa-field"><AnimationPicker id={id} value={values[f.name]??''} nameFa={values.name_fa??''} nameEn={values.name_en??''} onChange={v=>setValues(x=>({...x,[f.name]:v}))}/></div>;
     return <div key={f.name} className={`sa-field ${f.half?'half':''}`}>
      <label htmlFor={id}>{f.label}{f.required&&<span className="pe-required" aria-hidden="true"> *</span>}</label>
      {f.kind==='textarea'?<textarea {...common} rows={f.rows} maxLength={f.max} placeholder={f.placeholder}/>
       :f.kind==='select'?<select {...common}>{f.options!.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
       :<input {...common} type={f.kind==='url'?'url':'text'} inputMode={f.kind==='url'?'url':undefined} dir={f.dir} maxLength={f.max} placeholder={f.placeholder} required={f.required} autoComplete="off"/>}
      {f.hint&&<span className="sa-field-hint" id={hint}>{f.hint}</span>}
      {err&&<span className="sa-field-error" id={`${id}-err`}>{err}</span>}
      {/* eslint-disable-next-line @next/next/no-img-element -- coach-supplied HTTPS image from any host */}
      {f.name==='image_url'&&image&&<img className="lib-image-preview" src={image} alt="پیش‌نمایش تصویر" referrerPolicy="no-referrer" loading="lazy"/>}
     </div>;})}</div>
    {error&&<p className="error" role="alert">{error}</p>}
   </div>
   <footer className="lib-sheet-foot"><span className="sa-muted-small" aria-live="polite">{busy?'در حال ذخیره…':dirty?'تغییرات ذخیره نشده':'بدون تغییر'}</span>
    <button type="button" className="secondary" onClick={requestClose} disabled={busy}>انصراف</button>
    <button type="submit" disabled={busy||(target.mode==='edit'&&!dirty)}>{busy?'در حال ذخیره…':target.mode==='edit'?'ذخیره تغییرات':'ذخیره در کتابخانه من'}</button></footer>
  </form>
 </dialog>;
}
