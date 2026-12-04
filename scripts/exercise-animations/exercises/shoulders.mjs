import {STAND_Y,AY,G,plant,frame,rep,review} from './lib.mjs';
import {dumbbellEnd,dumbbell,shadow,board,beam,rect,EQ} from '../props.mjs';
import {add,mix} from '../rig.mjs';

const standFront={root:[120,STAND_Y],lean:0,head:0,legs:{n:{ik:[111,AY],foot:90},f:{ik:[129,AY],foot:90}}};
const seatFront={root:[120,160],lean:0,head:0,legs:{n:{ik:[107,AY],s1:0.38,foot:90},f:{ik:[133,AY],s1:0.38,foot:90}}};
const raise=a=>({n:{a1:-a,a2:-a*0.93-4},f:{a1:a,a2:a*0.93+4}});
/**
 * Front-view overhead press: hands from shoulder height (forearms vertical) to overhead. The mascots'
 * short arms finish beside the large head rather than above it, so the lockout is drawn slightly wide.
 */
const pressArms=(p,y0)=>{const y=mix([0,y0],[0,y0-26],p)[1],w=mix([0,27],[0,32],p)[1];
 return {n:{ik:[120-w,y],bend:[-1,0.5]},f:{ik:[120+w,y],bend:[1,0.5]}};};
const benchFront=()=>rect(84,166,72,10,4,EQ.pad)+beam([120,176],[120,G],8,EQ.frameDark)+beam([84,G-2],[156,G-2],5,EQ.frameDark);

