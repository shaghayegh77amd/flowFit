// FitFlow mascot rig: a 2D skeleton (pelvis, two-segment spine, head, two arms, two legs) posed by
// keyframes and drawn as SVG in the approved character style. The head is the approved artwork cut
// from the reference sheets (extract-heads.mjs); body, outfit and shoes are vector shapes in the
// sheet palette, so both characters share one rig, one outline weight and one colour logic.
//
// Angles: dir(a) points straight down at 0°, forward (+x, the way the character faces in a side view)
// at 90°, straight up at 180° and backward at -90°.
import fs from 'node:fs';
import path from 'node:path';

export const rad=d=>d*Math.PI/180;
export const dir=a=>[Math.sin(rad(a)),Math.cos(rad(a))];
export const add=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k];
export const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
export const len=v=>Math.hypot(v[0],v[1]);
export const lerp=(a,b,t)=>a+(b-a)*t;
export const mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
const norm=v=>{const l=len(v)||1;return [v[0]/l,v[1]/l];};
const f1=n=>Math.round(n*10)/10;
const pt=p=>`${f1(p[0])} ${f1(p[1])}`;

const OUTLINE=2.1;
const mascotDir=path.join(import.meta.dirname,'mascots');
const headData=name=>`data:image/png;base64,${fs.readFileSync(path.join(mascotDir,`${name}-head.png`)).toString('base64')}`;

/** Character definitions. Lengths are scene units (a standing character is ~190 units tall). */
export const CHARACTERS={
 female:{
  // anchor: where the neck meets the head sprite; side views use a point further back (under the
  // ear) so the 3/4 face sits forward of the shoulders.
  head:{href:()=>headData('female'),w:66,h:66*240/256,anchor:[0.62,0.86],sideAnchor:[0.48,0.84]},
  torso:46,neck:5,thigh:36,shin:34,ankle:7,upperArm:23,forearm:21,hand:6.6,
  // half thickness of the torso, side view: [front, back] at hip, waist, chest
  side:{hip:[15,18],waist:[13,13],chest:[16.5,13]},
  // half width, front view: hip, waist, shoulders
  front:{hip:19,waist:15,chest:17.5,shoulder:17},
  limb:{thigh:21,shin:16,upperArm:14,forearm:12},
  color:{shirt:'#6B2D76',shirtShade:'#57235F',stripe:'#C67CD5',legging:'#4F2358',leggingShade:'#3E1B46',legStripe:'#B76AC6',
   skin:'#F9B994',skinShade:'#EC9B78',band:'#FC8E66',shoe:'#F3E8F5',shoeShade:'#DCC8E4',shoeAccent:'#743680',sole:'#F68A3C',outline:'#3A1A40'},
 },
 male:{
  head:{href:()=>headData('male'),w:68,h:68*259/256,anchor:[0.64,0.9],sideAnchor:[0.5,0.88]},
  torso:47,neck:5,thigh:36,shin:34,ankle:7,upperArm:23,forearm:21,hand:7,
  side:{hip:[14,15],waist:[14,13],chest:[16,14]},
  front:{hip:17,waist:16,chest:20,shoulder:20.5},
  limb:{thigh:20,shin:16,upperArm:15,forearm:12.5},
  color:{shirt:'#56295F',shirtShade:'#45204D',stripe:'#C06CCC',legging:'#4B2353',leggingShade:'#3B1B42',legStripe:'#B266C2',
   skin:'#F7B28C',skinShade:'#E89470',band:'#FC8662',shoe:'#F0E3F2',shoeShade:'#D9C4E1',shoeAccent:'#6E3378',sole:'#F57F35',outline:'#3A1A40'},
 },
};

// ---------------------------------------------------------------------------------------------
// Kinematics

