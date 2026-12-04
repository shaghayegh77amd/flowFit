'use client';
import {useState} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {DAYS,EXERCISE_CATEGORIES,type LibraryExercise} from '@/lib/catalog';
import {ExerciseCard,RemovedCard} from './ItemCards';
import {LibraryPanel} from './LibraryPanel';
import {byStudentOrder,emptyExercise,fa,latinDigits,type ExerciseForm} from './model';
import {revealItem,type BuilderView} from './NutritionBuilder';
import type {DraftItem,ProgramDraft} from './useProgramDraft';
import {LibraryDrawer,NavItem,Workspace,onNavKey} from './Workspace';

const setCount=(items:DraftItem<ExerciseForm>[])=>items.reduce((n,i)=>n+(Number(latinDigits(i.form.sets))||0),0);

/**
 * Day by day: open a day, add and order its exercises, then close it (which saves) and move on.
 * Closed days stay one click away and fully editable.
 */
export function WorkoutBuilder({draft,libraryExercises,openWorkoutDay,onOpenDay,shownDays,onShownDays,onSave,onError,view}:{
 draft:ProgramDraft;libraryExercises:LibraryExercise[];openWorkoutDay:number|null;onOpenDay:(d:number|null)=>void;shownDays:number;onShownDays:(n:number)=>void;
 onSave:(successMessage:string)=>Promise<boolean>;onError:(message:string)=>void;view:BuilderView;
}){
 const {exercises}=draft,{editable,wide}=view;
 const [libOpen,setLibOpen]=useState(false);
 const live=exercises.items.filter(i=>!i.removed);
 const dayLabel=(i:number)=>draft.dayInfo(i).title.trim()||`روز تمرینی ${fa(i+1)}`;
 const lastUsed=Math.max(-1,openWorkoutDay??-1,...live.map(i=>i.form.day_index),...draft.server.days.filter(d=>d.title.trim()).map(d=>d.day_index));
 const visibleDays=Array.from({length:Math.min(DAYS.length,Math.max(1,lastUsed+1,shownDays))},(_,i)=>i);
 const day=openWorkoutDay;
 const dayItems=day===null?[]:exercises.items.filter(i=>i.form.day_index===day).sort(byStudentOrder);
 const liveDay=dayItems.filter(i=>!i.removed);
 const groups=EXERCISE_CATEGORIES.map(c=>({...c,items:dayItems.filter(i=>i.form.category===c.key)})).filter(g=>g.items.length);
 const dayDirty=(d:number)=>exercises.items.some(i=>i.form.day_index===d&&(i.isNew||i.dirty||i.removed))||draft.dirtyDays.includes(d);
 const target=editable&&day!==null?{label:dayLabel(day),names:new Set(liveDay.map(i=>i.form.name_fa))}:null;
 const nextOrder=(d:number)=>Math.max(0,...live.filter(i=>i.form.day_index===d).map(i=>i.form.sort_order))+1;

 function openDay(index:number){onOpenDay(index);view.onStep('items');}
 function addDay(){const next=visibleDays.length;if(next>=DAYS.length)return;onShownDays(next+1);openDay(next);}
 function addPick(pick:Partial<ExerciseForm>){if(day===null)return;revealItem(exercises.add({...emptyExercise(day,nextOrder(day)),...pick}),wide);}
 function create(form:ExerciseForm,save:boolean){if(day===null)return;revealItem(exercises.add({...form,day_index:day,sort_order:nextOrder(day)},{saveToLibrary:save}),wide);}
 /** Swaps with the neighbour in the same section, then renumbers the day in the order the student sees. */
 function move(item:DraftItem<ExerciseForm>,dir:-1|1){
  const group=liveDay.filter(i=>i.form.category===item.form.category),other=group[group.indexOf(item)+dir];if(!other)return;
  const ordered=[...liveDay],a=ordered.indexOf(item),b=ordered.indexOf(other);[ordered[a],ordered[b]]=[ordered[b],ordered[a]];
  const patches:Record<string,Partial<ExerciseForm>>={};
  ordered.forEach((x,i)=>{if(x.form.sort_order!==i+1)patches[x.id]={sort_order:i+1};});
  exercises.updateMany(patches);
  requestAnimationFrame(()=>{const btns=document.querySelectorAll<HTMLButtonElement>(`#pb-item-${item.id} .pb-move button`);(btns[dir<0?0:1]?.disabled?btns[dir<0?1:0]:btns[dir<0?0:1])?.focus();});
 }
 async function finishDay(next:boolean){
  if(day===null)return;
  if(next&&!liveDay.length){onError('برای رفتن به روز بعد، حداقل یک حرکت به این روز اضافه کن.');return;}
  const closing=`روز ${fa(day+1)} ذخیره و بسته شد.`;
  setLibOpen(false);
  if(!(await onSave(next&&day<DAYS.length-1?`${closing} حالا حرکات روز ${fa(day+2)} را اضافه کن.`:`${closing} هر زمان می‌توانی دوباره بازش کنی.`)))return;
  if(next&&day<DAYS.length-1){if(day+1>=visibleDays.length)onShownDays(day+2);openDay(day+1);}
  else{onOpenDay(null);view.onStep('nav');}
 }

 const library=editable?<LibraryPanel mode="exercise" owned={libraryExercises} target={target} onAdd={addPick} onCreate={create}/>:null;
 const openLibrary=<button type="button" className="secondary pb-lib-open" onClick={()=>setLibOpen(true)}><FitIcon name="plus" size={16}/> افزودن حرکت</button>;
 const dayErr=day!==null?draft.errors[`day-${day}`]:undefined;

 const nav=<>
  <div className="pb-nav-head"><b>روزهای تمرینی</b><small>{fa(new Set(live.map(i=>i.form.day_index)).size)} روز</small>{view.saveControl}</div>
  <div className="pb-nav-list" onKeyDown={onNavKey}>{visibleDays.map(i=>{
   const list=live.filter(w=>w.form.day_index===i);
   return <NavItem key={i} active={day===i} onClick={()=>openDay(i)} badge={fa(i+1)} title={dayLabel(i)} meta={list.length?`${fa(list.length)} حرکت، ${fa(setCount(list))} ست`:'بدون حرکت'} dirty={dayDirty(i)} done={list.length>0&&day!==i}/>;
  })}
  {editable&&visibleDays.length<DAYS.length&&<button type="button" className="pb-nav-item add" onClick={addDay}><span className="pb-nav-badge" aria-hidden="true"><FitIcon name="plus" size={16}/></span><span className="pb-nav-copy"><b>افزودن روز</b><small>روز {fa(visibleDays.length+1)}</small></span></button>}
  </div>
 </>;

 const main=day===null?<>
  <header className="pb-main-head"><button type="button" className="pb-back sa-icon-button" onClick={()=>view.onStep('nav')} aria-label="بازگشت به روزها"><FitIcon name="arrow" size={18}/></button>
   <div className="pb-main-title"><div><h2>برنامه تمرینی</h2><small>{fa(live.length)} حرکت در {fa(new Set(live.map(i=>i.form.day_index)).size)} روز</small></div></div><div className="pb-main-actions">{view.saveControl}</div></header>
  <div className="pb-main-body"><div className="sa-empty"><span className="sa-empty-icon" aria-hidden="true"><FitIcon name="dumbbell" size={26}/></span><h2>ابتدا یکی از روزها را انتخاب کن</h2>
   <p className="sa-empty-text">برای هر روز چند حرکت با ست و تکرار مستقل ثبت می‌کنی. بستن روز تغییراتش را ذخیره می‌کند و چیزی را پاک نمی‌کند.</p>
   <div className="sa-empty-action"><button type="button" onClick={()=>openDay(visibleDays.find(i=>!live.some(w=>w.form.day_index===i))??visibleDays[0])}>باز کردن {dayLabel(visibleDays.find(i=>!live.some(w=>w.form.day_index===i))??visibleDays[0])}</button></div></div></div>
 </>:<>
  <header className="pb-main-head">
   <button type="button" className="pb-back sa-icon-button" onClick={()=>view.onStep('nav')} aria-label="بازگشت به روزها"><FitIcon name="arrow" size={18}/></button>
   <div className="pb-main-title"><span className="pb-main-icon" aria-hidden="true">{fa(day+1)}</span><div><h2>{dayLabel(day)}</h2><small>{liveDay.length?`${fa(liveDay.length)} حرکت، ${fa(setCount(liveDay))} ست`:'هنوز حرکتی ندارد'}</small></div></div>
   <div className="pb-main-actions">{editable&&!wide&&openLibrary}{view.saveControl}</div>
  </header>
  <div className="pb-main-body">
   {editable?<div className="pb-day-info" id="pb-day-info">
    <label className="sa-field pb-field">عنوان روز<input maxLength={80} value={draft.dayInfo(day).title} aria-invalid={dayErr?true:undefined} onChange={e=>{draft.setDayInfo(day,{title:e.target.value});draft.clearError(`day-${day}`,'title');}} placeholder="مثلاً پایین‌تنه"/></label>
    <label className="sa-field pb-field">توضیح کوتاه برای شاگرد<input maxLength={600} value={draft.dayInfo(day).description} onChange={e=>draft.setDayInfo(day,{description:e.target.value})} placeholder="تمرکز، شدت یا نکته کلی جلسه"/></label>
    {dayErr&&<span className="sa-field-error span-2">{dayErr.title??dayErr._}</span>}
   </div>:draft.dayInfo(day).description&&<p className="sa-muted-small">{draft.dayInfo(day).description}</p>}
   {editable&&!wide&&<button type="button" className="pb-add-row" onClick={()=>setLibOpen(true)}><FitIcon name="plus" size={16}/> افزودن حرکت به این روز</button>}
   {groups.map(g=>{const liveGroup=g.items.filter(i=>!i.removed);return <section key={g.key} className="pb-group" aria-label={g.title}>
    <h3 className="pb-group-title">{g.title}<small>{fa(liveGroup.length)}</small></h3>
    {g.items.map(item=>item.removed
     ?<RemovedCard key={item.id} name={item.form.name_fa} onRestore={()=>exercises.restore(item.id)}/>
     :<ExerciseCard key={item.id} item={item} index={liveDay.indexOf(item)} editable={editable} expanded={view.expanded.includes(item.id)} errors={draft.errors[item.id]}
       canUp={liveGroup.indexOf(item)>0} canDown={liveGroup.indexOf(item)<liveGroup.length-1}
       dayOptions={DAYS.map((_,i)=>({value:i,label:dayLabel(i)}))}
       onMove={dir=>move(item,dir)} onMoveDay={d=>exercises.update(item.id,{day_index:d,sort_order:nextOrder(d)})}
       onToggle={()=>view.onToggle(item.id)} onRemove={()=>exercises.remove(item.id)} onFieldEdited={f=>draft.clearError(item.id,f)} onChange={p=>exercises.update(item.id,p)}/>)}
   </section>;})}
   {!dayItems.length&&<div className="cp-empty"><FitIcon name="dumbbell" size={22}/><b>هنوز حرکتی برای این روز ثبت نشده</b>
    {editable&&<p>{wide?'از کتابخانه کنار، حرکت را با یک کلیک به این روز اضافه کن.':'حرکت را از کتابخانه اضافه کن یا حرکت اختصاصی بساز.'}</p>}{editable&&!wide&&openLibrary}</div>}
  </div>
  {editable&&<footer className="pb-main-foot"><span>بستن روز، تغییرات ذخیره‌نشده را ذخیره می‌کند.</span>
   <button type="button" className="secondary" disabled={draft.saving} onClick={()=>finishDay(false)}>بستن روز</button>
   {day<DAYS.length-1&&<button type="button" disabled={draft.saving} onClick={()=>finishDay(true)}>بستن و شروع روز {fa(day+2)} <FitIcon name="arrow-left" size={15}/></button>}</footer>}
 </>;

 return <>
  <Workspace step={view.step} label="برنامه تمرینی" nav={nav} main={main} library={wide?library:null}/>
  {!wide&&library&&day!==null&&<LibraryDrawer open={libOpen} title={`افزودن به ${dayLabel(day)}`} onClose={()=>setLibOpen(false)} footer={<span className="sa-muted-small">{fa(liveDay.length)} حرکت در این روز</span>}>{library}</LibraryDrawer>}
 </>;
}
