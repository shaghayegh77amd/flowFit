#!/usr/bin/env node
// Renders every exercise in exercises/*.mjs for both mascots and writes:
//   public/exercise-animations/<id>/{female,male}.gif    looping GIF (white-matted transparency)
//   public/exercise-animations/<id>/{female,male}.webp   looping animated WebP with real alpha (runtime)
//   public/exercise-animations/<id>/poster-{female,male}.webp   still frame shown while loading / reduced motion
//   data/exercise-animations.json                          the manifest the app reads
//
//   node scripts/exercise-animations/build.mjs                 all exercises
//   node scripts/exercise-animations/build.mjs --only squat,plank
//   node scripts/exercise-animations/build.mjs --sheet <dir>   also write per-exercise contact sheets for review
//   node scripts/exercise-animations/build.mjs --manifest-only rebuild the manifest from existing files
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {CHARACTERS,solve,drawCharacter,handAt,add,dir} from './rig.mjs';
import {EXERCISES,PENDING} from './exercises/index.mjs';

const root=path.resolve(import.meta.dirname,'../..');
const outDir=path.join(root,'public/exercise-animations');
const manifestPath=path.join(root,'data/exercise-animations.json');
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf(`--${n}`);return i>=0?args[i+1]:null;};
const only=opt('only')?.split(',');
const sheetDir=opt('sheet');
const manifestOnly=args.includes('--manifest-only');
const SIZE=320,VIEW=240,OUT=256;

// ---------------------------------------------------------------------------------------------
// Keyframe sampling

const ease={inOut:u=>0.5-0.5*Math.cos(Math.PI*u),linear:u=>u};
function blend(a,b,u){
 if(typeof a==='number'&&typeof b==='number')return a+(b-a)*u;
 if(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length)return a.map((x,i)=>blend(x,b[i],u));
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  // a limb switching between IK target and joint angles cannot be averaged: switch at the midpoint
  if(('ik' in a)!==('ik' in b))return u<0.5?a:b;
  const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=k in a&&k in b?blend(a[k],b[k],u):(u<0.5?a[k]??b[k]:b[k]??a[k]);
  return o;
 }
 return u<0.5?a:b;
}
/** keys: [[t, pose], ...] with t from 0 to 1; the last key should equal the first for a seamless loop. */
export function sample(keys,t,curve='inOut'){
 for(let i=0;i<keys.length-1;i++){const [t0,a]=keys[i],[t1,b]=keys[i+1];if(t>=t0&&t<=t1)return blend(a,b,t1===t0?0:ease[curve]((t-t0)/(t1-t0)));}
 return keys[keys.length-1][1];
}
/** Pose at loop phase t. `build` turns sampled parameters into a pose (e.g. hands that follow a bar). */
const poseAt=(ex,t,c)=>{const p=ex.pose?ex.pose(t,c):sample(ex.keys,t,ex.curve);return ex.build?ex.build(p,c):p;};

// ---------------------------------------------------------------------------------------------
// Scene

function frameParts(ex,name,t){
 const c=CHARACTERS[name],pose=poseAt(ex,t,c),sk=solve(c,pose,ex.view);
 const hands={n:handAt(c,sk.limbs.n),f:handAt(c,sk.limbs.f)};
 const props=ex.props?ex.props({c,sk,t,hands,pose,name}):{};
 return {c,sk,props,draw:drawCharacter(c,sk,ex.view,{props,...ex.draw})};
}
/** One static camera per exercise (union of both characters over the whole loop): no camera moves. */
function camera(ex){
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 const grow=(p,r=0)=>{x0=Math.min(x0,p[0]-r);y0=Math.min(y0,p[1]-r);x1=Math.max(x1,p[0]+r);y1=Math.max(y1,p[1]+r);};
 for(const name of Object.keys(CHARACTERS))for(let i=0;i<ex.frames;i++){
  const {c,sk}=frameParts(ex,name,i/ex.frames);
  for(const s of ['n','f'])for(const p of Object.values(sk.limbs[s]))if(Array.isArray(p))grow(p,10);
  // head sprite: extends up from the neck by most of its height
  grow(sk.N,c.head.w*0.55);grow(add(sk.N,dir(180-sk.lean-sk.curl-(poseAt(ex,i/ex.frames,c).head??0)),c.head.h*0.62),c.head.w*0.5);grow(sk.P,16);
 }
 for(const b of ex.extent??[])grow(b);
 grow([x0,212+6]);
 const w=x1-x0,h=y1-y0,zoom=Math.min(ex.maxZoom??1.04,(VIEW-14)/Math.max(w,h));
 return {zoom,cx:(x0+x1)/2,cy:(y0+y1)/2};
}
const svgFrame=(body,cam)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${VIEW} ${VIEW}"><g transform="translate(${VIEW/2} ${VIEW/2}) scale(${cam.zoom.toFixed(4)}) translate(${(-cam.cx).toFixed(2)} ${(-cam.cy).toFixed(2)})">${body}</g></svg>`;

