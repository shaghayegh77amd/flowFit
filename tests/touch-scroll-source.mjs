// Static guard for mobile touch scrolling: the document must stay the one vertical scroller on phones.
// Browser-level check: tests/touch-scroll.mjs (npm run test:touch).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sheets=['app/globals.css','app/visual-system.css','app/student-app.css','app/app-system.css','app/student-home.css'];

/** Top-level rules of a stylesheet with the media query (if any) that wraps them. */
function rules(css){
 const out=[];let i=0;
 const block=(from)=>{let depth=0;for(let j=from;j<css.length;j++){if(css[j]==='{')depth++;else if(css[j]==='}'&&--depth===0)return j;}return css.length;};
 css=css.replace(/\/\*[\s\S]*?\*\//g,'');
 while(i<css.length){
  const open=css.indexOf('{',i);if(open<0)break;
  const prelude=css.slice(i,open).trim(),close=block(open);
  if(prelude.startsWith('@media')){const inner=css.slice(open+1,close);for(const r of rules(inner))out.push({...r,media:prelude});}
  else if(!prelude.startsWith('@'))out.push({selector:prelude,body:css.slice(open+1,close),media:''});
  i=close+1;
 }
 return out;
}
const all=sheets.flatMap(f=>rules(read(f)).map(r=>({...r,file:f})));
const desktopOnly=m=>/min-width:\s*(9\d\d|1\d{3})px/.test(m);

// 1. No CSS disables touch panning on content.
for(const r of all)assert.ok(!/touch-action:\s*none/.test(r.body),`${r.file}: touch-action:none on ${r.selector}`);

// 2. A vertical scroll container whose overscroll is contained swallows swipes that start on it when it
//    cannot overflow (phones, natural height). Such rules may only exist where the box is height-bounded:
//    desktop app-mode media queries, modal sheets and their lists.
const MODAL=/lib-sheet-body|pb-lib-results|pb-custom-body|lib-dialog/;
for(const r of all){
 const scrolls=/overflow(-y)?:\s*(auto|scroll)/.test(r.body),contained=/overscroll-behavior(-y)?:\s*(contain|none)/.test(r.body);
 if(!scrolls&&!contained)continue;
 if(desktopOnly(r.media)||MODAL.test(r.selector))continue;
 assert.ok(!(scrolls&&contained),`${r.file}: ${r.selector} is a contained vertical scroller on phones`);
}
for(const sel of ['.pb-nav-list','.pb-main-body','.lib-starter']){
 const phone=all.filter(r=>!desktopOnly(r.media)&&r.selector.split(',').map(s=>s.trim()).includes(sel));
 for(const r of phone)assert.ok(!/overflow(-y)?:\s*(auto|scroll)|overscroll-behavior/.test(r.body),`${sel} must not scroll on its own below 900px (${r.file})`);
 assert.ok(all.some(r=>desktopOnly(r.media)&&r.selector.includes(sel)&&/overflow(-y)?:\s*auto/.test(r.body)),`${sel} still scrolls inside the desktop workspace`);
}

// 3. Page scroll lock exists only while a modal dialog is open.
const locks=all.filter(r=>/^(html|body)\b/.test(r.selector)&&/overflow(-y)?:\s*hidden/.test(r.body));
for(const r of locks)assert.match(r.selector,/:has\(dialog\[open\]\)/,`${r.file}: page overflow hidden outside a dialog lock (${r.selector})`);

// 4. No script intercepts touch or wheel scrolling.
const sources=[];
(function walk(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(tsx?|jsx?)$/.test(e.name))sources.push(p);}})('components');
for(const d of ['app','lib'])(function walk(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(tsx?|jsx?)$/.test(e.name))sources.push(p);}})(d);
for(const f of sources){
 const src=read(f);
 assert.ok(!/addEventListener\(\s*['"](touchstart|touchmove|wheel)['"]/.test(src),`${f}: global touch/wheel listener`);
 assert.ok(!/onTouch(Start|Move)\b/.test(src),`${f}: touch handler on a content element`);
}
console.log(`PASS: touch scrolling guard (${all.length} CSS rules, ${sources.length} source files): no touch-action:none, no contained phone scrollers, dialog-only scroll lock, no touch interception`);
