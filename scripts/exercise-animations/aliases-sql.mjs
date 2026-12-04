#!/usr/bin/env node
// Prints SQL that links existing exercise rows to their animation by exact English name or alias
// (normalised like lib/exerciseAnimations.ts). Use it for the backfill section of a migration after
// adding animations or aliases:  node scripts/exercise-animations/aliases-sql.mjs > /tmp/backfill.sql
import {EXERCISES} from './exercises/index.mjs';

export const nameKey=s=>s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function aliasRows(){
 const seen=new Map(),rows=[];
 for(const e of EXERCISES)for(const n of [e.name_en,...(e.aliases??[])]){
  const key=nameKey(n);
  if(seen.has(key)){if(seen.get(key)!==e.id)throw new Error(`Alias "${n}" is claimed by ${seen.get(key)} and ${e.id}`);continue;}
  seen.set(key,e.id);rows.push([key,e.id]);
 }
 return rows;
}
const values=()=>aliasRows().map(([k,id])=>`('${k}','${id}')`).join(',\n  ');
const sqlKey=col=>`trim(both '-' from regexp_replace(replace(lower(${col}),'&',' and '),'[^a-z0-9]+','-','g'))`;
export const backfillSql=()=>['workout_exercises','coach_exercise_library'].map(t=>`with aliases(name_key, animation_key) as (values
  ${values()})
update public.${t} r set animation_key = a.animation_key
  from aliases a
  where r.animation_key is null and a.name_key = ${sqlKey('r.name_en')};`).join('\n\n');

if(import.meta.url===`file://${process.argv[1]}`)console.log(backfillSql());