/** Two-bone IK. `hint` is the direction the middle joint (knee/elbow) should bulge towards. */
export function ik(root,target,a,b,hint){
 let v=sub(target,root),d=len(v);const u=norm(v);
 const dd=Math.min(Math.max(d,Math.abs(a-b)+0.5),a+b-0.05);
 const cosA=(a*a+dd*dd-b*b)/(2*a*dd),along=a*cosA,perp=a*Math.sqrt(Math.max(0,1-cosA*cosA));
 const base=add(root,u,along),p=[-u[1],u[0]];
 const m1=add(base,p,perp),m2=add(base,p,-perp);
 const pick=(sub(m1,base)[0]*hint[0]+sub(m1,base)[1]*hint[1])>=0?m1:m2;
 return {mid:pick,end:add(root,u,dd)};
}
/** Solves a pose (see exercises.mjs for the format) into joint positions. */
export function solve(c,pose,view){
 const P=pose.root,lean=pose.lean??0,curl=pose.curl??0;
 const lowerA=180-lean,upperA=180-lean-curl;
 // ts < 1 foreshortens the torso (front views of a forward lean, top-down views)
 const T=c.torso*(pose.ts??1);
 const M=add(P,dir(lowerA),T*0.48),S=add(M,dir(upperA),T*0.52);
 const up=dir(upperA),front=[-up[1],up[0]];
 const lowUp=dir(lowerA),lowFront=[-lowUp[1],lowUp[0]];
 const N=add(S,up,c.neck*(pose.ts??1));
 const headRot=(lean+curl)+(pose.head??0);
 const side=view==='side';
 // joint roots: hips and shoulders
 const hipOff=side?[0,0]:[c.front.hip*0.62,0],shOff=side?[-1.5,3.5]:[c.front.shoulder,4.5];
 const hip=s=>side?add(P,lowFront,s==='n'?1.2:-1.2):add(add(P,lowFront,(s==='n'?-1:1)*hipOff[0]),lowUp,1.5);
 const shrug=pose.shrug??0;
 const shoulder=s=>side?add(add(S,front,shOff[0]+(s==='n'?0.8:-0.8)),up,shrug-shOff[1]):add(add(S,front,(s==='n'?-1:1)*shOff[0]),up,shrug-shOff[1]);
 const limbs={};
 for(const s of ['n','f']){
  const L=pose.legs?.[s]??{},A=pose.arms?.[s]??{};
  const H=hip(s);let knee,ankle;
  // s1/s2 < 1 foreshorten a segment that points towards or away from the viewer
  const t1=c.thigh*(L.s1??1),t2=c.shin*(L.s2??1);
  if(L.ik){const r=ik(H,L.ik,t1,t2,L.bend??(side?[1,0]:[s==='n'?-1:1,0]));knee=r.mid;ankle=r.end;}
  else{knee=add(H,dir(L.a1??0),t1);ankle=add(knee,dir(L.a2??L.a1??0),t2);}
  const shinDir=norm(sub(ankle,knee));
  // foot direction: absolute angle (`foot`, 90 = toes forward on flat ground) or relative to the shin
  const footA=L.foot!==undefined?L.foot:(Math.atan2(shinDir[0],shinDir[1])*180/Math.PI)+(L.footRel??90);
  const Sh=shoulder(s);let elbow,wrist;
  const u1=c.upperArm*(A.s1??1),u2=c.forearm*(A.s2??1);
  if(A.ik){const r=ik(Sh,A.ik,u1,u2,A.bend??(side?[-1,0.4]:[s==='n'?-1:1,0.3]));elbow=r.mid;wrist=r.end;}
  else{elbow=add(Sh,dir(A.a1??0),u1);wrist=add(elbow,dir(A.a2??A.a1??0),u2);}
  limbs[s]={hip:H,knee,ankle,footA,shoulder:Sh,elbow,wrist};
 }
 return {P,M,S,N,up,front,lowUp,lowFront,headRot,limbs,lean,curl};
}

// ---------------------------------------------------------------------------------------------
// Drawing helpers

