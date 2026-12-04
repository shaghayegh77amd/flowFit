// Browser regression test for mobile touch scrolling, driven by real touch input (CDP Input.dispatchTouchEvent)
// so Chromium applies touch-action, scroll latching and overscroll chaining exactly as on a phone.
// Renders the app's real stylesheets around the class structure of the shell, student cards and the coach
// program builder. Usage: npm run test:touch   (needs Playwright; prints SKIP when it is not installed)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..');

async function loadPlaywright(){
 try{return await import('playwright');}catch{}
 const npx=path.join(os.homedir(),'.npm','_npx');
 for(const d of fs.existsSync(npx)?fs.readdirSync(npx):[]){const p=path.join(npx,d,'node_modules','playwright','index.mjs');if(fs.existsSync(p))return import(pathToFileURL(p).href);}
 return null;
}
const pw=await loadPlaywright();
if(!pw){console.log('SKIP: Playwright not found (npx playwright install chromium) — touch scrolling browser test not run');process.exit(0);}

const css=['app/globals.css','app/visual-system.css','app/student-app.css','app/app-system.css'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const card=i=>`<article class="sa-card" data-card="${i}"><h2>کارت ${i}</h2><p class="sa-muted-small">متن توضیحی برای بررسی کشیدن روی محتوا و متن‌های طولانی فارسی.</p></article>`;
const pbCard=i=>`<article class="pb-card" data-pb="${i}"><header class="pb-card-head"><div class="pb-card-title"><b>حرکت ${i}</b></div></header><div class="pb-dose"><div class="sa-field pb-field"><label>ست</label><input value="3"></div><div class="sa-field pb-field"><label>تکرار</label><input value="۱۲"></div><div class="sa-field pb-field"><label>استراحت</label><input value="60"></div></div></article>`;
const html=`<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<div class="shell coach-layout"><div class="shell-content"><header class="topbar"><div class="topbar-left">FitFlow</div></header>
<div id="main" class="shell-main"><main class="page sa-page coach-page pe-page">
 <nav class="sa-meal-jump" id="strip">${Array.from({length:12},(_,i)=>`<a href="#m${i}" class="chip">وعده شماره ${i}</a>`).join('')}</nav>
 ${card(1)}${card(2)}
 <a class="sa-card" id="tap-card" href="#tapped" style="display:block">کارت قابل لمس</a>
 <div class="pe"><div class="pe-panel"><div class="pb" data-step="items">
  <nav class="pb-region pb-nav"><div class="pb-nav-list"></div></nav>
  <section class="pb-region pb-main"><header class="pb-main-head"><div class="pb-main-title"><h2>روز ۱</h2></div></header>
   <div class="pb-main-body" id="pb-body"><div class="pb-day-info" id="pb-form"><label class="sa-field pb-field">عنوان روز<input value="پایین‌تنه"></label></div>${Array.from({length:6},(_,i)=>pbCard(i)).join('')}</div></section>
 </div></div></div>
 ${Array.from({length:8},(_,i)=>card(i+3)).join('')}
 <dialog class="lib-dialog pb-lib-dialog" id="sheet"><div class="lib-sheet"><header class="lib-sheet-head"><h2>کتابخانه</h2></header>
  <div class="pb-lib-dialog-body"><div class="pb-lib"><ul class="pb-lib-results" id="lib">${Array.from({length:30},(_,i)=>`<li class="pb-lib-item"><span class="pb-lib-copy"><b>غذای ${i}</b></span></li>`).join('')}</ul></div></div>
  <footer class="lib-sheet-foot"><button id="close" type="button">تمام</button></footer></div></dialog>
</main></div><footer class="footer">FitFlow</footer></div>
<div class="mobile-nav"><a href="#nav">خانه</a></div></div>
<script>window.__clicks=[];addEventListener('click',e=>{if(e.target.id!=='close')window.__clicks.push(e.target.closest('a,button')?.id||e.target.tagName);},true);</script>
</body></html>`;

const browser=await pw.chromium.launch();
let failures=0;const check=(cond,msg)=>{console.log(`${cond?'✓':'✗'} ${msg}`);if(!cond)failures++;};
for(const [w,h] of [[360,780],[375,667],[390,844],[430,932],[768,1024]]){
 const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 const page=await ctx.newPage();await page.setContent(html);await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
 const cdp=await ctx.newCDPSession(page);
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 async function swipe(x,y,dy,dx=0){await touch('touchStart',x,y);for(let i=1;i<=12;i++){await touch('touchMove',x+dx*i/12,y+dy*i/12);await page.waitForTimeout(16);}await touch('touchEnd');await page.waitForTimeout(400);}
 const docY=()=>page.evaluate(()=>document.scrollingElement.scrollTop);
 /** Centre `sel` on screen, swipe up from its middle; the document must scroll and nothing may click. */
 async function fromSurface(sel,label){
  await page.evaluate(s=>{const e=document.querySelector(s);scrollTo(0,e.getBoundingClientRect().top+scrollY-innerHeight*0.4);window.__clicks.length=0;},sel);
  const b=await page.locator(sel).first().boundingBox(),x=b.x+b.width/2,y=Math.min(b.y+Math.min(b.height/2,30),h-120);
  const before=await docY();await swipe(x,y,-220);const after=await docY();
  check(after-before>80&&!(await page.evaluate(()=>window.__clicks.length)),`${w}px ${label}: page scrolled ${after-before}px, no click`);
 }
 await fromSurface('[data-card="2"]','content card');
 await fromSurface('#tap-card','tappable card (swipe)');
 await fromSurface('#pb-form','builder section form');
 await fromSurface('[data-pb="2"]','builder exercise card');
 await fromSurface('[data-pb="2"] input','text input inside a card');
 await fromSurface('#strip a:nth-child(2)','horizontal chip strip (vertical swipe)');

 check((await page.evaluate(()=>getComputedStyle(document.getElementById('pb-body')).overflowY))==='visible',`${w}px builder body is not a nested scroller`);
 // horizontal swipe still scrolls the strip
 await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);
 const s=await page.locator('#strip').boundingBox();
 if(await page.evaluate(()=>{const e=document.getElementById('strip');return e.scrollWidth>e.clientWidth;})){
  await page.evaluate(()=>window.__clicks.length=0);
  await swipe(s.x+s.width*0.3,s.y+s.height/2,0,200);
  check((await page.evaluate(()=>document.getElementById('strip').scrollLeft))!==0&&!(await page.evaluate(()=>window.__clicks.length)),`${w}px horizontal swipe scrolls the chip strip, no click`);
 }
 // tap activates
 await page.evaluate(()=>{const e=document.getElementById('tap-card');scrollTo(0,e.getBoundingClientRect().top+scrollY-200);window.__clicks.length=0;});
 const t=await page.locator('#tap-card').boundingBox();await touch('touchStart',t.x+t.width/2,t.y+t.height/2);await touch('touchEnd');await page.waitForTimeout(300);
 check((await page.evaluate(()=>window.__clicks))[0]==='tap-card',`${w}px tap activates the card`);
 // modal sheet: locks page, scrolls its own list, releases on close
 await page.evaluate(()=>document.getElementById('sheet').showModal());await page.waitForTimeout(200);
 const y0=await docY(),li=await page.locator('#lib li').nth(4).boundingBox();
 await swipe(li.x+li.width/2,li.y+li.height/2,-220);
 check((await docY())===y0&&(await page.evaluate(()=>document.getElementById('lib').scrollTop))>80,`${w}px open sheet: list scrolls, page behind stays locked`);
 await page.click('#close');await page.evaluate(()=>document.getElementById('sheet').close());await page.waitForTimeout(150);
 await fromSurface('[data-card="4"]','after closing the sheet');
 // nothing fixed covers the content area except the shell's own bars
 const overlay=await page.evaluate(()=>{const hit=new Set();for(let y=100;y<innerHeight-90;y+=50)for(let x=15;x<innerWidth;x+=50){const e=document.elementFromPoint(x,y);if(e&&getComputedStyle(e).position==='fixed'&&!e.closest('.mobile-nav,.topbar'))hit.add(e.className||e.tagName);}return [...hit];});
 check(overlay.length===0,`${w}px no invisible fixed overlay over content${overlay.length?': '+overlay.join(','):''}`);
 await ctx.close();
}
// Desktop keeps the independent workspace panels.
const ctx=await browser.newContext({viewport:{width:1280,height:800}});const page=await ctx.newPage();await page.setContent(html);
check((await page.evaluate(()=>getComputedStyle(document.getElementById('pb-body')).overflowY))==='auto','1280px builder body keeps its own scroll in the desktop workspace');
await browser.close();
assert.equal(failures,0,`${failures} touch scrolling check(s) failed`);
console.log('PASS: touch swipes scroll the page from cards, forms, inputs and strips at 360–768px; taps still activate; sheet lock releases');