async function renderFrames(ex,name,cam){
 const frames=[];
 for(let i=0;i<ex.frames;i++){
  const {draw}=frameParts(ex,name,i/ex.frames);
  frames.push(await sharp(Buffer.from(svgFrame(draw,cam))).ensureAlpha().raw().toBuffer());
 }
 return frames;
}
/** GIF has 1-bit alpha: blend soft edges onto white so the GIF stays clean on light FitFlow surfaces. */
function matte(buf){
 const out=Buffer.from(buf);
 for(let i=0;i<out.length;i+=4){const a=out[i+3]/255;if(a<0.35){out[i]=out[i+1]=out[i+2]=255;out[i+3]=0;continue;}
  for(let k=0;k<3;k++)out[i+k]=Math.round(out[i+k]*a+255*(1-a));out[i+3]=255;}
 return out;
}
const raw={raw:{width:SIZE,height:SIZE,channels:4}};
async function encode(ex,name,frames){
 const dir=path.join(outDir,ex.id);fs.mkdirSync(dir,{recursive:true});
 const delay=frames.map(()=>ex.ms);
 // Frames render at 320px and are downscaled to 256px: supersampled edges, card-sized files.
 const small=await Promise.all(frames.map(f=>sharp(f,raw).resize(OUT).raw().toBuffer())),rawOut={raw:{width:OUT,height:OUT,channels:4}};
 const pngs=m=>Promise.all(small.map(f=>sharp(m?matte(f):f,rawOut).png().toBuffer()));
 const gif=await sharp(await pngs(true),{join:{animated:true}}).gif({delay,loop:0,colours:80,dither:0.3,effort:8,interFrameMaxError:4}).toBuffer();
 const webp=await sharp(await pngs(false),{join:{animated:true}}).webp({delay,loop:0,quality:72,alphaQuality:80,effort:6,mixed:true,smartSubsample:true}).toBuffer();
 const posterIndex=Math.round((ex.poster??0)*ex.frames)%ex.frames;
 const poster=await sharp(frames[posterIndex],raw).resize(OUT).webp({quality:82,alphaQuality:90}).toBuffer();
 fs.writeFileSync(path.join(dir,`${name}.gif`),gif);
 fs.writeFileSync(path.join(dir,`${name}.webp`),webp);
 fs.writeFileSync(path.join(dir,`poster-${name}.webp`),poster);
 return {gif:gif.length,webp:webp.length,poster:poster.length};
}
/** Contact sheet: 8 evenly spaced frames per character, for reviewing form frame by frame. */
async function sheet(ex,all){
 const cols=8,cell=160,rows=[];
 for(const [name,frames] of Object.entries(all)){
  const picks=Array.from({length:cols},(_,i)=>frames[Math.floor(i*frames.length/cols)]);
  rows.push(...await Promise.all(picks.map(async(f,i)=>({input:await sharp(f,raw).resize(cell).png().toBuffer(),left:i*cell,top:rows.length/cols*cell}))));
 }
 fs.mkdirSync(sheetDir,{recursive:true});
 await sharp({create:{width:cols*cell,height:Object.keys(all).length*cell,channels:4,background:'#ffffff'}}).composite(rows).png().toFile(path.join(sheetDir,`${ex.id}.png`));
}

// ---------------------------------------------------------------------------------------------

const ids=new Set();
for(const ex of EXERCISES){
 if(ids.has(ex.id))throw new Error(`Duplicate animation id ${ex.id}`);ids.add(ex.id);
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ex.id))throw new Error(`Bad id ${ex.id}`);
}
if(!manifestOnly){
 const todo=EXERCISES.filter(e=>!only||only.includes(e.id));
 if(only&&todo.length!==only.length)throw new Error(`Unknown id in --only: ${only.filter(i=>!ids.has(i)).join(',')}`);
 for(const ex of todo){
  const cam=camera(ex),all={};const sizes={};
  for(const name of Object.keys(CHARACTERS)){all[name]=await renderFrames(ex,name,cam);sizes[name]=await encode(ex,name,all[name]);}
  if(sheetDir)await sheet(ex,all);
  console.log(`${ex.id.padEnd(34)} ${ex.frames}f  ${Object.entries(sizes).map(([n,s])=>`${n} gif ${(s.gif/1024).toFixed(0)}KB webp ${(s.webp/1024).toFixed(0)}KB`).join('  ')}`);
 }
}

