// Mascot exercise animations: manifest ↔ files, real motion in every loop, mapping coverage for the
// starter catalog and the imported programs, migration backfill in sync, and no instructional video
// links left in the app. Regenerate assets with: node scripts/exercise-animations/build.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {aliasRows} from '../scripts/exercise-animations/aliases-sql.mjs';

const root=path.resolve(import.meta.dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const manifest=JSON.parse(read('data/exercise-animations.json'));
const reviews=JSON.parse(read('data/exercise-animation-reviews.json'));
const catalog=JSON.parse(read('data/seed-catalog.json'));
const CHARACTERS=['female','male'];
const nameKey=s=>s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

// 1. Manifest shape and review metadata.
const ids=new Set();
for(const a of manifest.animations){
 assert.match(a.id,/^[a-z0-9]+(-[a-z0-9]+)*$/,`bad id ${a.id}`);assert.ok(!ids.has(a.id),`duplicate id ${a.id}`);ids.add(a.id);
 assert.ok(a.name_fa&&a.name_en,`${a.id}: names`);
 assert.ok(['verified','needs_review'].includes(a.status),`${a.id}: status`);
 const r=reviews[a.id];assert.ok(r&&r.start&&r.movement&&r.rom&&r.mistakes,`${a.id}: form-review checklist`);
 if(a.status==='verified')assert.ok(r.reviewedBy&&r.reviewedOn,`${a.id}: verified needs a named reviewer and date`);
 for(const c of CHARACTERS)assert.equal(a.variants[c],true,`${a.id}: ${c} variant not rendered`);
}

// 2. Files: animated GIF + animated WebP + poster per character, card-sized, looping, actually moving.
async function frames(file,n){
 const meta=await sharp(file,{animated:true}).metadata();
 const pick=[0,Math.floor(meta.pages/3),Math.floor(meta.pages*2/3)].slice(0,n);
 return {meta,raw:await Promise.all(pick.map(p=>sharp(file,{page:p}).ensureAlpha().raw().toBuffer()))};
}
const diff=(a,b)=>{let d=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3])>60)d++;return d/(a.length/4);};
let gifBytes=0,webpBytes=0;
for(const a of manifest.animations)for(const c of CHARACTERS){
 const dir=path.join(root,'public/exercise-animations',a.id),gif=path.join(dir,`${c}.gif`),webp=path.join(dir,`${c}.webp`),poster=path.join(dir,`poster-${c}.webp`);
 for(const f of [gif,webp,poster])assert.ok(fs.existsSync(f),`missing ${path.relative(root,f)}`);
 const g=await frames(gif,3),w=await sharp(webp,{animated:true}).metadata(),p=await sharp(poster).metadata();
 assert.equal(g.meta.format,'gif');assert.equal(w.format,'webp');
 assert.ok(g.meta.pages>=8,`${a.id}/${c}.gif has ${g.meta.pages} frames`);assert.ok(w.pages>=8,`${a.id}/${c}.webp has ${w.pages} frames`);
 assert.equal(g.meta.loop,0,`${a.id}/${c}.gif must loop forever`);assert.equal(w.loop,0,`${a.id}/${c}.webp must loop forever`);
 assert.equal(g.meta.width,256);assert.equal(w.width,256);assert.equal(p.width,256);
 const gs=fs.statSync(gif).size,ws=fs.statSync(webp).size,ps=fs.statSync(poster).size;gifBytes+=gs;webpBytes+=ws;
 assert.ok(gs<460_000,`${a.id}/${c}.gif is ${Math.round(gs/1024)} KB`);assert.ok(ws<300_000,`${a.id}/${c}.webp is ${Math.round(ws/1024)} KB`);assert.ok(ps<40_000,`${a.id} poster is ${Math.round(ps/1024)} KB`);
 // A loop that does not change is not an exercise animation; static holds still breathe a little.
 const moved=Math.max(diff(g.raw[0],g.raw[1]),diff(g.raw[0],g.raw[2]));
 if(a.motion==='static')assert.ok(moved>0.0005&&moved<0.12,`${a.id}/${c}: static hold should move subtly (${moved.toFixed(4)})`);
 else assert.ok(moved>0.01,`${a.id}/${c}: frames barely change (${moved.toFixed(4)}) — not a readable movement`);
 // The character fills a reasonable part of the frame (not a speck, not cropped edge to edge).
 const alpha=g.raw[0].filter((_,i)=>i%4===3&&_>0).length/(256*256);
 assert.ok(alpha>0.05&&alpha<0.75,`${a.id}/${c}: subject covers ${(alpha*100).toFixed(0)}% of the frame`);
}

