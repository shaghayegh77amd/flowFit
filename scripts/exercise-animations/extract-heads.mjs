#!/usr/bin/env node
// Cuts the approved FitFlow mascot heads out of the reference character sheets, so every exercise
// animation reuses the exact approved face, hair and headband instead of a redrawn one.
//
//   node scripts/exercise-animations/extract-heads.mjs --female <sheet.png> --male <sheet.png>
//
// Writes scripts/exercise-animations/mascots/{female,male}-head.png (transparent, 256px wide).
// The crop boxes and chin lines below are tuned to the approved sheets (1024x1536, main pose on the
// left). A new sheet needs new numbers; check the output against the sheet before regenerating.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const args=process.argv.slice(2),opt=n=>{const i=args.indexOf(`--${n}`);return i>=0?args[i+1]:null;};
const out=path.join(import.meta.dirname,'mascots');

const SHEETS={
 // bg: colour of the sheet background, flood-filled from the crop border.
 // chin: rows below it keep only hair (the neck and shirt come from the vector body).
 // clear: [x0,y0,x1,y1] boxes (crop coordinates) holding decoration that is not part of the head.
 male:{crop:[40,0,440,480],bg:[0,0,0],tol:14,soft:40,chin:392,keepHairBelowChin:false,clear:[]},
 female:{crop:[50,100,480,460],bg:[254,254,254],tol:70,soft:140,chin:410,keepHairBelowChin:true,clear:[[0,300,120,460],[0,0,200,22]]},
};

async function extract(name,file){
 const s=SHEETS[name];const [left,top,width,height]=s.crop;
 const {data,info}=await sharp(file).extract({left,top,width,height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=info.width,h=info.height,px=i=>[data[i*4],data[i*4+1],data[i*4+2]];
 const dist=(i,c)=>{const p=px(i);return Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);};
 // 1. Background: flood fill from the border through pixels close to the sheet colour.
 const bg=new Uint8Array(w*h),stack=[];
 for(let x=0;x<w;x++)stack.push(x,(h-1)*w+x);
 for(let y=0;y<h;y++)stack.push(y*w,y*w+w-1);
 while(stack.length){const i=stack.pop();if(bg[i]||dist(i,s.bg)>s.tol)continue;bg[i]=1;const x=i%w,y=(i/w)|0;
  if(x>0)stack.push(i-1);if(x<w-1)stack.push(i+1);if(y>0)stack.push(i-w);if(y<h-1)stack.push(i+w);}
 const hair=i=>{const [r,g,b]=px(i);return r<150&&g<95&&b<100&&r>=b&&r>=g;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;let a=255;
  if(bg[i])a=0;
  else if(s.clear.some(([x0,y0,x1,y1])=>x>=x0&&x<x1&&y>=y0&&y<y1))a=0;
  else if(y>=s.chin&&!(s.keepHairBelowChin&&hair(i)))a=0;
  // Soften the edge against the background: pixels next to it fade by their similarity to it.
  else if((x>0&&bg[i-1])||(x<w-1&&bg[i+1])||(y>0&&bg[i-w])||(y<h-1&&bg[i+w]))a=Math.round(255*Math.min(1,dist(i,s.bg)/s.soft));
  data[i*4+3]=a;
 }
 // Remove isolated specks left by the chin cut (hair pixels separated from the head).
 const seen=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++){
  if(seen[i]||!data[i*4+3])continue;
  const comp=[],q=[i];seen[i]=1;
  while(q.length){const j=q.pop();comp.push(j);const x=j%w,y=(j/w)|0;
   for(const k of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1])if(k>=0&&!seen[k]&&data[k*4+3]){seen[k]=1;q.push(k);}}
  if(comp.length<400)for(const j of comp)data[j*4+3]=0;
 }
 fs.mkdirSync(out,{recursive:true});
 const target=path.join(out,`${name}-head.png`);
 await sharp(data,{raw:{width:w,height:h,channels:4}}).trim({threshold:0}).resize({width:256}).png({compressionLevel:9}).toFile(target);
 const meta=await sharp(target).metadata();
 console.log(`${name}: ${target} (${meta.width}x${meta.height})`);
}

const female=opt('female'),male=opt('male');
if(!female||!male){console.error('Usage: extract-heads.mjs --female <sheet.png> --male <sheet.png>');process.exit(1);}
await extract('female',female);
await extract('male',male);
