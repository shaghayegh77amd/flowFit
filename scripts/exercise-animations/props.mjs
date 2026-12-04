// Equipment drawn around the mascots. Muted lavender-greys keep the character the visual focus;
// outlines use the character outline colour at a lighter weight so both read as one illustration.
import {add,sub,len,mix,dir} from './rig.mjs';

export const G=212;        // floor line (shoe soles)
export const AY=G-7;       // ankle height when standing on the floor
const O='#3A1A40',W=1.6;
export const EQ={metal:'#8A839D',metalDark:'#4D465E',plate:'#433C55',plateRim:'#675E80',hub:'#C9C2D8',
 pad:'#9D8FC0',padDark:'#7F71A6',frame:'#C4BCD3',frameDark:'#968DAB',cable:'#5B5469',mat:'#EEE6F8',matEdge:'#D8CAEB',
 box:'#C7B8E2',boxDark:'#A895CC',belt:'#5A5268',wall:'#EFEAF5',band:'#F08BB4'};
const f1=n=>Math.round(n*10)/10;
const P=p=>`${f1(p[0])} ${f1(p[1])}`;

export const line=(a,b,w=2,color=EQ.cable,extra='')=>`<path d="M${P(a)}L${P(b)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"${extra}/>`;
export const rect=(x,y,w,h,r,fill,stroke=O,sw=W)=>`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const circle=(c,r,fill,stroke=O,sw=W)=>`<circle cx="${f1(c[0])}" cy="${f1(c[1])}" r="${f1(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const polygon=(pts,fill,stroke=O,sw=W)=>`<path d="M${pts.map(P).join('L')}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
/** A thick rounded bar between two points (machine arms, rails, benches seen at an angle). */
export const beam=(a,b,w,fill=EQ.frame)=>line(a,b,w+W*2,O)+line(a,b,w,fill);

export const shadow=(cx,w,y=G)=>`<ellipse cx="${f1(cx)}" cy="${f1(y+1.5)}" rx="${f1(w/2)}" ry="3.2" fill="#3A1A40" opacity=".1"/>`;
export const mat=(x0,x1)=>rect(x0,G-1,x1-x0,5,2.5,EQ.mat,EQ.matEdge,1.2);

/** Barbell seen end-on (side views): the near plate with its sleeve. */
export const plateSide=(c,r=15)=>circle(c,r,EQ.plate)+circle(c,r*0.72,'none',EQ.plateRim,1.4)+circle(c,r*0.22,EQ.hub,O,1.2);
/** Barbell seen from the front: bar plus plates at both ends. */
export function barbellFront(c,half=60,r=16){
 let s=line([c[0]-half-8,c[1]],[c[0]+half+8,c[1]],5.4,O)+line([c[0]-half-8,c[1]],[c[0]+half+8,c[1]],3.4,EQ.metal);
 for(const o of [-1,1])s+=rect(c[0]+o*half-3.5,c[1]-r,7,r*2,2.5,EQ.plate)+rect(c[0]+o*(half-5.5)-1.8,c[1]-r*0.45,3.6,r*0.9,1,EQ.metalDark);
 return s;
}
/** Dumbbell seen end-on (handle points at the viewer). */
export const dumbbellEnd=(c,r=6.8)=>circle(c,r,EQ.plate)+circle(c,r*0.55,'none',EQ.plateRim,1.2)+circle(c,1.6,EQ.hub,'none');
/** Dumbbell with its handle along `angle` (see dir()). */
export function dumbbell(c,angle,half=10,head=[5.5,7.5]){
 const v=dir(angle),a=add(c,v,-half),b=add(c,v,half);
 const headAt=p=>{const n=[-v[1],v[0]],h=head[1],w=head[0];
  const q=[add(add(p,v,-w/2),n,-h),add(add(p,v,w/2),n,-h),add(add(p,v,w/2),n,h),add(add(p,v,-w/2),n,h)];return polygon(q,EQ.plate);};
 return line(a,b,4.6,O)+line(a,b,2.8,EQ.metal)+headAt(a)+headAt(b);
}
/** Kettlebell-free cable gear */
export const pulley=c=>circle(c,4.6,EQ.frame)+circle(c,1.5,O,'none');
export const cable=(a,b)=>line(a,b,1.4,EQ.cable);
/** Cable tower: post, top/bottom pulleys and a weight stack. */
export function tower(x,top=40,{stackTop=150}={}){
 return rect(x-5,top,10,G-top,3,EQ.frame)+rect(x-16,stackTop,11,G-stackTop-2,2,EQ.plate)+line([x-16,stackTop+12],[x-5,stackTop+12],1,EQ.plateRim)+line([x-16,stackTop+24],[x-5,stackTop+24],1,EQ.plateRim)+rect(x-20,G-4,40,5,2,EQ.frameDark);
}
export function bench(x0,x1,top,{pad=7,legs=true}={}){
 let s='';if(legs)s+=rect(x0+6,top+pad,5,G-top-pad,2,EQ.frameDark)+rect(x1-11,top+pad,5,G-top-pad,2,EQ.frameDark)+rect(x0+2,G-3,x1-x0-4,4,2,EQ.frameDark);
 return s+rect(x0,top,x1-x0,pad,3.5,EQ.pad);
}
/** Padded board between two points (inclined benches, back rests). */
export function board(a,b,thick=7,fill=EQ.pad){
 const v=sub(b,a),l=len(v),u=[v[0]/l,v[1]/l],n=[-u[1],u[0]];
 return polygon([add(a,n,-thick/2),add(b,n,-thick/2),add(b,n,thick/2),add(a,n,thick/2)],fill);
}
export const box=(x0,x1,top)=>rect(x0,top,x1-x0,G-top,3,EQ.box)+line([x0+4,top+6],[x1-4,top+6],1.2,EQ.boxDark);
export const roller=(c,r=5.5)=>circle(c,r,EQ.padDark)+circle(c,1.6,EQ.hub,'none');
/** Floor marks that slide backwards so a walking/crawling character stays centred without camera moves. */
export function floorTicks(t,{speed=1,spacing=40,x0=20,x1=220}={}){
 let s='';const off=((t*speed*spacing)%spacing+spacing)%spacing;
 for(let x=x0-off+spacing;x<x1;x+=spacing)s+=line([x,G+4],[x+12,G+4],2,'#D9CDEA');
 return s;
}
export {mix,dir,add};
