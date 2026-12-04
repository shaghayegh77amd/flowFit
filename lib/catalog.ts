export const MEALS = [
  { key: 'fasting', title: 'ناشتا', icon:'💧' },
  { key: 'breakfast', title: 'صبحانه', icon:'☀️' },
  { key: 'snack1', title: 'میان‌وعده اول', icon:'🍎' },
  { key: 'lunch', title: 'ناهار', icon:'🥗' },
  { key: 'snack2', title: 'میان‌وعده دوم', icon:'🍊' },
  { key: 'dinner', title: 'شام', icon:'🌙' },
  { key: 'preworkout', title: 'اطراف تمرین', icon:'⚡' },
  { key: 'bedtime', title: 'قبل خواب', icon:'🌿' },
] as const;
export const DAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
export const EXERCISE_CATEGORIES = [
  {key:'warmup',title:'گرم‌کردن'}, {key:'mobility',title:'موبیلیتی / اصلاحی'},
  {key:'main',title:'حرکات اصلی'}, {key:'cardio',title:'هوازی'}, {key:'cooldown',title:'سردکردن'},
] as const;
export type MealType = typeof MEALS[number]['key'];
export type ExerciseCategory = typeof EXERCISE_CATEGORIES[number]['key'];
export type MealOption = {id:string;program_id:string;meal_type:MealType;name:string;portion:string;instructions:string;recipe_url:string|null;instagram_url:string|null;max_per_week:number|null;image_url:string|null;ingredients:string;recipe_steps:string;source_text?:string;library_food_id?:string|null};
export type WorkoutDay = {program_id:string;day_index:number;title:string;description:string};
export type ProgramSummary = {id:string;title:string;coach_id:string;status:'draft'|'published';starts_on:string|null;ends_on:string|null;published_at:string|null;created_at:string;coach_notes?:string;source_document_date?:string|null};
export type WorkoutExercise = {id:string;program_id:string;day_index:number;sort_order:number;name_fa:string;name_en:string;sets:number|null;reps:string;instructions:string;category:ExerciseCategory;rest_seconds:number|null;per_side?:boolean;library_exercise_id?:string|null;
  /** Mascot animation id (lib/exerciseAnimations.ts); exists once migration 0010 is applied. */
  animation_key?:string|null};
/** Coach-owned library rows. Fields after `instagram_url` exist once migration 0009 is applied. */
export type LibraryFood = {id:string;name:string;portion:string;instructions:string;recipe_url:string|null;instagram_url:string|null;source_text?:string;external_key?:string|null;
  description?:string;ingredients?:string;image_url?:string|null;meal_type?:MealType|null};
export type LibraryExercise = {id:string;name_fa:string;name_en:string;instructions:string;category:ExerciseCategory;external_key?:string|null;
  description?:string;muscle?:string;equipment?:string;image_url?:string|null;animation_key?:string|null};
export const mealName = (key:string) => MEALS.find(x=>x.key===key)?.title ?? key;
export const dayName = (n:number) => DAYS[n] ?? `روز ${n+1}`;
/** Coach-given title of a workout day, or a neutral numbered fallback. */
export const workoutDayTitle = (days:Pick<WorkoutDay,'day_index'|'title'>[], index:number) => days.find(d=>d.day_index===index)?.title?.trim() || `روز تمرینی ${index+1}`;
export const exerciseCategoryName = (k:string) => EXERCISE_CATEGORIES.find(x=>x.key===k)?.title ?? k;
export function currentSaturday(date = new Date()) {
  const d = new Date(date.getFullYear(),date.getMonth(),date.getDate());
  d.setDate(d.getDate()-((d.getDay()+1)%7));
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function validHttpUrl(value:string) {
  if(!value.trim()) return null;
  try {const u = new URL(value.trim());return u.protocol==='https:'?u.toString():null;}catch{return null;}
}
export const persianDate = (s:string|Date) => new Date(s).toLocaleDateString('fa-IR',{year:'numeric',month:'long',day:'numeric'});