// Small head avatars for the character picker.
for(const name of Object.keys(CHARACTERS)){
 fs.mkdirSync(outDir,{recursive:true});
 await sharp(path.join(import.meta.dirname,'mascots',`${name}-head.png`)).resize(96,96,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:85,alphaQuality:90}).toFile(path.join(outDir,`mascot-${name}.webp`));
}

// Manifest: only describes files that exist, so a missing render shows up as unavailable, never as a
// broken image. The runtime manifest stays small (the app derives file paths from id + character);
// review checklists live in a separate file the app never bundles.
const has=(id,name)=>['gif','webp'].every(ext=>fs.existsSync(path.join(outDir,id,`${name}.${ext}`)))&&fs.existsSync(path.join(outDir,id,`poster-${name}.webp`));
const kb=(id,name,ext)=>{const f=path.join(outDir,id,`${name}.${ext}`);return fs.existsSync(f)?Math.round(fs.statSync(f).size/1024):null;};
const manifest={
 version:1,
 note:'Generated by scripts/exercise-animations/build.mjs. Edit exercises/*.mjs (and review status there), then rebuild.',
 animations:EXERCISES.map(ex=>({id:ex.id,name_en:ex.name_en,name_fa:ex.name_fa,catalog:ex.catalog??[],aliases:ex.aliases??[],
  equipment:ex.equipment??'',view:ex.view,motion:ex.static?'static':'dynamic',status:ex.status,frames:ex.frames,frameMs:ex.ms,
  variants:{female:has(ex.id,'female'),male:has(ex.id,'male')}})),
 pending:PENDING,
};
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,1)+'\n');
fs.writeFileSync(path.join(root,'data/exercise-animation-reviews.json'),JSON.stringify(Object.fromEntries(EXERCISES.map(ex=>[ex.id,{status:ex.status,...ex.review}])),null,1)+'\n');

// Human-readable inventory: what is done, what still needs a form review, what is missing.
const row=ex=>`| \`${ex.id}\` | ${ex.name_en} | ${ex.name_fa} | ${(ex.catalog??[]).join(', ')||'—'} | ${ex.view} | ${['female','male'].map(n=>has(ex.id,n)?`${n[0].toUpperCase()} ✓ (${kb(ex.id,n,'gif')}/${kb(ex.id,n,'webp')} KB)`:`${n[0].toUpperCase()} ✗`).join(' · ')} |`;
const head='| id | English | فارسی | catalog | view | variants (GIF/WebP) |\n|---|---|---|---|---|---|';
const verified=EXERCISES.filter(e=>e.status==='verified'),review=EXERCISES.filter(e=>e.status!=='verified');
const inv=`# Exercise animation inventory

Generated by \`node scripts/exercise-animations/build.mjs\` — do not edit by hand.

- Animations: **${EXERCISES.length}** × 2 characters (${EXERCISES.filter(e=>has(e.id,'female')&&has(e.id,'male')).length} with both variants rendered)
- Form-verified by a qualified reviewer: **${verified.length}**
- Rendered, awaiting form review: **${review.length}**
- Pending (no animation yet): **${PENDING.length}**

"Rendered" means the files exist and passed the automated checks and a frame-by-frame visual audit of the
contact sheets. It does **not** mean the technique has been signed off: set \`status:'verified'\` (with
\`reviewedBy\` / \`reviewedOn\` in the spec's review block) only after a coach has checked the movement against
the checklist in \`data/exercise-animation-reviews.json\`.

## Verified (${verified.length})

${verified.length?head+'\n'+verified.map(row).join('\n'):'_None yet._'}

## Rendered — awaiting form review (${review.length})

${head}
${review.map(row).join('\n')}

## Pending (${PENDING.length})

| Exercise | فارسی | catalog | why |
|---|---|---|---|
${PENDING.map(p=>`| ${p.name_en} | ${p.name_fa} | ${p.catalog.join(', ')||'—'} | ${p.reason} |`).join('\n')}
`;
fs.writeFileSync(path.join(import.meta.dirname,'INVENTORY.md'),inv);
console.log(`Manifest: ${manifest.animations.length} animations, ${PENDING.length} pending → ${path.relative(root,manifestPath)} (+ reviews, INVENTORY.md)`);
