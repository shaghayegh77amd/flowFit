import {STAND_Y,AY,G,plant,frame,rep,review} from './lib.mjs';
import {dumbbellEnd,dumbbell,plateSide,shadow,bench,line,cable,pulley,tower,EQ} from '../props.mjs';
import {add,sub} from '../rig.mjs';

const stand={root:[120,STAND_Y],lean:0,head:-2,legs:{n:plant(123),f:plant(118)}};
const curlArms=(fore,upper=3)=>({n:{a1:upper,a2:fore},f:{a1:upper-4,a2:fore-4}});
const forearmAngle=j=>{const d=sub(j.wrist,j.elbow);return Math.atan2(d[0],d[1])*180/Math.PI;};

export default [
 {id:'dumbbell-biceps-curl',name_en:'Dumbbell Biceps Curl',name_fa:'جلو بازو دمبل',catalog:['ex-040'],aliases:['Dumbbell Curl','Biceps Curl'],equipment:'dumbbell',
  view:'side',frames:28,ms:70,poster:0.5,
  keys:rep({...stand,arms:curlArms(4)},{...stand,arms:curlArms(148,8)},{down:0.4,hold:0.12}),
  props:({hands})=>({back:shadow(120,60),front:dumbbellEnd(hands.n),mid:dumbbellEnd(hands.f)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells at the sides, palms facing forward, elbows close to the ribs.','Bend only at the elbows to curl the dumbbells towards the shoulders; upper arms stay still.','From fully straight arms to the dumbbells near shoulder height, then lower under control.','Swinging the torso, elbows drifting forward, cutting the lowering phase short.')},

 {id:'barbell-curl',name_en:'Barbell Curl',name_fa:'جلو بازو هالتر',catalog:['ex-041'],equipment:'barbell',
  view:'side',frames:28,ms:70,poster:0.5,
  keys:rep({...stand,arms:curlArms(6)},{...stand,arms:curlArms(146,8)},{down:0.4,hold:0.12}),
  props:({hands})=>({back:shadow(120,60),front:plateSide(hands.n,11)}),
  status:'needs_review',
  review:review('Standing tall, bar at the thighs with an underhand shoulder-width grip, elbows by the sides.','Curl the bar up by bending the elbows only, then lower to straight arms.','From straight arms to the bar near the shoulders.','Leaning back to swing the bar, elbows moving forward, partial lowering.')},

 {id:'hammer-curl',name_en:'Hammer Curl',name_fa:'جلو بازو چکشی',catalog:['ex-042'],equipment:'dumbbell',
  view:'side',frames:28,ms:70,poster:0.5,
  keys:rep({...stand,arms:curlArms(4)},{...stand,arms:curlArms(146,8)},{down:0.4,hold:0.12}),
  // neutral grip: the handle stays across the forearm, so the dumbbell turns with it
  props:({hands,sk})=>({back:shadow(120,60),front:dumbbell(hands.n,forearmAngle(sk.limbs.n)+90,9),mid:dumbbell(hands.f,forearmAngle(sk.limbs.f)+90,9)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells at the sides with palms facing the body (thumbs forward).','Curl with the palms kept facing each other, elbows fixed at the sides, then lower fully.','From straight arms to the dumbbells near the shoulders.','Swinging, letting the elbows travel forward, rotating the wrists.')},

 {id:'cable-biceps-curl',name_en:'Cable Biceps Curl',name_fa:'جلو بازو سیم‌کش',catalog:[],aliases:['Cable Curl','Cable Bar Curl'],equipment:'cable',
  view:'side',frames:28,ms:70,poster:0.5,
  keys:rep({...stand,root:[112,STAND_Y],legs:{n:plant(115),f:plant(110)},arms:curlArms(8)},{...stand,root:[112,STAND_Y],legs:{n:plant(115),f:plant(110)},arms:curlArms(146,8)},{down:0.4,hold:0.12}),
  props:({hands})=>({back:tower(196,40,{stackTop:150})+pulley([190,204])+shadow(112,60),front:cable([190,204],hands.n)+line(add(hands.n,[0,-5]),add(hands.n,[0,5]),3.2,EQ.metalDark)}),
  status:'needs_review',
  review:review('Facing a low pulley with a bar or rope, elbows by the sides.','Curl the handle up by bending the elbows, then lower against the cable with control.','From straight arms to the hands near the shoulders.','Leaning back, elbows drifting forward, letting the stack pull the arms down fast.')},

 {id:'cable-triceps-pushdown',name_en:'Cable Triceps Pushdown',name_fa:'پشت بازو سیم‌کش',catalog:['ex-043'],aliases:['Triceps Extension','Triceps Pushdown','Cable Triceps Extension','Rope Pushdown'],equipment:'cable',
  view:'side',frames:28,ms:70,poster:0.5,
  keys:rep({a2:112},{a2:4},{down:0.4,hold:0.12}),
  build:p=>({root:[114,STAND_Y+1],lean:8,head:-6,legs:{n:plant(119),f:plant(114)},arms:{n:{a1:6,a2:p.a2},f:{a1:3,a2:p.a2-3}}}),
  props:({hands})=>({back:tower(196,30,{stackTop:150})+pulley([190,40])+shadow(116,60),front:cable([190,40],hands.n)+line(add(hands.n,[-3,-4]),add(hands.n,[3,4]),3.2,EQ.metalDark)}),
  status:'needs_review',
  review:review('Facing a high pulley, elbows pinned to the sides, forearms about parallel to the floor.','Push the handle down by straightening the elbows only, then let it rise back to the start.','From about 90° elbow bend to straight arms.','Elbows flaring or moving forward, leaning over the handle, shrugging.')},

 {id:'overhead-dumbbell-triceps-extension',name_en:'Overhead Dumbbell Triceps Extension',name_fa:'پشت بازو دمبل بالای سر',catalog:['ex-044'],aliases:['Overhead Triceps Extension','Dumbbell Overhead Extension'],equipment:'dumbbell',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({a2:182},{a2:300},{down:0.42,hold:0.12}),
  // upper arms just behind vertical so they pass the back of the head, leaving the face visible
  build:p=>({...stand,arms:{n:{a1:186,a2:p.a2},f:{a1:184,a2:p.a2-2}}}),
  props:({hands,sk})=>({back:shadow(120,60),front:dumbbell(hands.n,forearmAngle(sk.limbs.n),9,[7,9])}),
  status:'needs_review',
  review:review('Standing tall, one dumbbell held overhead with both hands, elbows close to the head.','Bend the elbows to lower the dumbbell behind the head, upper arms still, then straighten.','From straight arms overhead to the dumbbell behind the head at a comfortable stretch.','Elbows flaring wide, arching the lower back, moving the upper arms.')},

 {id:'bench-dip',name_en:'Bench Dip',name_fa:'دیپ نیمکت',catalog:['ex-045'],equipment:'bodyweight',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({y:0},{y:1},{down:0.42,hold:0.1}),
  build:p=>{const S=[110,126+24*p.y],root=add(S,[0,46]);return {root:[S[0]-2,S[1]+44],lean:2,head:-4,legs:{n:{ik:[176,203],footRel:80},f:{ik:[172,203],footRel:80}},arms:{n:{ik:[102,172],bend:[-1,0]},f:{ik:[99,172],bend:[-1,0]}}};},
  props:()=>({back:bench(50,106,170,{pad:8})}),
  status:'needs_review',
  review:review('Hands on the bench edge behind you, fingers forward, legs extended with heels on the floor.','Bend the elbows (pointing back) to lower the hips, then press up to straight arms.','Down until the upper arms are about parallel to the floor or as far as the shoulders are comfortable.','Elbows flaring out, shoulders rolling forward, dropping too deep.')},
];