export default [
 {id:'dumbbell-lateral-raise',name_en:'Dumbbell Lateral Raise',name_fa:'نشر جانب دمبل',catalog:['ex-036'],aliases:['Side Raise','Standing Lateral Raise'],equipment:'dumbbell',
  view:'front',frames:28,ms:72,poster:0.5,
  keys:rep({...standFront,arms:raise(9)},{...standFront,arms:raise(86)},{down:0.42,hold:0.12}),
  props:({hands})=>({back:shadow(120,58),front:dumbbellEnd(hands.n,6.4)+dumbbellEnd(hands.f,6.4)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells at the sides, elbows slightly bent.','Raise the arms out to the sides, leading with the elbows, keeping the slight elbow bend fixed.','Up to about shoulder height, then lower slowly to the sides.','Shrugging the shoulders, swinging with the torso, raising well above shoulder height.')},

 {id:'seated-dumbbell-lateral-raise',name_en:'Seated Dumbbell Lateral Raise',name_fa:'نشر جانب دمبل نشسته',catalog:[],aliases:['Lateral Raise','Seated Lateral Raise'],equipment:'dumbbell',
  view:'front',frames:28,ms:72,poster:0.5,
  keys:rep({...seatFront,arms:raise(12)},{...seatFront,arms:raise(86)},{down:0.42,hold:0.12}),
  props:({hands})=>({back:benchFront(),front:dumbbellEnd(hands.n,6.4)+dumbbellEnd(hands.f,6.4)}),
  status:'needs_review',
  review:review('Seated tall on a bench, feet flat, dumbbells at the sides, elbows slightly bent.','Raise the arms out to the sides to shoulder height leading with the elbows, then lower slowly.','From the sides to about shoulder height.','Leaning or rocking, shrugging, raising far above shoulder height.')},

 {id:'dumbbell-shoulder-press',name_en:'Dumbbell Shoulder Press',name_fa:'پرس سرشانه دمبل',catalog:['ex-034'],aliases:['Dumbbell Overhead Press'],equipment:'dumbbell',
  view:'front',frames:28,ms:72,poster:0.5,
  keys:rep({p:0},{p:1},{down:0.42,hold:0.1}),
  build:p=>({...standFront,arms:pressArms(p.p,100)}),
  props:({hands})=>({back:shadow(120,58),front:dumbbell(hands.n,90,9)+dumbbell(hands.f,90,9)}),
  status:'needs_review',
  review:review('Standing tall (or seated), dumbbells at shoulder height, forearms vertical, ribs down and trunk braced.','Press the dumbbells up and slightly in until the arms are straight overhead, then lower to shoulder height.','From shoulder height to straight arms overhead.','Arching the lower back, flaring the ribs, pressing forward instead of overhead.')},

 {id:'shoulder-press-machine',name_en:'Shoulder Press Machine',name_fa:'پرس سرشانه دستگاه',catalog:[],aliases:['Machine Shoulder Press','Seated Machine Shoulder Press'],equipment:'machine',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({p:0},{p:1},{down:0.42,hold:0.1}),
  build:p=>{const root=[98,158],f=frame(root,-6),hand=add(f.S,[10,-4-38*p.p]);
   return {root,lean:-6,head:-4,legs:{n:plant(140),f:plant(136)},arms:{n:{ik:hand,bend:[-0.2,1]},f:{ik:add(hand,[-3,0]),bend:[-0.2,1]}}};},
  props:({sk,hands})=>({back:board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-6),add(add(sk.S,sk.front,-16),sk.up,20),9)+board([74,170],[120,170],9)+beam([96,174],[96,G],6,EQ.frameDark)+beam([60,G-2],[150,G-2],4,EQ.frameDark)+beam([66,20],[66,G],6,EQ.frame)+beam(add(hands.n,[2,8]),[66,hands.n[1]+8],3,EQ.metalDark),
   front:beam(add(hands.n,[-1,-8]),add(hands.n,[1,8]),5,EQ.metal)}),
  draw:{armBehindHead:true},
  status:'needs_review',
  review:review('Seated with the back on the pad, handles at about shoulder height.','Press the handles overhead until the arms are straight, then lower under control to shoulder height.','From shoulder height to straight arms overhead.','Arching away from the pad, shrugging, letting the handles drop.')},

 {id:'arnold-press',name_en:'Arnold Press',name_fa:'پرس آرنولدی',catalog:['ex-035'],equipment:'dumbbell',
  view:'front',frames:36,ms:66,poster:0.62,
  // start palms facing you with elbows in front (upper arms point at the viewer), rotate out, press
  keys:[[0,{open:0,p:0}],[0.06,{open:0,p:0}],[0.3,{open:1,p:0}],[0.52,{open:1,p:1}],[0.62,{open:1,p:1}],[0.82,{open:1,p:0}],[0.96,{open:0,p:0}],[1,{open:0,p:0}]],
  build:p=>{const s1=0.28+0.72*p.open,w0=10+17*p.open,w=w0+(32-w0)*p.p,y=100-26*p.p;
   return {...standFront,arms:{n:{ik:[120-w,y],s1,bend:[-1,0.5]},f:{ik:[120+w,y],s1,bend:[1,0.5]}}};},
  props:({hands})=>({back:shadow(120,58),front:dumbbell(hands.n,90,9)+dumbbell(hands.f,90,9)}),
  status:'needs_review',
  review:review('Dumbbells in front of the shoulders, palms facing you, elbows in front of the body.','Open the elbows out to the sides while rotating the palms forward, then press overhead; reverse on the way down.','From the front-rack position to straight arms overhead.','Rushing the rotation, arching the back, letting the elbows drop below the shoulders.')},

 {id:'dumbbell-front-raise',name_en:'Dumbbell Front Raise',name_fa:'نشر جلو دمبل',catalog:['ex-037'],aliases:['Front Raise'],equipment:'dumbbell',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({a:6},{a:88},{down:0.42,hold:0.12}),
  build:p=>({root:[118,STAND_Y],lean:0,head:-2,legs:{n:plant(121),f:plant(116)},arms:{n:{a1:p.a,a2:p.a-4},f:{a1:p.a-6,a2:p.a-10}}}),
  props:({hands})=>({back:shadow(118,60),front:dumbbellEnd(hands.n),mid:dumbbellEnd(hands.f)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells in front of the thighs, palms facing the body.','Raise the dumbbells forward with almost straight arms to shoulder height, then lower slowly.','From the thighs to about shoulder height.','Swinging with the hips, leaning back, raising far above the shoulders.')},

 {id:'bent-over-reverse-fly',name_en:'Bent Over Reverse Fly',name_fa:'نشر خم دمبل',catalog:['ex-038'],aliases:['Rear Delt Fly','Reverse Fly','Bent-Over Rear Delt Raise'],equipment:'dumbbell',
  // Facing the viewer while hinged forward, so the torso is foreshortened and the arms open sideways.
  view:'front',frames:28,ms:74,poster:0.5,
  keys:rep({a:6},{a:82},{down:0.42,hold:0.12}),
  build:p=>({root:[120,143],lean:0,ts:0.5,head:0,legs:{n:{a1:-5,a2:-4,s1:0.85,s2:0.95},f:{a1:5,a2:4,s1:0.85,s2:0.95}},arms:raise(p.a)}),
  props:({hands})=>({back:shadow(120,58),front:dumbbellEnd(hands.n,6.4)+dumbbellEnd(hands.f,6.4)}),
  status:'needs_review',
  review:review('Hinged forward with a flat back, knees soft, dumbbells hanging under the shoulders, elbows slightly bent.','Raise the arms out to the sides squeezing the shoulder blades, then lower slowly.','From hanging to the arms about level with the back.','Standing up during the lift, shrugging, swinging the weights.')},

 {id:'dumbbell-shrug',name_en:'Dumbbell Shrug',name_fa:'شراگ دمبل',catalog:['ex-039'],equipment:'dumbbell',
  view:'front',frames:24,ms:76,poster:0.5,
  keys:rep({s:0},{s:7},{down:0.36,hold:0.18}),
  build:p=>({...standFront,shrug:p.s,arms:{n:{a1:-5,a2:-4},f:{a1:5,a2:4}}}),
  props:({hands})=>({back:shadow(120,58),front:dumbbellEnd(hands.n,6.4)+dumbbellEnd(hands.f,6.4)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells at the sides, arms straight.','Lift the shoulders straight up towards the ears, pause, then lower fully.','From relaxed shoulders to the highest shrug, arms stay straight.','Rolling the shoulders, bending the elbows, jutting the head forward.')},
];
