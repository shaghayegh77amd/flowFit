'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {weekStart} from '@/lib/student/dates';
import {friendlyError} from '@/lib/student/errors';

type Choices = Record<string,string>;
type Failure = {message:string;code?:string}|null;

const same=(a:Choices,b:Choices)=>{const ka=Object.keys(a);return ka.length===Object.keys(b).length&&ka.every(k=>a[k]===b[k]);};

/**
 * Shared EMPTY → EDITING → SAVED state for the optional weekly planners.
 * `saved` mirrors the database; `draft` is local until save, so cancel restores
 * the stored week exactly. Saving replaces the whole week in one RPC call.
 */
export function useWeeklyPlan({load,save}:{load:(week:string)=>Promise<{data:Choices;error:Failure}>;save:(week:string,choices:Choices)=>Promise<Failure>}){
 const [week,setWeekState]=useState(()=>weekStart());
 const [saved,setSaved]=useState<Choices>({}),[draft,setDraft]=useState<Choices>({});
 const [editing,setEditing]=useState(false),[loading,setLoading]=useState(true),[loadFailed,setLoadFailed]=useState(false);
 const [saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [reloadKey,setReloadKey]=useState(0);
 const dirty=editing&&!same(saved,draft);

 useEffect(()=>{
  let alive=true;
  setLoading(true);setLoadFailed(false);setEditing(false);setError('');
  load(week).then(({data,error:err})=>{
   if(!alive)return;
   if(err){setLoadFailed(true);setError(friendlyError(err,'دریافت برنامه این هفته انجام نشد.'));setSaved({});setDraft({});}
   else{setSaved(data);setDraft(data);}
   setLoading(false);
  });
  return()=>{alive=false;};
 // `load` is stable per program; reloading on its identity would refetch on every render.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[week,reloadKey]);

 useEffect(()=>{
  if(!dirty)return;
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();};
  window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);
 },[dirty]);

 const setWeek=useCallback((next:string)=>{
  if(dirty&&!window.confirm('تغییرات ذخیره‌نشده این هفته کنار گذاشته شود؟'))return;
  setNotice('');setWeekState(next);
 },[dirty]);
 const beginEdit=useCallback(()=>{setDraft({...saved});setEditing(true);setError('');setNotice('');},[saved]);
 const cancelEdit=useCallback(()=>{setDraft({...saved});setEditing(false);setError('');setNotice('تغییرات لغو شد؛ برنامه ذخیره‌شده قبلی سر جاشه.');},[saved]);
 const saveWeek=useCallback(async()=>{
  if(saving)return;
  setSaving(true);setError('');setNotice('');
  const err=await save(week,draft);
  if(err)setError(friendlyError(err,'ذخیره برنامه هفته انجام نشد. انتخاب‌هات هنوز اینجا هستن؛ دوباره تلاش کن.'));
  else{setSaved({...draft});setEditing(false);setNotice(Object.keys(draft).length?'برنامه این هفته ذخیره شد ✓ هر وقت خواستی ویرایشش کن.':'انتخاب‌های این هفته پاک شد.');}
  setSaving(false);
 },[saving,save,week,draft]);
 const retry=useCallback(()=>setReloadKey(k=>k+1),[]);
 const count=useMemo(()=>Object.keys(editing?draft:saved).length,[editing,draft,saved]);

 return {week,setWeek,saved,draft,setDraft,editing,loading,loadFailed,saving,error,setError,notice,dirty,count,beginEdit,cancelEdit,saveWeek,retry};
}
