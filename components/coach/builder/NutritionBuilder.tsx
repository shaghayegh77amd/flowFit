'use client';
import {useState,type ReactNode} from 'react';
import {FitIcon} from '@/components/ui/FitIcon';
import {MEALS,type LibraryFood,type MealType} from '@/lib/catalog';
import {FoodCard,RemovedCard} from './ItemCards';
import {LibraryPanel} from './LibraryPanel';
import {emptyFood,fa,type FoodForm} from './model';
import type {ProgramDraft} from './useProgramDraft';
import {LibraryDrawer,NavItem,Workspace,onNavKey} from './Workspace';

export type BuilderView={step:'nav'|'items';onStep:(s:'nav'|'items')=>void;expanded:string[];onToggle:(id:string)=>void;wide:boolean;editable:boolean;saveControl:ReactNode};

/** Brings a just-added card into view inside the workspace list (desktop only; phones add from a sheet). */
export function revealItem(id:string,wide:boolean){
 if(wide)requestAnimationFrame(()=>document.getElementById(`pb-item-${id}`)?.scrollIntoView({block:'nearest',behavior:'smooth'}));
}

export function NutritionBuilder({draft,libraryFoods,meal,onMeal,view}:{draft:ProgramDraft;libraryFoods:LibraryFood[];meal:MealType;onMeal:(m:MealType)=>void;view:BuilderView}){
 const {foods}=draft,{editable,wide}=view;
 const [libOpen,setLibOpen]=useState(false);
 const info=MEALS.find(m=>m.key===meal)??MEALS[1];
 const inMeal=foods.items.filter(i=>i.form.meal_type===meal);
 const liveInMeal=inMeal.filter(i=>!i.removed);
 const total=foods.items.filter(i=>!i.removed).length;
 const target=editable?{label:info.title,names:new Set(liveInMeal.map(i=>i.form.name))}:null;

 function select(key:MealType){onMeal(key);view.onStep('items');}
 function addPick(pick:Partial<FoodForm>){revealItem(foods.add({...emptyFood(meal),...pick},{suggestedPortion:pick.portion??''}),wide);}
 function create(form:FoodForm,save:boolean){revealItem(foods.add({...form,meal_type:meal},{saveToLibrary:save}),wide);}

 const library=editable?<LibraryPanel mode="food" owned={libraryFoods} target={target} activeMeal={meal} onAdd={addPick} onCreate={create}/>:null;
 const openLibrary=<button type="button" className="secondary pb-lib-open" onClick={()=>setLibOpen(true)}><FitIcon name="plus" size={16}/> افزودن غذا</button>;

 const nav=<>
  <div className="pb-nav-head"><b>وعده‌ها</b><small>{fa(total)} گزینه</small>{view.saveControl}</div>
  <div className="pb-nav-list" onKeyDown={onNavKey}>{MEALS.map(m=>{
   const list=foods.items.filter(i=>i.form.meal_type===m.key),n=list.filter(i=>!i.removed).length;
   return <NavItem key={m.key} active={meal===m.key} onClick={()=>select(m.key)} badge={m.icon} title={m.title} meta={n?`${fa(n)} گزینه`:'بدون گزینه'} dirty={list.some(i=>i.isNew||i.dirty||i.removed)}/>;
  })}</div>
 </>;

 const main=<>
  <header className="pb-main-head">
   <button type="button" className="pb-back sa-icon-button" onClick={()=>view.onStep('nav')} aria-label="بازگشت به وعده‌ها"><FitIcon name="arrow" size={18}/></button>
   <div className="pb-main-title"><span className="pb-main-icon" aria-hidden="true">{info.icon}</span><div><h2>{info.title}</h2><small>{liveInMeal.length?`${fa(liveInMeal.length)} گزینه، شاگرد یکی را انتخاب می‌کند`:'هنوز گزینه‌ای ندارد'}</small></div></div>
   <div className="pb-main-actions">{editable&&!wide&&openLibrary}{view.saveControl}</div>
  </header>
  <div className="pb-main-body">
   {editable&&!wide&&<button type="button" className="pb-add-row" onClick={()=>setLibOpen(true)}><FitIcon name="plus" size={16}/> افزودن غذا به {info.title}</button>}
   {inMeal.map(item=>item.removed
    ?<RemovedCard key={item.id} name={item.form.name} onRestore={()=>foods.restore(item.id)}/>
    :<FoodCard key={item.id} item={item} editable={editable} expanded={view.expanded.includes(item.id)} errors={draft.errors[item.id]}
      onToggle={()=>view.onToggle(item.id)} onRemove={()=>foods.remove(item.id)} onFieldEdited={f=>draft.clearError(item.id,f)} onChange={p=>foods.update(item.id,p)}/>)}
   {!inMeal.length&&<div className="cp-empty"><FitIcon name="food" size={22}/><b>برای {info.title} هنوز گزینه‌ای ثبت نشده</b>
    {editable&&<p>{wide?'از کتابخانه کنار، غذا را با یک کلیک به این وعده اضافه کن یا غذای اختصاصی بساز.':'غذا را از کتابخانه اضافه کن یا غذای اختصاصی بساز.'}</p>}
    {editable&&!wide&&openLibrary}</div>}
  </div>
 </>;

 return <>
  <Workspace step={view.step} label="برنامه غذایی" nav={nav} main={main} library={wide?library:null}/>
  {!wide&&library&&<LibraryDrawer open={libOpen} title={`افزودن به ${info.title}`} onClose={()=>setLibOpen(false)} footer={<span className="sa-muted-small">{fa(liveInMeal.length)} گزینه در {info.title}</span>}>{library}</LibraryDrawer>}
 </>;
}
