'use client';
import {useCallback,useMemo,useState} from 'react';
import {createClient} from '@/lib/supabase/browser';
import type {MealOption,WorkoutDay,WorkoutExercise} from '@/lib/catalog';
import {changedFields,exerciseForm,exercisePayload,foodForm,foodPayload,insertableExercise,newId,sameForm,type ExerciseForm,type FieldErrors,type FoodForm} from './model';

export type DraftItem<F>={id:string;form:F;isNew:boolean;dirty:boolean;removed:boolean;saveToLibrary:boolean;suggestedPortion?:string};
type Added<F>={id:string;form:F;saveToLibrary:boolean;suggestedPortion?:string};
type DayInfo={title:string;description:string};
export type SaveResult={ok:true;saved:number}|{ok:false;invalid?:{kind:'food'|'exercise'|'day';id:string};message:string};

/**
 * Local working copy of one program table. Nothing reaches Supabase until `save()`:
 * edits are keyed by row id, so switching meals or days never loses typing.
 */
function useCollection<R extends {id:string},F extends object>(rows:R[],toForm:(r:R)=>F){
 const [edits,setEdits]=useState<Record<string,F>>({});
 const [added,setAdded]=useState<Added<F>[]>([]);
 const [removed,setRemoved]=useState<string[]>([]);
 const items=useMemo<DraftItem<F>[]>(()=>[
  ...rows.map(r=>({id:r.id,form:edits[r.id]??toForm(r),isNew:false,dirty:r.id in edits,removed:removed.includes(r.id),saveToLibrary:false})),
  ...added.map(a=>({id:a.id,form:a.form,isNew:true,dirty:true,removed:false,saveToLibrary:a.saveToLibrary,suggestedPortion:a.suggestedPortion})),
 ],[rows,edits,added,removed,toForm]);
 const updateMany=useCallback((patches:Record<string,Partial<F>>)=>{
  setAdded(list=>list.map(a=>patches[a.id]?{...a,form:{...a.form,...patches[a.id]}}:a));
  setEdits(e=>{
   const n={...e};
   for(const [id,patch] of Object.entries(patches)){
    const row=rows.find(r=>r.id===id);if(!row)continue;
    const base=toForm(row),next={...(n[id]??base),...patch};
    if(sameForm(next,base))delete n[id];else n[id]=next;
   }
   return n;
  });
 },[rows,toForm]);
 const add=useCallback((form:F,opts:{saveToLibrary?:boolean;suggestedPortion?:string}={})=>{const id=newId();setAdded(l=>[...l,{id,form,saveToLibrary:Boolean(opts.saveToLibrary),suggestedPortion:opts.suggestedPortion}]);return id;},[]);
 const remove=useCallback((id:string)=>{setAdded(l=>l.filter(a=>a.id!==id));if(rows.some(r=>r.id===id))setRemoved(r=>r.includes(id)?r:[...r,id]);},[rows]);
 const restore=useCallback((id:string)=>setRemoved(r=>r.filter(x=>x!==id)),[]);
 const reset=useCallback(()=>{setEdits({});setAdded([]);setRemoved([]);},[]);
 /** Clears drafts the server accepted; an edit typed while saving survives because it is a new object. */
 const settle=useCallback((done:{inserted:string[];updated:Record<string,F>;deleted:string[]})=>{
  setAdded(l=>l.filter(a=>!done.inserted.includes(a.id)));
  setEdits(e=>{const n={...e};for(const [id,snap] of Object.entries(done.updated))if(n[id]===snap)delete n[id];for(const id of done.deleted)delete n[id];return n;});
  setRemoved(r=>r.filter(id=>!done.deleted.includes(id)));
 },[]);
 const count=items.filter(i=>i.isNew||i.removed||i.dirty).length;
 return {items,edits,count,update:(id:string,patch:Partial<F>)=>updateMany({[id]:patch}),updateMany,add,remove,restore,reset,settle};
}

const failure=(what:string,message:string)=>`«${what}»: ${/fetch|network/i.test(message)?'اتصال برقرار نشد':message}`;

