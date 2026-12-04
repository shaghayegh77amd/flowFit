import {AY,G,STAND_Y,plant,frame,onHips,breathe,rep,review} from './lib.mjs';
import {mat,rect,line,shadow,EQ} from '../props.mjs';
import {add,mix} from '../rig.mjs';

/** Quadruped base shared with cat-cow: hands under shoulders, knees under hips. */
const quad=(curl,head,tilt=0)=>{const root=[98,166],lean=90+tilt;
 return {root,lean,curl,head,legs:{n:{a1:0,a2:-90,footRel:-70},f:{a1:1,a2:-89,footRel:-70}},arms:{n:{ik:[150,AY+1],bend:[-1,0]},f:{ik:[147,AY+1],bend:[-1,0]}}};};

export default [
 {id:'cat-cow',name_en:'Cat Cow',name_fa:'حرکت گربه گاو',catalog:['ex-058'],equipment:'bodyweight',
  view:'side',frames:32,ms:90,poster:0.25,
  // the lower and upper spine tilt in opposite directions so shoulders and hips stay level
  keys:[[0,quad(0,-60)],[0.25,quad(-20,-88,10)],[0.38,quad(-20,-88,10)],[0.62,quad(24,-46,-12)],[0.75,quad(24,-46,-12)],[1,quad(0,-60)]],
  props:()=>({back:mat(18,214)}),
  status:'needs_review',
  review:review('On hands and knees, hands under shoulders, knees under hips.','Inhale: let the belly drop and lift the chest and gaze (cow). Exhale: round the spine up and tuck the chin (cat).','Move through a comfortable, pain-free range with the breath.','Forcing the end range, moving only the neck, bending the elbows.')},

 {id:'hip-flexor-stretch',name_en:'Hip Flexor Stretch',name_fa:'کشش خم‌کننده لگن',catalog:['ex-060'],aliases:['Half-Kneeling Hip Flexor Stretch'],equipment:'bodyweight',
  view:'side',frames:24,ms:110,poster:0.5,static:true,
  // half-kneeling: back knee down, front foot flat; the hips glide gently forward and back
  keys:breathe({root:[116,163],lean:-2},{root:[124,165],lean:-4}),
  build:p=>({...p,head:-4,legs:{n:{ik:[86,203],foot:-90,bend:[0,1]},f:plant(152)},arms:onHips(p.root,p.lean)}),
  props:()=>({back:mat(52,190)}),
  status:'needs_review',
  review:review('Half-kneeling: back knee on a mat, front foot flat with the knee over the ankle, torso tall.','Tuck the pelvis slightly (squeeze the back-leg glute) and shift the hips forward until a stretch is felt at the front of the back hip.','Gentle stretch, held; no arching of the lower back.','Arching the lower back to go further, front knee collapsing inward, leaning the torso forward.')},

 {id:'hamstring-stretch',name_en:'Hamstring Stretch',name_fa:'کشش همسترینگ',catalog:['ex-061'],aliases:['Standing Hamstring Stretch'],equipment:'bodyweight',
  // Variant shown: standing, front heel on the floor, hinge forward with a flat back.
  view:'side',frames:24,ms:110,poster:0.5,static:true,
  keys:breathe({root:[112,140],lean:34},{root:[108,141],lean:40}),
  build:p=>{const f=frame(p.root,p.lean),thigh=f.at(-4,20);
   return {...p,head:-18,legs:{n:{ik:[156,AY-2],foot:62},f:{...plant(112),bend:[1,0]}},arms:{n:{ik:add(thigh,[16,10]),bend:[-1,0]},f:{ik:add(thigh,[13,10]),bend:[-1,0]}}};},
  props:()=>({back:shadow(130,70)}),
  status:'needs_review',
  review:review('Standing, one heel forward on the floor with the toes up and that knee straight, back knee softly bent, hands on the thighs.','Hinge forward from the hips with a flat back until a gentle stretch is felt behind the front thigh; hold and breathe.','Gentle, pain-free stretch without bouncing.','Rounding the back to reach lower, bouncing, locking the knee hard.')},

 {id:'chest-stretch',name_en:'Chest Stretch',name_fa:'کشش سینه',catalog:['ex-062'],aliases:['Standing Chest Stretch'],equipment:'bodyweight',
  // Variant shown: hands clasped behind the back, chest lifted, shoulders down.
  view:'side',frames:24,ms:110,poster:0.5,static:true,
  keys:breathe({lift:0},{lift:1}),
  build:p=>{const root=[118,STAND_Y],f=frame(root,-2),hands=f.at(-6-4*p.lift,-22-6*p.lift);
   return {root,lean:-2-2*p.lift,head:-6,legs:{n:plant(121),f:plant(116)},arms:{n:{ik:hands,bend:[0,1]},f:{ik:add(hands,[2,0]),bend:[0,1]}}};},
  props:()=>({back:shadow(118,60)}),
  status:'needs_review',
  review:review('Standing tall, hands clasped behind the back, shoulders down.','Gently straighten the arms and lift the chest, drawing the shoulder blades together; hold and breathe.','Mild stretch across the chest and front of the shoulders.','Shrugging, arching the lower back, forcing the arms up.')},

 {id:'calf-stretch',name_en:'Calf Stretch',name_fa:'کشش ساق',catalog:['ex-063'],aliases:['Wall Calf Stretch'],equipment:'bodyweight',
  view:'side',frames:24,ms:110,poster:0.5,static:true,
  keys:breathe({root:[128,142],lean:22},{root:[131,143],lean:24}),
  build:p=>({...p,head:-12,legs:{n:plant(94),f:{...plant(150),bend:[1,0]}},arms:{n:{ik:[178,96],bend:[-0.2,1]},f:{ik:[178,100],bend:[-0.2,1]}}}),
  props:()=>({back:rect(184,20,14,G-20,3,EQ.wall,'#D3C8E4',1.4)+shadow(124,90)}),
  status:'needs_review',
  review:review('Hands on a wall, one foot back with the knee straight and heel down, front knee bent.','Lean into the wall keeping the back heel on the floor until a stretch is felt in the calf; hold and breathe.','Gentle stretch; back heel stays down.','Back heel lifting, back foot turned out, bouncing.')},

 {id:'band-shoulder-rotation',name_en:'Band Shoulder Rotation',name_fa:'چرخش شانه با کش',catalog:['ex-064'],aliases:['Band External Rotation','Band Pull-Apart External Rotation'],equipment:'band',
  // Front view: elbows by the sides at 90°, forearms point at the viewer and rotate out against a light band.
  view:'front',frames:28,ms:80,poster:0.5,
  keys:rep({r:0},{r:1},{down:0.42,hold:0.14}),
  build:p=>{const s2=0.22+0.78*p.r,a=-(90*p.r+8);return {root:[120,STAND_Y],lean:0,head:0,legs:{n:{ik:[111,AY],foot:90},f:{ik:[129,AY],foot:90}},
   arms:{n:{a1:-6,a2:a,s2},f:{a1:6,a2:-a,s2}}};},
  props:({hands})=>({back:shadow(120,58),front:`<path d="M${hands.n[0].toFixed(1)} ${hands.n[1].toFixed(1)}L${hands.f[0].toFixed(1)} ${hands.f[1].toFixed(1)}" stroke="#3A1A40" stroke-width="4" stroke-linecap="round"/><path d="M${hands.n[0].toFixed(1)} ${hands.n[1].toFixed(1)}L${hands.f[0].toFixed(1)} ${hands.f[1].toFixed(1)}" stroke="${EQ.band}" stroke-width="2.4" stroke-linecap="round"/>`}),
  status:'needs_review',
  review:review('Standing tall, elbows at the sides bent 90°, a light band held between the hands.','Keeping the elbows pinned, rotate the forearms outward to stretch the band, then return slowly.','Comfortable external rotation; elbows never leave the sides.','Elbows drifting away from the body, shrugging, using a band that is too heavy.')},
];