/** Smooth closed path through points (Catmull-Rom converted to cubic Béziers). */
export function smoothClosed(pts,tension=1){
 const n=pts.length;let d=`M${pt(pts[0])}`;
 for(let i=0;i<n;i++){
  const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
  const c1=add(p1,sub(p2,p0),tension/6),c2=add(p2,sub(p3,p1),-tension/6);
  d+=`C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
 }
 return d+'Z';
}
const seg=(a,b,w,color,cap='round')=>`<path d="M${pt(a)}L${pt(b)}" stroke="${color}" stroke-width="${f1(w)}" stroke-linecap="${cap}" fill="none"/>`;
const poly=(pts,w,color)=>`<path d="M${pts.map(pt).join('L')}" stroke="${color}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

function leg(c,j,dark){
 const k=c.color,w=c.limb,col=x=>dark?(k[`${x}Shade`]??k[x]):k[x];
 const hem=mix(j.knee,j.ankle,0.58);
 let s=seg(j.knee,j.ankle,w.shin+OUTLINE*2,k.outline)+seg(j.hip,j.knee,w.thigh+OUTLINE*2,k.outline);
 s+=seg(hem,j.ankle,w.shin-1,dark?k.skinShade:k.skin);
 s+=seg(j.hip,j.knee,w.thigh,col('legging'));
 s+=seg(j.knee,hem,w.shin,col('legging'));
 // capri hem line and the lilac side stripe
 const hd=norm(sub(j.ankle,j.knee)),hp=[-hd[1],hd[0]];
 s+=seg(add(hem,hp,w.shin/2),add(hem,hp,-w.shin/2),1.4,k.outline,'butt');
 s+=poly([mix(j.hip,j.knee,0.1),j.knee,mix(j.knee,hem,0.85)],2.6,dark?k.leggingShade:k.legStripe);
 return s+shoe(c,j,dark);
}
function shoe(c,j,dark){
 const k=c.color,v=dir(j.footA),w=[v[1],-v[0]],A=j.ankle;
 const P=(along,upk)=>add(add(A,v,along),w,upk);
 const body=[P(-6,4),P(-7.5,-2),P(-5,-7.5),P(8,-7.5),P(16,-6),P(17,-2),P(11,1.5),P(4,5)];
 let s=`<path d="${smoothClosed(body,0.9)}" fill="${dark?k.shoeShade:k.shoe}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 s+=`<path d="M${pt(P(-6,-5.6))}L${pt(P(15.5,-5))}" stroke="${k.sole}" stroke-width="2.2" stroke-linecap="round"/>`;
 s+=`<path d="M${pt(P(-4.5,2.5))}Q${pt(P(1,-2))} ${pt(P(9,-2.5))}" stroke="${k.shoeAccent}" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
 s+=`<path d="M${pt(P(5,3))}L${pt(P(8,1))}M${pt(P(8,4))}L${pt(P(11,1.8))}" stroke="${k.shoeAccent}" stroke-width="1.2" stroke-linecap="round"/>`;
 return s;
}
function frontShoe(c,j,s,dark){
 const k=c.color,A=j.ankle,o=s==='n'?-1:1;
 // the shoe turns with the shin (side planks, legs raised in a front view)
 const d=sub(j.ankle,j.knee),turn=-Math.atan2(d[0],d[1])*180/Math.PI;
 return `<g transform="rotate(${f1(turn)} ${f1(A[0])} ${f1(A[1])})">${frontShoeShape(k,A,o,dark)}</g>`;
}
function frontShoeShape(k,A,o,dark){
 const body=[[A[0]-7,A[1]+1],[A[0]-8.5,A[1]+6],[A[0]-6,A[1]+9],[A[0]+6,A[1]+9],[A[0]+8.5,A[1]+6],[A[0]+7,A[1]+1],[A[0],A[1]-3]].map(p=>[p[0]+o*1.5,p[1]]);
 let x=`<path d="${smoothClosed(body,0.9)}" fill="${dark?k.shoeShade:k.shoe}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 x+=`<path d="M${A[0]-6.5+o*1.5} ${A[1]+7.2}L${A[0]+6.5+o*1.5} ${A[1]+7.2}" stroke="${k.sole}" stroke-width="2" stroke-linecap="round"/>`;
 x+=`<path d="M${A[0]-2.5+o*1.5} ${A[1]+1}L${A[0]+2.5+o*1.5} ${A[1]+1}M${A[0]-2.5+o*1.5} ${A[1]+3.4}L${A[0]+2.5+o*1.5} ${A[1]+3.4}" stroke="${k.shoeAccent}" stroke-width="1.3" stroke-linecap="round"/>`;
 return x;
}
function frontLeg(c,j,s,dark){
 const k=c.color,w=c.limb,hem=mix(j.knee,j.ankle,0.58);
 let x=seg(j.hip,j.knee,w.thigh+OUTLINE*2,k.outline)+seg(j.knee,j.ankle,w.shin+OUTLINE*2,k.outline);
 x+=seg(hem,j.ankle,w.shin-1,dark?k.skinShade:k.skin)+seg(j.hip,j.knee,w.thigh,dark?k.leggingShade:k.legging)+seg(j.knee,hem,w.shin,dark?k.leggingShade:k.legging);
 const hd=norm(sub(j.ankle,j.knee)),hp=[-hd[1],hd[0]],o=s==='n'?-1:1;
 x+=seg(add(hem,hp,w.shin/2),add(hem,hp,-w.shin/2),1.4,k.outline,'butt');
 // the stripe runs down the outer side of each leg
 const od=norm(sub(j.knee,j.hip)),out=[od[1]*-o,-od[0]*-o];
 x+=poly([add(j.hip,out,w.thigh*0.36),add(j.knee,out,w.shin*0.36),add(mix(j.knee,hem,0.85),out,w.shin*0.34)],2.4,k.legStripe);
 return x+frontShoe(c,j,s,dark);
}
function arm(c,j,dark,{grip=false}={}){
 const k=c.color,w=c.limb,sleeve=mix(j.shoulder,j.elbow,0.58);
 let s=seg(j.shoulder,j.elbow,w.upperArm+OUTLINE*2,k.outline)+seg(j.elbow,j.wrist,w.forearm+OUTLINE*2,k.outline);
 s+=seg(sleeve,j.elbow,w.upperArm-0.5,dark?k.skinShade:k.skin)+seg(j.elbow,j.wrist,w.forearm,dark?k.skinShade:k.skin);
 s+=seg(j.shoulder,sleeve,w.upperArm+1,dark?k.shirtShade:k.shirt);
 const sd=norm(sub(j.elbow,j.shoulder)),sp=[-sd[1],sd[0]];
 s+=seg(add(sleeve,sp,(w.upperArm+1)/2),add(sleeve,sp,-(w.upperArm+1)/2),1.4,k.outline,'butt');
 s+=seg(add(j.shoulder,sd,-1),mix(j.shoulder,sleeve,0.85),2.4,k.stripe);
 // wristband
 const b0=mix(j.elbow,j.wrist,0.68),b1=mix(j.elbow,j.wrist,0.9);
 s+=seg(b0,b1,w.forearm+2.6+OUTLINE*2,k.outline,'butt')+seg(b0,b1,w.forearm+2.6,dark?'#E0714F':k.band,'butt');
 const hand=add(j.wrist,norm(sub(j.wrist,j.elbow)),c.hand*0.55);
 s+=`<circle cx="${f1(hand[0])}" cy="${f1(hand[1])}" r="${f1(c.hand)}" fill="${dark?k.skinShade:k.skin}" stroke="${k.outline}" stroke-width="${OUTLINE}"/>`;
 return s;
}
/** Hand centre used by props (dumbbells, bars and handles sit here). */
export const handAt=(c,j)=>add(j.wrist,norm(sub(j.wrist,j.elbow)),c.hand*0.55);

function torsoSide(c,sk){
 const k=c.color,{P,M,S,up,front,lowUp,lowFront}=sk,b=c.side;
 const hipF=b.hip[0],hipB=b.hip[1],wF=b.waist[0],wB=b.waist[1],cF=b.chest[0],cB=b.chest[1];
 // pelvis (leggings waistband region) first, the shirt overlaps it
 const pelvis=[add(add(P,lowFront,hipF),lowUp,4),add(add(P,lowFront,hipF+0.5),lowUp,-6),add(P,lowUp,-10.5),add(add(P,lowFront,-hipB-0.5),lowUp,-6),add(add(P,lowFront,-hipB),lowUp,5)];
 let s=`<path d="${smoothClosed(pelvis,0.85)}" fill="${k.legging}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 const hem=add(P,lowUp,5);
 const shirt=[add(hem,lowFront,hipF+0.8),add(M,lowFront,wF),add(add(S,front,cF),up,-9),add(add(S,front,cF*0.7),up,1.5),add(S,up,4.2),add(add(S,front,-cB*0.85),up,1.5),add(add(S,front,-cB),up,-9),add(M,lowFront,-wB),add(hem,lowFront,-hipB-0.8)];
 s+=`<path d="${smoothClosed(shirt,0.8)}" fill="${k.shirt}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 // hem line on the hips and the side stripe
 s+=`<path d="M${pt(add(add(S,front,-1),up,-6))}Q${pt(add(M,lowFront,-2.5))} ${pt(add(hem,lowFront,-1))}" stroke="${k.stripe}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
 return s;
}
function torsoFront(c,sk){
 const k=c.color,{P,M,S,up,front,lowUp,lowFront}=sk,b=c.front;
 const X=(base,dirv,o,u=0,ud=up)=>add(add(base,dirv,o),ud,u);
 const pelvis=[X(P,lowFront,-b.hip,5,lowUp),X(P,lowFront,-b.hip-0.5,-5,lowUp),X(P,lowFront,-3,-10,lowUp),X(P,lowFront,3,-10,lowUp),X(P,lowFront,b.hip+0.5,-5,lowUp),X(P,lowFront,b.hip,5,lowUp)];
 let s=`<path d="${smoothClosed(pelvis,0.85)}" fill="${k.legging}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 const hem=add(P,lowUp,5);
 const shirt=[X(hem,lowFront,-b.hip-1,0,lowUp),X(M,lowFront,-b.waist,0,lowUp),X(S,front,-b.chest,-8),X(S,front,-b.shoulder+1,1.5),X(S,front,-6,4.5),X(S,front,6,4.5),X(S,front,b.shoulder-1,1.5),X(S,front,b.chest,-8),X(M,lowFront,b.waist,0,lowUp),X(hem,lowFront,b.hip+1,0,lowUp)];
 s+=`<path d="${smoothClosed(shirt,0.8)}" fill="${k.shirt}" stroke="${k.outline}" stroke-width="${OUTLINE}" stroke-linejoin="round"/>`;
 for(const o of [-1,1])s+=`<path d="M${pt(X(S,front,o*(b.chest-2.5),-5))}Q${pt(X(M,lowFront,o*(b.waist-5),0,lowUp))} ${pt(X(hem,lowFront,o*(b.hip-4),0,lowUp))}" stroke="${k.stripe}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
 s+=`<path d="M${pt(X(S,front,-5,3.8))}Q${pt(X(S,front,0,0.5))} ${pt(X(S,front,5,3.8))}" stroke="${k.outline}" stroke-width="1.3" fill="none" opacity=".55"/>`;
 return s;
}
function neckAndHead(c,sk,view){
 const k=c.color,{S,N,up,headRot}=sk,h=c.head,anchor=view==='side'?h.sideAnchor:h.anchor;
 let s=seg(add(S,up,1),add(N,up,2),9+OUTLINE*2,k.outline)+seg(add(S,up,1),add(N,up,2),9,k.skin);
 s+=`<g transform="translate(${f1(N[0])} ${f1(N[1])}) rotate(${f1(headRot)})"><image href="${h.href()}" x="${f1(-anchor[0]*h.w)}" y="${f1(-anchor[1]*h.h)}" width="${f1(h.w)}" height="${f1(h.h)}"/></g>`;
 return s;
}

/**
 * Draws one solved frame. `order` decides what the near arm passes in front of; props supply
 * `back` (behind the far limbs), `mid` (between far limbs and the body) and `front` layers.
 */
export function drawCharacter(c,sk,view,{props={},hideHead=false,armsOver=true,farArmOverTorso=false,armBehindHead=false}={}){
 const L=sk.limbs;
 const head=hideHead?'':neckAndHead(c,sk,view);
 if(view==='side'){
  const farArm=arm(c,L.f,true,{grip:true}),nearArm=arm(c,L.n,false,{grip:true});
  if(armBehindHead)return [props.back,farArm,leg(c,L.f,true),props.mid,torsoSide(c,sk),leg(c,L.n,false),props.body,nearArm,head,props.preArm,props.front].join('');
  return [props.back,farArmOverTorso?'':farArm,leg(c,L.f,true),props.mid,torsoSide(c,sk),farArmOverTorso?farArm:'',leg(c,L.n,false),props.body,head,props.preArm,armsOver?nearArm:'',props.front,armsOver?'':nearArm].join('');
 }
 const legs=frontLeg(c,L.f,'f',false)+frontLeg(c,L.n,'n',false);
 const arms=arm(c,L.f,false,{grip:true})+arm(c,L.n,false,{grip:true});
 return [props.back,armsOver?'':arms,legs,props.mid,torsoFront(c,sk),props.body,head,props.preArm,armsOver?arms:'',props.front].join('');
}