export function useProgramDraft({programId,coachId,initialMeals,initialWorkouts,initialDays}:{programId:string;coachId:string;initialMeals:MealOption[];initialWorkouts:WorkoutExercise[];initialDays:WorkoutDay[]}){
 // Server rows; replaced whenever router.refresh() delivers new props, and patched in place after a save.
 const [server,setServer]=useState({meals:initialMeals,workouts:initialWorkouts,days:initialDays});
 const [seen,setSeen]=useState({initialMeals,initialWorkouts,initialDays});
 if(seen.initialMeals!==initialMeals||seen.initialWorkouts!==initialWorkouts||seen.initialDays!==initialDays){
  setSeen({initialMeals,initialWorkouts,initialDays});setServer({meals:initialMeals,workouts:initialWorkouts,days:initialDays});
 }
 const foods=useCollection<MealOption,FoodForm>(server.meals,foodForm);
 const exercises=useCollection<WorkoutExercise,ExerciseForm>(server.workouts,exerciseForm);
 const [dayEdits,setDayEdits]=useState<Record<number,DayInfo>>({});
 const [errors,setErrors]=useState<Record<string,FieldErrors>>({});
 const [saving,setSaving]=useState(false);

 const baseDay=useCallback((i:number):DayInfo=>{const d=server.days.find(x=>x.day_index===i);return {title:d?.title??'',description:d?.description??''};},[server.days]);
 const dayInfo=(i:number)=>dayEdits[i]??baseDay(i);
 function setDayInfo(i:number,patch:Partial<DayInfo>){
  setDayEdits(e=>{const base=baseDay(i),next={...(e[i]??base),...patch},n={...e};if(sameForm(next,base))delete n[i];else n[i]=next;return n;});
 }
 function clearError(id:string,field:string){setErrors(e=>{if(!e[id]?.[field])return e;const n={...e,[id]:{...e[id]}};delete n[id][field];if(!Object.keys(n[id]).length)delete n[id];return n;});}
 const dirtyDays=Object.keys(dayEdits).map(Number);
 const count=foods.count+exercises.count+dirtyDays.length;

 function reset(){foods.reset();exercises.reset();setDayEdits({});setErrors({});}

 async function save():Promise<SaveResult>{
  const found:Record<string,FieldErrors>={};let invalid:{kind:'food'|'exercise'|'day';id:string}|undefined;
  const pendingFoods=foods.items.filter(i=>!i.removed&&(i.isNew||i.dirty)).map(i=>{const r=foodPayload(i.form);if(Object.keys(r.errors).length){found[i.id]=r.errors;invalid??={kind:'food',id:i.id};}return {item:i,payload:r.payload};});
  const pendingExercises=exercises.items.filter(i=>!i.removed&&(i.isNew||i.dirty)).map(i=>{const r=exercisePayload(i.form);if(Object.keys(r.errors).length){found[i.id]=r.errors;invalid??={kind:'exercise',id:i.id};}return {item:i,payload:r.payload};});
  for(const d of dirtyDays){const v=dayEdits[d];if(v.title.length>80||v.description.length>600){found[`day-${d}`]={title:'عنوان حداکثر ۸۰ و توضیح حداکثر ۶۰۰ کاراکتر.'};invalid??={kind:'day',id:String(d)};}}
  const bad=Object.keys(found).length;
  if(bad){setErrors(found);return {ok:false,invalid,message:`${bad.toLocaleString('fa-IR')} مورد نیاز به اصلاح دارد؛ فیلدهای قرمز را کامل کن و دوباره ذخیره کن.`};}
  setErrors({});setSaving(true);
  const db=createClient();
  const problems:string[]=[],failedIds:Record<string,FieldErrors>={};let saved=0;
  const fail=(id:string,what:string,message:string)=>{problems.push(failure(what,message));failedIds[id]={_:message};};
  const isDuplicate=(code?:string)=>code==='23505'; // retried insert of a row that already landed

  const foodDone={inserted:[] as string[],updated:{} as Record<string,FoodForm>,deleted:[] as string[]};
  const exerciseDone={inserted:[] as string[],updated:{} as Record<string,ExerciseForm>,deleted:[] as string[]};
  const insertedMeals:MealOption[]=[],insertedWorkouts:WorkoutExercise[]=[];
  const updatedMeals:Record<string,Partial<MealOption>>={},updatedWorkouts:Record<string,Partial<WorkoutExercise>>={};
  const savedDays:Record<number,DayInfo>={};

  await Promise.all([
   ...foods.items.filter(i=>i.removed).map(async i=>{
    const {error}=await db.from('meal_options').delete().eq('id',i.id).eq('program_id',programId);
    if(error)fail(i.id,i.form.name,error.message);else{foodDone.deleted.push(i.id);saved++;}
   }),
   ...exercises.items.filter(i=>i.removed).map(async i=>{
    const {error}=await db.from('workout_exercises').delete().eq('id',i.id).eq('program_id',programId);
    if(error)fail(i.id,i.form.name_fa,error.message);else{exerciseDone.deleted.push(i.id);saved++;}
   }),
   ...pendingFoods.map(async ({item,payload})=>{
    if(item.isNew){
     const {error}=await db.from('meal_options').insert({id:item.id,program_id:programId,...payload});
     if(error&&!isDuplicate(error.code)){fail(item.id,payload.name,error.message);return;}
     foodDone.inserted.push(item.id);insertedMeals.push({id:item.id,program_id:programId,...payload} as MealOption);saved++;
     if(item.saveToLibrary){const {error:libErr}=await db.from('coach_food_library').insert({coach_id:coachId,name:payload.name,portion:payload.portion,instructions:payload.instructions,recipe_url:payload.recipe_url,instagram_url:payload.instagram_url});if(libErr)problems.push(failure(payload.name,'ذخیره در کتابخانه انجام نشد'));}
     return;
    }
    const row=server.meals.find(r=>r.id===item.id);if(!row)return;
    const patch=changedFields(payload,foodPayload(foodForm(row)).payload);
    if(Object.keys(patch).length){
     // RLS turns an update on a locked or foreign row into "0 rows", not an error.
     const {data,error}=await db.from('meal_options').update(patch).eq('id',item.id).eq('program_id',programId).select('id');
     if(error||!data?.length){fail(item.id,payload.name,error?.message??'این گزینه قابل ویرایش نیست؛ صفحه را تازه کن.');return;}
     updatedMeals[item.id]=patch as Partial<MealOption>;
    }
    foodDone.updated[item.id]=item.form;saved++;
   }),
   ...pendingExercises.map(async ({item,payload})=>{
    if(item.isNew){
     const {error}=await db.from('workout_exercises').insert({id:item.id,program_id:programId,...insertableExercise(payload)});
     if(error&&!isDuplicate(error.code)){fail(item.id,payload.name_fa,error.message);return;}
     exerciseDone.inserted.push(item.id);insertedWorkouts.push({id:item.id,program_id:programId,...payload} as WorkoutExercise);saved++;
     if(item.saveToLibrary){const {error:libErr}=await db.from('coach_exercise_library').insert(insertableExercise({coach_id:coachId,name_fa:payload.name_fa,name_en:payload.name_en,instructions:payload.instructions,animation_key:payload.animation_key,category:payload.category}));if(libErr)problems.push(failure(payload.name_fa,'ذخیره در کتابخانه انجام نشد'));}
     return;
    }
    const row=server.workouts.find(r=>r.id===item.id);if(!row)return;
    const patch=changedFields(payload,exercisePayload(exerciseForm(row)).payload);
    if(Object.keys(patch).length){
     const {data,error}=await db.from('workout_exercises').update(patch).eq('id',item.id).eq('program_id',programId).select('id');
     if(error||!data?.length){fail(item.id,payload.name_fa,error?.message??'این حرکت قابل ویرایش نیست؛ صفحه را تازه کن.');return;}
     updatedWorkouts[item.id]=patch as Partial<WorkoutExercise>;
    }
    exerciseDone.updated[item.id]=item.form;saved++;
   }),
   ...dirtyDays.map(async d=>{
    const v=dayEdits[d];
    const {error}=await db.rpc('set_workout_day_details',{p_program_id:programId,p_day_index:d,p_title:v.title.trim(),p_description:v.description.trim()});
    if(error)fail(`day-${d}`,`عنوان روز ${(d+1).toLocaleString('fa-IR')}`,error.message);else{savedDays[d]=v;saved++;}
   }),
  ]);

  setServer(s=>({
   meals:[...s.meals.filter(r=>!foodDone.deleted.includes(r.id)).map(r=>updatedMeals[r.id]?{...r,...updatedMeals[r.id]}:r),...insertedMeals],
   workouts:[...s.workouts.filter(r=>!exerciseDone.deleted.includes(r.id)).map(r=>updatedWorkouts[r.id]?{...r,...updatedWorkouts[r.id]}:r),...insertedWorkouts],
   days:[...s.days.filter(d=>!(d.day_index in savedDays)),...Object.entries(savedDays).map(([d,v])=>({program_id:programId,day_index:Number(d),title:v.title.trim(),description:v.description.trim()}))],
  }));
  foods.settle(foodDone);exercises.settle(exerciseDone);
  setDayEdits(e=>{const n={...e};for(const d of Object.keys(savedDays).map(Number))if(n[d]===savedDays[d])delete n[d];return n;});
  setErrors(failedIds);setSaving(false);
  if(problems.length)return {ok:false,message:`${saved?`${saved.toLocaleString('fa-IR')} تغییر ذخیره شد، اما `:''}${problems.length.toLocaleString('fa-IR')} مورد ذخیره نشد: ${problems.slice(0,2).join(' · ')}`};
  return {ok:true,saved};
 }

 return {server,foods,exercises,dayInfo,setDayInfo,dirtyDays,errors,clearError,count,saving,save,reset};
}
export type ProgramDraft=ReturnType<typeof useProgramDraft>;
