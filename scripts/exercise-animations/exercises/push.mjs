import {AY,G,plant,frame,rep,review,rootFromShoulder} from './lib.mjs';
import {plateSide,dumbbellEnd,dumbbell,shadow,bench,board,beam,rect,mat,EQ} from '../props.mjs';
import {add,sub,dir} from '../rig.mjs';

/** Supine on a flat bench: shoulders at S, feet planted past the end of the bench. */
const S_BENCH=[86,151];
const supine=(hands,{bend=[0.25,1]}={})=>({root:rootFromShoulder(S_BENCH,-90),lean:-90,head:24,
 legs:{n:{...plant(168),bend:[0.3,-1]},f:{...plant(164),bend:[0.3,-1]}},
 arms:{n:{ik:hands,bend},f:{ik:add(hands,[-3,0]),bend}}});
const flatBench=()=>bench(36,142,165,{pad:9});
/**
 * Front/top views of a horizontal arm arc: theta is the angle between the upper arm and the frontal
 * plane (0 = straight out to the side, 90 = pointing at the viewer, >90 = crossing inward).
 * Returns the projected FK for both arms.
 */
function arc(theta,{fore=null,bendIn=10}={}){
 const c=Math.cos(theta*Math.PI/180),side=c>=0?1:-1,s1=Math.max(0.08,Math.abs(c));
 const forearm=fore??(a=>a);
 return {n:{a1:-90*side,s1,a2:forearm(-90*side+(side>0?bendIn:-bendIn)),s2:fore?1:s1},f:{a1:90*side,s1,a2:forearm(90*side-(side>0?bendIn:-bendIn)),s2:fore?1:s1}};
}

/** Straight body from the feet to the shoulders (push-up family); shoulder S, toes behind. */
function pushBody(S,feet,hand,{head=-30}={}){
 const d=sub(S,feet),lean=90-Math.atan2(-d[1],d[0])*180/Math.PI;
 return {root:rootFromShoulder(S,lean),lean,head,legs:{n:{a1:-lean,a2:-lean,footRel:-78},f:{a1:-lean+1,a2:-lean+1,footRel:-78}},
  arms:{n:{ik:hand,bend:[-1,-0.2]},f:{ik:add(hand,[-3,0]),bend:[-1,-0.2]}}};
}

