import {AY,G,STAND_Y,plant,frame,rep,review} from './lib.mjs';
import {plateSide,dumbbell,dumbbellEnd,shadow,bench,board,beam,rect,line,cable,pulley,tower,roller,barbellFront,EQ} from '../props.mjs';
import {add,mix,dir} from '../rig.mjs';

/** Seated front view (thighs point at the viewer, so they are foreshortened). */
const seatedFront=(root=[120,160])=>({root,lean:0,head:0,legs:{n:{ik:[107,AY],s1:0.38,foot:90},f:{ik:[133,AY],s1:0.38,foot:90}}});
const stance=(x=120)=>({n:plant(x+3),f:plant(x-2)});

export default [
 {id:'lat-pulldown',name_en:'Lat Pulldown',name_fa:'لت سیم‌کش',catalog:['ex-026'],aliases:['Lat Pulldown (Front)','Front Lat Pulldown'],equipment:'cable',
  view:'front',frames:30,ms:72,poster:0.5,
  keys:rep({pull:0},{pull:1},{down:0.42,hold:0.12}),
  build:p=>{const y=mix([0,66],[0,116],p.pull)[1],w=mix([0,40],[0,37],p.pull)[1];
   return {...seatedFront(),arms:{n:{ik:[120-w,y],bend:[-1,0.6]},f:{ik:[120+w,y],bend:[1,0.6]}}};},
  props:({hands})=>{const y=hands.n[1];
   return {back:beam([120,18],[120,30],5,EQ.frame)+pulley([120,26])+cable([120,30],[120,y-4])+rect(84,166,72,10,4,EQ.pad)+beam([120,176],[120,G],8,EQ.frameDark)+beam([80,G-2],[160,G-2],5,EQ.frameDark),
    mid:rect(92,150,56,9,4,EQ.padDark),
    front:line([hands.n[0]-12,y-5],[hands.n[0]-2,y],4.6,'#3A1A40')+line([hands.n[0]-12,y-5],[hands.n[0]-2,y],2.8,EQ.metal)+line([hands.f[0]+12,y-5],[hands.f[0]+2,y],4.6,'#3A1A40')+line([hands.f[0]+12,y-5],[hands.f[0]+2,y],2.8,EQ.metal)+line([hands.n[0]-2,y],[hands.f[0]+2,y],4.6,'#3A1A40')+line([hands.n[0]-2,y],[hands.f[0]+2,y],2.8,EQ.metal)};},
  draw:{armsOver:true},
  status:'needs_review',
  review:review('Seated with thighs under the pad, hands wider than shoulders on the bar, arms straight overhead.','Pull the bar down in front of the face to the upper chest by driving the elbows down and back; return with control.','From straight arms overhead to the bar at upper-chest height.','Leaning far back, pulling the bar behind the neck, using momentum, shrugging.')},

 {id:'seated-cable-row',name_en:'Seated Cable Row',name_fa:'قایقی سیم‌کش',catalog:['ex-027'],aliases:['Cable Row','Close Grip Cable Row'],equipment:'cable',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({pull:0},{pull:1},{down:0.42,hold:0.12}),
  build:p=>{const lean=12-12*p.pull,root=[94,169],f=frame(root,lean),hand=mix(add(f.S,[40,16]),add(f.at(18,14),[0,0]),p.pull);
   return {root,lean,head:-4,legs:{n:{ik:[156,176],foot:70,bend:[0.2,-1]},f:{ik:[153,176],foot:70,bend:[0.2,-1]}},arms:{n:{ik:hand,bend:[-1,0.2]},f:{ik:add(hand,[-3,0]),bend:[-1,0.2]}}};},
  props:({hands})=>({back:bench(50,140,178,{pad:7})+rect(164,150,8,40,3,EQ.frameDark)+tower(196,120,{stackTop:150}),
   front:cable([190,178],hands.n)+pulley([190,178])+line(add(hands.n,[2,-5]),add(hands.n,[2,5]),3,EQ.metalDark)}),
  status:'needs_review',
  review:review('Seated tall, feet on the platform with soft knees, arms extended holding the handle.','Pull the handle to the lower ribs, drawing the shoulder blades back and keeping elbows close; extend the arms with control.','From straight arms (shoulders allowed to reach slightly forward) to the handle touching the abdomen.','Rocking the torso back and forth, rounding the back, shrugging towards the ears.')},

 {id:'one-arm-dumbbell-row',name_en:'One Arm Dumbbell Row',name_fa:'زیربغل دمبل تک‌دست',catalog:['ex-028'],aliases:['One Arm DB Row','Single Arm Dumbbell Row'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({pull:0},{pull:1},{down:0.42,hold:0.12}),
  build:p=>{const root=[100,133],f=frame(root,80),hang=add(f.S,[-2,46]),hip=f.at(4,4),hand=mix(hang,add(hip,[0,8]),p.pull);
   return {root,lean:80,head:-42,legs:{n:plant(108),f:{a1:2,a2:-88,footRel:-80}},arms:{n:{ik:hand,bend:[-1,-1]},f:{ik:[150,170],bend:[1,-0.2]}}};},
  props:({hands})=>({back:bench(60,166,172,{pad:8}),front:dumbbell(hands.n,90,9)}),
  status:'needs_review',
  review:review('One knee and the same-side hand on a bench, back flat and about parallel to the floor, dumbbell hanging under the shoulder.','Pull the dumbbell up towards the hip, elbow close to the body, then lower to a full stretch.','From a straight arm to the dumbbell beside the lower ribs/hip.','Twisting the torso open, rounding the back, jerking the weight up.')},

 {id:'bent-over-barbell-row',name_en:'Bent Over Barbell Row',name_fa:'پارویی هالتر خم',catalog:['ex-029'],aliases:['Barbell Row'],equipment:'barbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({pull:0},{pull:1},{down:0.42,hold:0.12}),
  build:p=>{const root=[98,148],f=frame(root,52),hang=add(f.S,[-1,46]),ribs=f.at(26,16),hand=mix(hang,ribs,p.pull);
   return {root,lean:52,head:-24,legs:stance(118),arms:{n:{ik:hand,bend:[-1,-0.6]},f:{ik:add(hand,[-3,0]),bend:[-1,-0.6]}}};},
  props:({hands})=>({back:shadow(118,60),front:plateSide(hands.n,15)}),
  status:'needs_review',
  review:review('Hinged forward about 45° with a flat back and soft knees, bar hanging at arm length.','Row the bar to the lower ribs/upper abdomen by pulling the elbows back, then lower with control.','From straight arms to the bar touching the torso, torso angle unchanged.','Standing up as you pull, rounding the back, jerking with the hips.')},

 {id:'pull-up',name_en:'Pull-Up',name_fa:'بارفیکس',catalog:['ex-030'],aliases:['Pullup'],equipment:'bodyweight',
  view:'front',frames:30,ms:76,poster:0.5,
  keys:rep({up:0},{up:1},{down:0.44,hold:0.1}),
  build:p=>{const y=128-36*p.up;return {root:[120,y],lean:0,head:-2*p.up,legs:{n:{a1:4,a2:-6},f:{a1:-4,a2:6}},arms:{n:{ik:[84,42],bend:[-1,0.6]},f:{ik:[156,42],bend:[1,0.6]}}};},
  props:()=>({back:beam([56,24],[56,G],5,EQ.frame)+beam([184,24],[184,G],5,EQ.frame),preArm:line([48,42],[192,42],5.4,'#3A1A40')+line([48,42],[192,42],3.4,EQ.metal)}),
  status:'needs_review',
  review:review('Hanging from the bar with hands slightly wider than shoulders, arms straight.','Pull the elbows down and back to lift the chin over the bar, then lower to straight arms.','From a full hang to the chin above the bar.','Kicking or swinging, half reps, shrugging up with the neck.')},

 {id:'assisted-pull-up',name_en:'Assisted Pull-Up',name_fa:'بارفیکس کمکی',catalog:['ex-031'],aliases:['Machine Assisted Pull-Up'],equipment:'machine',
  view:'side',frames:30,ms:76,poster:0.5,
  keys:rep({up:0},{up:1},{down:0.44,hold:0.1}),
  build:p=>{const root=[118,146-36*p.up];return {root,lean:-4,head:-6,legs:{n:{a1:4,a2:-86,footRel:-70},f:{a1:2,a2:-88,footRel:-70}},arms:{n:{ik:[132,52],bend:[0.2,1]},f:{ik:[129,52],bend:[0.2,1]}}};},
  props:({sk})=>{const k=sk.limbs.n.knee;return {back:beam([170,30],[170,G],7,EQ.frame)+beam([126,52],[176,52],5,EQ.metal)+beam([170,k[1]+8],[120,k[1]+8],4,EQ.metalDark)+beam([150,G-2],[190,G-2],5,EQ.frameDark),
   mid:rect(k[0]-36,k[1]+4,46,8,4,EQ.pad)};},
  draw:{armBehindHead:true},
  status:'needs_review',
  review:review('Kneeling on the assist pad, hands on the handles slightly wider than shoulders, arms straight.','Pull the elbows down to lift the chin to the handles, then lower slowly to straight arms.','Full hang to the chin at handle height.','Bouncing off the pad, half reps, rounding the shoulders forward.')},

 {id:'straight-arm-pulldown',name_en:'Straight Arm Pulldown',name_fa:'پول‌اور سیم‌کش',catalog:['ex-032'],aliases:['Cable Pullover'],equipment:'cable',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({arm:142},{arm:12},{down:0.42,hold:0.12}),
  build:p=>({root:[116,STAND_Y+2],lean:24,head:-14,legs:stance(118),arms:{n:{a1:p.arm,a2:p.arm-4},f:{a1:p.arm-3,a2:p.arm-7}}}),
  props:({hands})=>({back:tower(196,30,{stackTop:150})+pulley([190,40])+shadow(118,60),front:cable([190,40],hands.n)+line(add(hands.n,[0,-6]),add(hands.n,[0,6]),3.4,EQ.metalDark)}),
  draw:{armBehindHead:true},
  status:'needs_review',
  review:review('Facing a high cable, slight hip hinge, arms straight in front holding a bar or rope.','Keeping the elbows almost straight, sweep the hands down in an arc to the thighs, then return slowly.','From arms at about head height to the hands by the thighs.','Bending the elbows into a pushdown, rocking the torso, shrugging.')},

 {id:'face-pull',name_en:'Face Pull',name_fa:'فیس پول',catalog:['ex-033'],equipment:'cable',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({pull:0},{pull:1},{down:0.42,hold:0.14}),
  build:p=>{const root=[112,STAND_Y],f=frame(root,-2),S=f.S,hand=mix(add(S,[42,4]),add(S,[10,-14]),p.pull);
   return {root,lean:-2,head:-2,legs:stance(114),arms:{n:{ik:hand,bend:[-0.6,-1]},f:{ik:add(hand,[-3,0]),bend:[-0.6,-1]}}};},
  props:({hands})=>({back:tower(196,30,{stackTop:150})+pulley([190,82])+shadow(114,60),front:cable([190,82],hands.n)+line(add(hands.n,[0,-5]),add(hands.n,[3,6]),3,EQ.metalDark)}),
  draw:{armBehindHead:true},
  status:'needs_review',
  review:review('Facing a cable at upper-chest to face height, rope held with thumbs back, arms extended.','Pull the rope towards the face, elbows high and wide, separating the hands beside the ears; return slowly.','From straight arms to the hands beside the face with shoulders externally rotated.','Leaning back, elbows dropping below the shoulders, shrugging.')},

 {id:'back-extension',name_en:'Back Extension',name_fa:'بک اکستنشن',catalog:[],aliases:['45 Degree Back Extension','Hyperextension'],equipment:'machine',
  view:'side',frames:30,ms:76,poster:0.5,
  keys:rep({lean:140},{lean:46},{down:0.44,hold:0.12}),
  build:p=>{const root=[118,140];return {root,lean:p.lean,head:-10-(p.lean-46)*0.3,legs:{n:{a1:-45,a2:-45,footRel:90},f:{a1:-44,a2:-44,footRel:90}},arms:{n:{ik:frame(root,p.lean).at(34,14),bend:[1,0]},f:{ik:frame(root,p.lean).at(34,11),bend:[1,0]}}};},
  // hip pad in front of the upper thighs, ankle roller behind the heels, frame at 45°
  props:({sk})=>{const a=sk.limbs.n.ankle,d=[-0.707,0.707],ant=[0.707,0.707],pad=add(add(sk.P,d,12),ant,15);
   return {back:beam(add(pad,[4,6]),[150,G],6,EQ.frameDark)+beam(add(a,[6,10]),[40,G],5,EQ.frameDark)+beam([30,G-2],[160,G-2],5,EQ.frameDark)+board(add(a,[2,12]),add(a,[18,-4]),5,EQ.frameDark),
    front:board(add(pad,d,-14),add(pad,d,14),9,EQ.pad)+roller(add(a,[-6,-8]),5)};},
  status:'needs_review',
  review:review('On a 45° back-extension bench, hip pad just below the hip bones, heels under the ankle pad, body in a straight line.','Hinge at the hips to lower the torso with a neutral spine, then raise it back until it is in line with the legs.','From a comfortable hip bend to the body in a straight line — not past it.','Over-arching past straight at the top, rounding the back at the bottom, swinging.')},
];