// 3. Every starter-catalog exercise has exactly one animation or is listed as pending with a reason.
const pendingCatalog=new Set(manifest.pending.flatMap(p=>p.catalog));
for(const p of manifest.pending)assert.ok(p.reason?.length>20,`pending ${p.name_en} needs a reason`);
for(const e of catalog.exercises){
 const owners=manifest.animations.filter(a=>a.catalog.includes(e.id));
 assert.ok(owners.length===1||(owners.length===0&&pendingCatalog.has(e.id)),`${e.id} ${e.name_en}: ${owners.length} animations`);
}

// 4. Names and aliases resolve to one animation; every exercise of the imported real programs is covered.
const byName=new Map();
for(const a of manifest.animations)for(const n of [a.name_en,...a.aliases]){const k=nameKey(n);assert.ok(!byName.has(k)||byName.get(k)===a.id,`alias ${n} claimed twice`);byName.set(k,a.id);}
const pendingNames=new Set(manifest.pending.map(p=>nameKey(p.name_en)));
const seed=JSON.parse(read('fitflow-two-programs-handoff/fitflow-programs-seed.json'));
for(const prog of seed.programs)for(const d of prog.workouts)for(const e of d.exercises)
 assert.ok(byName.has(nameKey(e.name_en))||pendingNames.has(nameKey(e.name_en)),`imported program exercise "${e.name_en}" has no animation and is not listed as pending`);

// 5. The migration backfill is the generator's output (aliases and names in sync with the manifest).
const migration=read('supabase/migrations/20261205090010_exercise_animations.sql');
const backfill=migration.slice(migration.indexOf('-- 4.'),migration.indexOf('-- 5.'));
const sqlPairs=[...backfill.matchAll(/\('([a-z0-9-]+)','([a-z0-9-]+)'\)/g)].map(m=>`${m[1]}=${m[2]}`);
const genPairs=aliasRows().map(([k,id])=>`${k}=${id}`);
assert.deepEqual([...new Set(sqlPairs)].sort(),[...genPairs].sort(),'migration backfill is out of date: run scripts/exercise-animations/aliases-sql.mjs');
for(const p of genPairs)assert.ok(ids.has(p.split('=')[1]));
assert.ok(!/drop\s+(table|column)|delete\s+from|truncate/i.test(migration),'animation migration must be additive');
assert.match(migration,/where r\.animation_key is null/,'backfill only fills rows without a key');

// 6. Coach-controlled mascot: only the student's coach can set it; students have no write path.
const mascotSql=read('supabase/migrations/20261205090011_coach_exercise_mascot.sql');
assert.match(mascotSql,/add column exercise_mascot text check \(exercise_mascot is null or exercise_mascot in \('female','male'\)\)/);
assert.match(mascotSql,/security definer/);assert.match(mascotSql,/coach_id = \(select auth\.uid\(\)\)/,'RPC checks the caller is the coach');
assert.match(mascotSql,/revoke all on function public\.set_student_exercise_mascot\(uuid, text\) from public, anon/);
assert.match(mascotSql,/revoke update \(demo_character\) on public\.student_profiles from authenticated/,'student self-choice retired');
const allSql=fs.readdirSync(path.join(root,'supabase/migrations')).map(f=>read(`supabase/migrations/${f}`)).join('\n');
assert.ok(!/grant[^;]*(update|insert|all)[^;]*on public\.coach_students/i.test(allSql),'no client write grant on coach_students');
assert.match(read('components/coach/MascotSetting.tsx'),/rpc\('set_student_exercise_mascot'/);
assert.match(read('app/coach/students/[id]/page.tsx'),/<MascotSetting /);

// 7. No instructional video links left in the app; coach forms no longer ask for one.
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const sources=['app','components','lib'].flatMap(walk).filter(f=>/\.(tsx?|css)$/.test(f));
for(const f of sources){const src=read(f);
 assert.ok(!/video_url|youtube|youtu\.be|tutorial/i.test(src),`${f} still references instructional videos`);
 assert.ok(!src.includes('لینک ویدیوی آموزشی')&&!src.includes('ویدیوی آموزشی مربی'),`${f} still asks for or shows an instructional video link`);}
assert.match(read('components/coach/builder/ItemCards.tsx'),/<AnimationPicker /);
assert.match(read('components/coach/builder/LibraryPanel.tsx'),/animationKeyForCatalog\(x\.id\)/,'library picks carry their animation automatically');
assert.match(read('components/coach/builder/model.ts'),/export function insertableExercise/);

console.log(`PASS: ${manifest.animations.length} mascot animations × 2 characters (GIF ${(gifBytes/1048576).toFixed(1)} MB, WebP ${(webpBytes/1048576).toFixed(1)} MB), looping and moving; catalog + imported programs covered (${manifest.pending.length} pending with reasons); backfill in sync; no instructional video links`);
