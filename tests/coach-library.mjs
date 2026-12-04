// Guards coach library editing and the retired food-review workflow at the source level.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const ui=[...walk('app'),...walk('components'),...walk('lib')].filter(f=>/\.(tsx?|css)$/.test(f));

// 1. The review workflow is gone from the app (video reviews are a separate feature).
for(const f of ui){const src=read(f);
 assert.ok(!/نیازمند بازبینی|مقایسه کردم|تأیید همه پس از مقایسه|approveFoods|pendingReview|review-box|review-summary|review_note/.test(src),`${f} still contains food-review UI`);
}
// Only the publish shim may touch the legacy column, and only to clear flags before publishing.
const editor=read('components/coach/ProgramEditor.tsx');
assert.equal((editor.match(/review_status/g)??[]).length,2,'ProgramEditor touches review_status only in the publish shim');
assert.match(editor,/update\(\{review_status:'approved'\}\)\.eq\('program_id',programId\)\.eq\('review_status','needs_review'\)/);
for(const f of ui.filter(f=>f!=='components/coach/ProgramEditor.tsx'))assert.ok(!read(f).includes('review_status'),`${f} must not depend on review_status`);

// 2. Library items are editable, owner-scoped, and starter items are copied, never written.
const manager=read('components/coach/LibraryManager.tsx'),dialog=read('components/coach/library/LibraryEditor.tsx');
for(const t of ["mode:'edit',item:f","mode:'edit',item:w","mode:'copy'",'کپی و ویرایش'])assert.ok(manager.includes(t),`LibraryManager missing ${t}`);
assert.match(dialog,/\.update\(payload\)\.eq\('id',target\.item\.id\)\.eq\('coach_id',coachId\)/,'updates are scoped to the owner');
assert.match(dialog,/external_key:target\.seedKey/,'starter edits create a coach-owned copy');
for(const t of ['showModal','beforeunload','تغییرات ذخیره‌نشده','validHttpUrl','aria-invalid'])assert.ok(dialog.includes(t),`LibraryEditor missing ${t}`);
assert.ok(!/SEED_(FOODS|EXERCISES)[^;]*\.(push|splice)|from\('seed/.test(manager+dialog),'starter catalog is read-only');

// 3. The migration is additive and drops only the publish gate.
const mig=read('supabase/migrations/20261204090009_library_editing.sql');
assert.ok(!/drop table|drop column|delete from|truncate|update public\.(meal_options|workout_exercises|coach_\w+) set/i.test(mig),'migration must not remove or rewrite data');
assert.deepEqual(mig.match(/update public\.programs set[^;]*/g),["update public.programs set status='published', published_at=now() where id=p_program_id"],'only the publish statement updates programs');
assert.ok(!/needs_review/.test(mig.split('create or replace function public.publish_program')[1]),'publish_program no longer checks review status');
for(const c of ['ingredients','image_url','meal_type','muscle','equipment','description'])assert.ok(mig.includes(`add column ${c}`),`migration adds ${c}`);
console.log('PASS: library edit/copy flow, owner-scoped writes, additive migration, food-review workflow removed');
