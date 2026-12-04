import {EXERCISE_CATEGORIES,type ExerciseCategory,type MealOption,type MealType,type WorkoutExercise,validHttpUrl} from '@/lib/catalog';
import {NO_ANIMATION,animationKeyFor} from '@/lib/exerciseAnimations';

/** Editable string form of a program row; number fields stay text so half-typed values survive. */
export type FoodForm={meal_type:MealType;name:string;portion:string;instructions:string;recipe_url:string;instagram_url:string;max_per_week:string;image_url:string;ingredients:string;recipe_steps:string};
/** animation_key: a mascot animation id, NO_ANIMATION ('none') when the coach removed it, '' when never set. */
export type ExerciseForm={day_index:number;sort_order:number;name_fa:string;name_en:string;sets:string;reps:string;instructions:string;animation_key:string;category:ExerciseCategory;rest_seconds:string};
export type FieldErrors=Record<string,string>;

export const fa=(n:number)=>n.toLocaleString('fa-IR');
export const emptyFood=(meal_type:MealType):FoodForm=>({meal_type,name:'',portion:'',instructions:'',recipe_url:'',instagram_url:'',max_per_week:'',image_url:'',ingredients:'',recipe_steps:''});
export const emptyExercise=(day_index:number,sort_order:number):ExerciseForm=>({day_index,sort_order,name_fa:'',name_en:'',sets:'3',reps:'',instructions:'',animation_key:'',category:'main',rest_seconds:''});
export const foodForm=(r:MealOption):FoodForm=>({meal_type:r.meal_type,name:r.name,portion:r.portion??'',instructions:r.instructions??'',recipe_url:r.recipe_url??'',instagram_url:r.instagram_url??'',max_per_week:r.max_per_week?.toString()??'',image_url:r.image_url??'',ingredients:r.ingredients??'',recipe_steps:r.recipe_steps??''});
export const exerciseForm=(r:WorkoutExercise):ExerciseForm=>({day_index:r.day_index,sort_order:r.sort_order,name_fa:r.name_fa,name_en:r.name_en??'',sets:r.sets?.toString()??'',reps:r.reps??'',instructions:r.instructions??'',animation_key:r.animation_key??'',category:r.category??'main',rest_seconds:r.rest_seconds?.toString()??''});
export const sameForm=<F extends object>(a:F,b:F)=>(Object.keys(a) as (keyof F)[]).every(k=>a[k]===b[k]);

const FA_DIGITS='۰۱۲۳۴۵۶۷۸۹',AR_DIGITS='٠١٢٣٤٥٦٧٨٩';
/** Persian and Arabic-Indic digits from mobile keyboards count as numbers. */
export const latinDigits=(s:string)=>s.replace(/[۰-۹٠-٩]/g,d=>String(FA_DIGITS.includes(d)?FA_DIGITS.indexOf(d):AR_DIGITS.indexOf(d))).trim();
function int(s:string){const t=latinDigits(s);if(!t)return null;const n=Number(t);return Number.isInteger(n)?n:NaN;}
const URL_ERROR='لینک باید کامل و با https:// شروع شود.';

export function foodPayload(f:FoodForm){
 const errors:FieldErrors={};
 if(!f.name.trim())errors.name='نام غذا الزامی است.';
 if(!f.portion.trim())errors.portion='مقدار تأییدشده برای این شاگرد الزامی است.';
 for(const k of ['recipe_url','instagram_url','image_url'] as const)if(f[k].trim()&&!validHttpUrl(f[k]))errors[k]=URL_ERROR;
 const cap=int(f.max_per_week);
 if(cap!==null&&(Number.isNaN(cap)||cap<1||cap>7))errors.max_per_week='عددی بین ۱ تا ۷، یا خالی برای بدون محدودیت.';
 return {errors,payload:{meal_type:f.meal_type,name:f.name.trim(),portion:f.portion.trim(),instructions:f.instructions.trim(),recipe_url:validHttpUrl(f.recipe_url),instagram_url:validHttpUrl(f.instagram_url),max_per_week:cap,image_url:validHttpUrl(f.image_url),ingredients:f.ingredients.trim(),recipe_steps:f.recipe_steps.trim()}};
}

export function exercisePayload(f:ExerciseForm){
 const errors:FieldErrors={};
 if(!f.name_fa.trim())errors.name_fa='نام حرکت الزامی است.';
 if(!f.reps.trim())errors.reps='تکرار یا مدت الزامی است.';
 const sets=int(f.sets),rest=int(f.rest_seconds);
 if(sets!==null&&(Number.isNaN(sets)||sets<0||sets>20))errors.sets='۰ تا ۲۰ (خالی یا ۰ برای حرکت زمانی).';
 if(rest!==null&&(Number.isNaN(rest)||rest<0||rest>900))errors.rest_seconds='۰ تا ۹۰۰ ثانیه.';
 return {errors,payload:{day_index:f.day_index,sort_order:f.sort_order,name_fa:f.name_fa.trim(),name_en:f.name_en.trim(),sets:sets||null,reps:f.reps.trim(),instructions:f.instructions.trim(),animation_key:f.animation_key||null,category:f.category,rest_seconds:rest}};
}
export type FoodPayload=ReturnType<typeof foodPayload>['payload'];
/** Animation the student will see for this form: an explicit key, else the legacy English-name match. */
export const formAnimationKey=(f:Pick<ExerciseForm,'animation_key'|'name_en'>)=>animationKeyFor({animation_key:f.animation_key||null,name_en:f.name_en});
/**
 * Insert body without a null animation_key, so adding exercises keeps working on a database where
 * migration 0010 has not been applied yet (the column default is NULL anyway).
 */
export function insertableExercise<P extends {animation_key:string|null}>(p:P){const {animation_key,...rest}=p;return animation_key===null?rest:p;}
export {NO_ANIMATION};
export type ExercisePayload=ReturnType<typeof exercisePayload>['payload'];

/** Keys whose saved value differs, so an update never rewrites columns the coach did not touch. */
export function changedFields<P extends object>(next:P,base:P):Partial<P>{
 return Object.fromEntries((Object.keys(next) as (keyof P)[]).filter(k=>next[k]!==base[k]).map(k=>[k,next[k]])) as Partial<P>;
}

const categoryRank=(c:string)=>{const i=EXERCISE_CATEGORIES.findIndex(x=>x.key===c);return i<0?EXERCISE_CATEGORIES.length:i;};
/** The order the student sees: grouped by workout section, then the coach's order. */
export const byStudentOrder=(a:{form:ExerciseForm},b:{form:ExerciseForm})=>categoryRank(a.form.category)-categoryRank(b.form.category)||a.form.sort_order-b.form.sort_order;

/** RFC 4122 v4 id; crypto.randomUUID is missing on plain-http LAN previews. */
export function newId(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
 return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
