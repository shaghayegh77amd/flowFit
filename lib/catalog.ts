export const MEALS = [
  { key: 'breakfast', title: 'صبحانه', icon:'☀️' },
  { key: 'snack1', title: 'میان‌وعده اول', icon:'🍎' },
  { key: 'lunch', title: 'ناهار', icon:'🥗' },
  { key: 'snack2', title: 'میان‌وعده دوم', icon:'🍊' },
  { key: 'dinner', title: 'شام', icon:'🌙' },
  { key: 'preworkout', title: 'اطراف تمرین', icon:'⚡' },
] as const;
export const DAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
export const EXERCISE_CATEGORIES = [
  {key:'warmup',title:'گرم‌کردن'}, {key:'mobility',title:'موبیلیتی / اصلاحی'},
  {key:'main',title:'حرکات اصلی'}, {key:'cooldown',title:'سردکردن'},
] as const;
export type MealType = typeof MEALS[number]['key'];
export type ExerciseCategory = typeof EXERCISE_CATEGORIES[number]['key'];
export type MealOption = {id:string;program_id:string;meal_type:MealType;name:string;portion:string;instructions:string;recipe_url:string|null;instagram_url:string|null;max_per_week:number|null};
export type WorkoutExercise = {id:string;program_id:string;day_index:number;sort_order:number;name_fa:string;name_en:string;sets:number;reps:string;instructions:string;video_url:string|null;category:ExerciseCategory;rest_seconds:number|null};
export type LibraryFood = {id:string;name:string;portion:string;instructions:string;recipe_url:string|null;instagram_url:string|null};
export type LibraryExercise = {id:string;name_fa:string;name_en:string;instructions:string;video_url:string|null;category:ExerciseCategory};
export const mealName = (key:string) => MEALS.find(x=>x.key===key)?.title ?? key;
export const dayName = (n:number) => DAYS[n] ?? `روز ${n+1}`;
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