export default [
 {id:'barbell-bench-press',name_en:'Barbell Bench Press',name_fa:'پرس سینه هالتر',catalog:['ex-020'],aliases:['Bench Press'],equipment:'barbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({bar:[S_BENCH[0]+5,104]},{bar:[S_BENCH[0]+12,133]}),
  build:p=>supine(p.bar),
  props:({hands})=>({back:flatBench(),front:plateSide(add(hands.n,[0,0]),16)}),
  status:'needs_review',
  review:review('Lying on the bench with eyes under the bar, feet flat, shoulder blades pulled back, bar over the shoulders with straight arms.','Lower the bar to the lower chest with elbows about 45–70° from the body, then press back up over the shoulders.','Bar touches the lower chest lightly, to full arm extension without bouncing.','Bouncing the bar off the chest, flaring the elbows to 90°, lifting the hips off the bench.')},

 {id:'dumbbell-bench-press',name_en:'Dumbbell Bench Press',name_fa:'پرس سینه دمبل',catalog:['ex-021'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({bar:[S_BENCH[0]+5,104]},{bar:[S_BENCH[0]+11,137]}),
  build:p=>supine(p.bar),
  props:({hands})=>({back:flatBench(),mid:dumbbellEnd(hands.f,7),front:dumbbellEnd(hands.n,7.5)}),
  status:'needs_review',
  review:review('Lying on the bench, feet flat, dumbbells over the shoulders with straight arms.','Lower the dumbbells to the sides of the chest with forearms vertical, then press up and slightly in.','Dumbbells to about chest level (a comfortable stretch), to straight arms.','Dropping the dumbbells too low, flaring the elbows, clanking the dumbbells at the top.')},

 {id:'incline-dumbbell-press',name_en:'Incline Dumbbell Press',name_fa:'پرس بالا سینه دمبل',catalog:['ex-022'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({press:1},{press:0}),
  build:p=>{const root=[98,162],lean=-52,f=frame(root,lean),S=f.S,hand=[S[0]+4+4*(1-p.press),S[1]-6-36*p.press];
   return {root,lean,head:30,legs:{n:{...plant(150),bend:[0.3,-1]},f:{...plant(146),bend:[0.3,-1]}},arms:{n:{ik:hand,bend:[0,1]},f:{ik:add(hand,[-3,0]),bend:[0,1]}}};},
  props:({sk,hands})=>({back:board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-6),add(add(sk.S,sk.front,-16),sk.up,14),9)+board([76,174],[118,174],9)+beam([96,178],[96,G],6,EQ.frameDark)+beam([62,G-2],[140,G-2],4,EQ.frameDark),
   mid:dumbbellEnd(hands.f,7),front:dumbbellEnd(hands.n,7.5)}),
  status:'needs_review',
  review:review('Bench at about 30–45°, back and head supported, dumbbells over the upper chest.','Lower the dumbbells to the sides of the upper chest, then press up over the shoulders.','To a comfortable stretch at upper-chest level, then to straight arms.','Bench set too steep (turns into a shoulder press), arching off the bench, flaring the elbows.')},

 {id:'dumbbell-fly',name_en:'Dumbbell Fly',name_fa:'قفسه سینه دمبل',catalog:['ex-023'],equipment:'dumbbell',
  // Seen from above (character lying face-up on the bench) so the wide arc is visible.
  view:'front',frames:30,ms:76,poster:0.5,
  keys:rep({theta:96},{theta:6},{down:0.44,hold:0.1}),
  // thighs along the bench, lower legs hanging off its end to the floor (pointing away from the viewer)
  build:p=>({root:[120,138],lean:0,head:0,legs:{n:{a1:-4,a2:-38,s2:0.45},f:{a1:4,a2:38,s2:0.45}},arms:arc(p.theta,{bendIn:12})}),
  props:({hands})=>({back:rect(104,24,32,160,10,EQ.pad)+shadow(120,70,190),front:dumbbell(hands.n,0,8)+dumbbell(hands.f,0,8)}),
  extent:[[40,20],[200,200]],
  status:'needs_review',
  review:review('Lying on a flat bench (shown from above), dumbbells over the chest, palms facing, elbows slightly bent.','Open the arms in a wide arc out to the sides keeping the elbow bend fixed, then bring the dumbbells back together over the chest.','Down until the upper arms are about level with the shoulders — a comfortable chest stretch.','Bending the elbows into a press, lowering far below shoulder level, dropping the weights fast.')},

 {id:'pec-deck-fly',name_en:'Pec Deck Fly',name_fa:'فلای دستگاه',catalog:['ex-024'],aliases:['Pec Deck','Machine Fly'],equipment:'machine',
  view:'front',frames:28,ms:76,poster:0.5,
  keys:rep({close:0},{close:1},{down:0.42,hold:0.12}),
  build:p=>({root:[120,160],lean:0,head:0,legs:{n:{ik:[106,AY],s1:0.4,foot:90},f:{ik:[134,AY],s1:0.4,foot:90}},
   arms:arc(4+100*p.close,{bendIn:14})}),
  // handle version: arms almost straight at shoulder height, hands meet in front of the chest
  props:({hands})=>({back:rect(94,70,52,92,10,EQ.pad)+rect(84,166,72,10,4,EQ.pad)+beam([120,176],[120,G],8,EQ.frameDark)+beam([80,G-2],[160,G-2],5,EQ.frameDark)+beam([60,52],[180,52],5,EQ.frame),
   front:beam(add(hands.n,[0,-9]),add(hands.n,[0,9]),4,EQ.metal)+beam(add(hands.f,[0,-9]),add(hands.f,[0,9]),4,EQ.metal)}),
  status:'needs_review',
  review:review('Seated tall, back on the pad, handles at chest height with a slight elbow bend.','Bring the pads together in front of the chest in a hugging arc, squeeze, then open slowly.','From a comfortable chest stretch (elbows just behind the shoulders) until the pads meet.','Shoulders rolling forward, letting the weight pull the arms too far back, jerking.')},

 {id:'push-up',name_en:'Push-Up',name_fa:'شنا سوئدی',catalog:['ex-025'],aliases:['Pushup'],equipment:'bodyweight',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({y:160},{y:186},{down:0.44,hold:0.1}),
  build:p=>pushBody([150+(p.y-160)*0.15,p.y],[40,200],[152,AY]),
  props:()=>({back:mat(14,196)}),
  status:'needs_review',
  review:review('Hands under the shoulders slightly wider than shoulder width, body in a straight line on the toes.','Bend the elbows (about 45° from the body) to lower the whole body as one unit, then push back up.','Chest close to the floor, to straight arms.','Hips sagging or piking, flaring the elbows wide, only moving the head.')},

 {id:'incline-push-up',name_en:'Incline Push-up',name_fa:'شنا روی میز',catalog:[],aliases:['Table Push-up'],equipment:'bodyweight',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({y:122},{y:148},{down:0.44,hold:0.1}),
  build:p=>pushBody([152+(p.y-122)*0.18,p.y],[52,203],[158,165],{head:-34}),
  props:()=>({back:bench(150,206,168,{pad:8})+shadow(90,90)}),
  status:'needs_review',
  review:review('Hands on a sturdy table or bench edge, body straight from head to heels.','Bend the elbows to bring the chest to the edge, then push away to straight arms.','Chest close to the edge, to straight arms; a higher surface makes it easier.','Hips sagging, flaring the elbows, using an unstable surface.')},

 {id:'machine-chest-press',name_en:'Machine Chest Press',name_fa:'پرس سینه دستگاه',catalog:[],aliases:['Chest Press Machine','Seated Chest Press'],equipment:'machine',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({press:0},{press:1},{down:0.42,hold:0.12}),
  build:p=>{const root=[96,158],lean=-6,f=frame(root,lean),hand=add(f.S,[12+30*p.press,10]);
   return {root,lean,head:-4,legs:{n:{...plant(140)},f:{...plant(136)}},arms:{n:{ik:hand,bend:[-1,0.3]},f:{ik:add(hand,[-3,0]),bend:[-1,0.3]}}};},
  props:({sk,hands})=>({back:board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-6),add(add(sk.S,sk.front,-16),sk.up,12),9)+board([74,170],[120,170],9)+beam([96,174],[96,G],6,EQ.frameDark)+beam([60,G-2],[150,G-2],4,EQ.frameDark)+beam([60,40],[60,G],6,EQ.frame)+beam([60,44],[80,44],5,EQ.frame)+beam(add(hands.n,[0,-12]),[80,46],3,EQ.metalDark),
   front:beam(add(hands.n,[0,-12]),add(hands.n,[0,10]),5,EQ.metal)}),
  status:'needs_review',
  review:review('Seated with the back on the pad, handles at mid-chest height.','Press the handles forward until the arms are straight, then return slowly until the hands are beside the chest.','From hands beside the chest to straight (not locked) arms.','Lifting the back off the pad, shrugging, letting the stack slam.')},
];
