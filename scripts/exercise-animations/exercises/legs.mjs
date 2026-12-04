import {AY,G,STAND_Y,plant,frame,onHips,rep,breathe,review,rootFromShoulder} from './lib.mjs';
import {plateSide,dumbbellEnd,dumbbell,shadow,bench,board,box,beam,rect,roller,cable,pulley,tower,polygon,line,circle,floorTicks,EQ,mat} from '../props.mjs';
import {add,dir,mix,sub} from '../rig.mjs';

const hang={n:{a1:2,a2:2},f:{a1:-2,a2:-2}};
const handsAt=(p,{back=[-1,0.5]}={})=>({n:{ik:p,bend:back},f:{ik:add(p,[-2,0.5]),bend:back}});
const sideDumbbells=({hands})=>({front:dumbbellEnd(hands.n),mid:dumbbellEnd(hands.f)});
const feetShadow=x=>({back:shadow(x,62)});

/** Back squat: bar on the upper back, hips back and down to thighs ≈ parallel, bar over mid-foot. */
const squatBuild=p=>{const f=frame(p.root,p.lean),bar=f.at(46-7,-14);return {...p,legs:{n:plant(123),f:plant(118)},arms:handsAt(add(bar,[3,1]),{back:[-1,0.8]}),bar};};

export default [
 {id:'barbell-squat',name_en:'Barbell Squat',name_fa:'اسکوات هالتر',catalog:['ex-001'],aliases:['Back Squat'],equipment:'barbell',
  view:'side',frames:30,ms:70,poster:0.5,
  keys:rep({root:[119,STAND_Y-1],lean:6,head:-4},{root:[103,172],lean:42,head:-22}),
  build:squatBuild,
  // In a true side view the near plate covers the hands and part of the neck, as it does here.
  props:({sk})=>{const bar=add(add(sk.S,sk.front,-14),sk.up,-7);return {...feetShadow(120),front:plateSide(bar,14)};},
  status:'needs_review',
  review:review('Bar on upper back (traps), feet about shoulder width, standing tall.','Hips travel back and down while knees track forward over the toes; torso leans forward to keep the bar over mid-foot.','Down until thighs are about parallel to the floor, heels down, then stand fully.','Heels lifting, knees caving in, rounding the lower back, bar drifting forward of mid-foot.')},

 {id:'goblet-squat',name_en:'Goblet Squat',name_fa:'گابلت اسکوات',catalog:['ex-002'],equipment:'dumbbell',
  view:'side',frames:30,ms:70,poster:0.5,
  keys:rep({root:[119,STAND_Y-1],lean:4,head:-2},{root:[104,177],lean:24,head:-12}),
  build:p=>{const f=frame(p.root,p.lean),db=f.at(46-14,16);return {...p,legs:{n:plant(124),f:plant(119)},arms:handsAt(db,{back:[0,1]})};},
  props:({hands})=>({...feetShadow(120),front:dumbbell(add(hands.n,[0,-1]),180,9,[6,8])}),
  status:'needs_review',
  review:review('Dumbbell held vertically against the chest, elbows down, feet shoulder width.','Sit down between the hips with an upright torso; elbows travel inside the knees.','As deep as the back stays neutral (thighs parallel or slightly below), then stand fully.','Dumbbell drifting away from the chest, heels lifting, collapsing the chest forward.')},

 {id:'leg-press',name_en:'Leg Press',name_fa:'پرس پا',catalog:['ex-003'],equipment:'machine',
  view:'side',frames:30,ms:72,poster:0.55,
  keys:rep({sled:0},{sled:1}),
  build:p=>{
   const rail=[0.707,-0.707],top=[128,121],ankle=add(top,rail,-27*p.sled);
   return {root:[84,168],lean:-52,head:28,legs:{n:{ik:ankle,foot:225,bend:[0.2,-1]},f:{ik:add(ankle,[-3,1]),foot:225,bend:[0.2,-1]}},
    arms:{n:{ik:[94,177],bend:[-0.2,-1]},f:{ik:[92,177],bend:[-0.2,-1]}},sled:p.sled};},
  props:({sk})=>{
   const a=sk.limbs.n.ankle,r=[0.707,-0.707],n=[0.707,0.707],v=dir(225),plate=add(add(a,r,9),v,6),carriage=add(plate,r,8);
   // rail under the sled path, posts to the floor, reclined seat under the back and hips
   const rail=beam([104,152],[176,80],6,EQ.frameDark)+beam([112,150],[112,G],5,EQ.frameDark)+beam([168,92],[168,G],5,EQ.frameDark)+beam([50,G-2],[176,G-2],4,EQ.frameDark);
   const sled=board(add(add(carriage,n,3),v,-22),add(add(carriage,n,3),v,20),11,EQ.frame)+plateSide(add(add(carriage,r,8),v,-12),9);
   const seat=board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-12),add(add(sk.S,sk.front,-16),sk.up,6),8)+board([66,184],[104,184],8)+beam([84,188],[84,G],5,EQ.frameDark);
   return {back:rail+sled+seat,front:board(add(plate,v,-21),add(plate,v,21),5,EQ.padDark)};},
  extent:[[40,90],[214,212]],
  status:'needs_review',
  review:review('Back and hips flat on the pad, feet hip width in the middle of the platform, knees softly unlocked.','Lower the platform by bending knees towards the chest, then press back through the whole foot.','Down until knees are about 90° without the lower back lifting off the pad; stop just short of locking the knees.','Hips rolling off the seat at the bottom, knees caving in, locking the knees out, heels lifting.')},

 {id:'romanian-deadlift',name_en:'Romanian Deadlift',name_fa:'ددلیفت رومانیایی',catalog:['ex-007'],aliases:['Barbell Romanian Deadlift','RDL'],equipment:'barbell',
  view:'side',frames:30,ms:72,poster:0.55,
  keys:rep({root:[118,STAND_Y-1],lean:5,head:-2},{root:[89,146],lean:66,head:-24}),
  build:p=>({...p,legs:{n:plant(122),f:plant(118)},arms:hang}),
  props:({hands})=>({...feetShadow(118),front:plateSide(add(hands.n,[0,1]),15)}),
  status:'needs_review',
  review:review('Standing tall, bar against the thighs, hands just outside the legs, knees softly bent.','Hinge at the hips: hips push straight back, torso tips forward with a flat back, bar slides down the thighs; knees keep the same soft bend.','Until a strong hamstring stretch, typically bar just below the knees to mid-shin, then drive hips forward to stand.','Rounding the back, bending the knees into a squat, bar drifting away from the legs, over-extending at the top.')},

 {id:'romanian-deadlift-dumbbell',name_en:'Dumbbell Romanian Deadlift',name_fa:'ددلیفت رومانیایی دمبل',catalog:[],aliases:['DB Romanian Deadlift','Dumbbell RDL'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.55,
  keys:rep({root:[118,STAND_Y-1],lean:5,head:-2},{root:[89,146],lean:66,head:-24}),
  build:p=>({...p,legs:{n:plant(122),f:plant(118)},arms:hang}),
  props:p=>({...feetShadow(118),...sideDumbbells(p)}),
  status:'needs_review',
  review:review('Standing tall, dumbbells in front of the thighs, knees softly bent.','Hinge at the hips with a flat back; dumbbells slide down close to the legs while the knee bend stays the same.','Until a strong hamstring stretch, around mid-shin, then drive the hips forward to stand.','Rounding the back, squatting the weight down, letting the dumbbells swing away from the legs.')},

 {id:'leg-extension',name_en:'Leg Extension',name_fa:'جلو پا دستگاه',catalog:['ex-004'],equipment:'machine',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({knee:2},{knee:84},{down:0.4,hold:0.14}),
  build:p=>({root:[92,158],lean:-8,head:-6,legs:{n:{a1:89,a2:p.knee},f:{a1:88,a2:p.knee-2}},arms:{n:{ik:[96,170],bend:[-0.3,-1]},f:{ik:[93,170],bend:[-0.3,-1]}}}),
  props:({sk})=>{const L=sk.limbs.n,d=sub(L.ankle,L.knee),u=[d[0]/34,d[1]/34],front=[u[1],-u[0]],pad=add(mix(L.knee,L.ankle,0.86),front,9);
   return {back:board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-4),add(add(sk.S,sk.front,-16),sk.up,4),9)+board([70,170],[132,170],9)+beam([96,175],[96,G],6,EQ.frameDark)+beam([60,G-2],[150,G-2],4,EQ.frameDark),
    front:beam(L.knee,pad,4,EQ.metal)+roller(pad,6)+circle(L.knee,3.6,EQ.metalDark)};},
  status:'needs_review',
  review:review('Seated with the back on the pad, knees in line with the machine pivot, pad on the front of the lower shins.','Straighten the knees to lift the pad, thighs stay on the seat, then lower under control.','From about 90° knee bend to almost straight, without slamming the stack.','Hips lifting off the seat, kicking the weight up with momentum, dropping it quickly.')},

 {id:'lying-leg-curl',name_en:'Lying Leg Curl',name_fa:'پشت پا خوابیده',catalog:['ex-005'],equipment:'machine',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({knee:-92},{knee:-168},{down:0.42,hold:0.12}),
  build:p=>({root:[104,160],lean:90,head:-58,legs:{n:{a1:-90,a2:p.knee,footRel:80},f:{a1:-91,a2:p.knee+2,footRel:80}},arms:{n:{ik:[166,184],bend:[0,-1]},f:{ik:[163,184],bend:[0,-1]}}}),
  props:({sk})=>{const L=sk.limbs.n,d=sub(L.ankle,L.knee),u=[d[0]/34,d[1]/34],back=[-u[1],u[0]],pad=add(mix(L.knee,L.ankle,0.88),back,8);
   return {back:bench(56,176,175,{pad:8})+beam(L.knee,add(L.knee,[0,14]),3,EQ.metal),front:beam(add(L.knee,[0,14]),pad,4,EQ.metal)+roller(pad,6)};},
  status:'needs_review',
  review:review('Lying face down, knees just off the end of the pad, roller on the back of the lower legs above the heels.','Bend the knees to curl the roller towards the glutes while the hips stay pressed into the pad.','From almost straight legs to about 90° or more of knee bend, then lower slowly.','Hips lifting off the pad, arching the lower back, swinging the weight up.')},

 {id:'seated-leg-curl',name_en:'Seated Leg Curl',name_fa:'پشت پا نشسته',catalog:['ex-006'],equipment:'machine',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({knee:84},{knee:-14},{down:0.42,hold:0.12}),
  build:p=>({root:[92,158],lean:-12,head:-6,legs:{n:{a1:88,a2:p.knee},f:{a1:87,a2:p.knee-2}},arms:{n:{ik:[100,170],bend:[-0.3,-1]},f:{ik:[97,170],bend:[-0.3,-1]}}}),
  props:({sk})=>{const L=sk.limbs.n,d=sub(L.ankle,L.knee),u=[d[0]/34,d[1]/34],back=[-u[1],u[0]],pad=add(mix(L.knee,L.ankle,0.86),back,8);
   return {back:board(add(add(sk.P,sk.lowFront,-16),sk.lowUp,-4),add(add(sk.S,sk.front,-16),sk.up,4),9)+board([70,170],[132,170],9)+beam([96,175],[96,G],6,EQ.frameDark)+beam([60,G-2],[160,G-2],4,EQ.frameDark),
    front:board([112,140],[136,140],7,EQ.padDark)+beam(L.knee,pad,4,EQ.metal)+roller(pad,6)+circle(L.knee,3.6,EQ.metalDark)};},
  status:'needs_review',
  review:review('Seated with the back on the pad, knees at the pivot, thigh pad snug above the knees, roller behind the ankles.','Bend the knees to pull the roller down and back under the seat, then let it return slowly.','From almost straight to a full comfortable knee bend.','Hips sliding forward, lifting the thighs against the pad, letting the weight snap back.')},

 {id:'dumbbell-deadlift',name_en:'Dumbbell Deadlift',name_fa:'ددلیفت دمبل',catalog:['ex-008'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({root:[118,STAND_Y-1],lean:4,head:-2},{root:[100,166],lean:50,head:-24}),
  build:p=>({...p,legs:{n:plant(123),f:plant(118)},arms:hang}),
  props:({hands})=>({...feetShadow(118),front:dumbbell(hands.n,90,9),mid:dumbbell(hands.f,90,9)}),
  status:'needs_review',
  review:review('Dumbbells at the sides of the legs, feet hip width, standing tall.','Push the hips back and bend the knees to lower the dumbbells along the legs with a flat back, then drive through the feet to stand.','Dumbbells to about mid-shin, back stays neutral; finish standing tall without leaning back.','Rounding the back, dumbbells drifting forward, hips shooting up before the chest.')},

 {id:'forward-lunge',name_en:'Forward Lunge',name_fa:'لانج جلو',catalog:['ex-009'],aliases:['Lunge'],equipment:'bodyweight',
  view:'side',frames:32,ms:70,poster:0.48,
  keys:[[0,{root:[110,STAND_Y],lean:2,legs:{n:plant(113),f:plant(108)}}],[0.06,{root:[110,STAND_Y],lean:2,legs:{n:plant(113),f:plant(108)}}],
   [0.2,{root:[118,138],lean:3,legs:{n:{ik:[138,192],foot:80},f:plant(108)}}],
   [0.42,{root:[126,165],lean:4,legs:{n:plant(160),f:{ik:[90,197],foot:50,bend:[0.2,1]}}}],
   [0.54,{root:[126,165],lean:4,legs:{n:plant(160),f:{ik:[90,197],foot:50,bend:[0.2,1]}}}],
   [0.78,{root:[118,138],lean:3,legs:{n:{ik:[138,192],foot:80},f:plant(108)}}],
   [0.92,{root:[110,STAND_Y],lean:2,legs:{n:plant(113),f:plant(108)}}],[1,{root:[110,STAND_Y],lean:2,legs:{n:plant(113),f:plant(108)}}]],
  build:p=>({...p,head:-4,arms:onHips(p.root,p.lean)}),
  props:()=>({back:shadow(126,90)}),
  status:'needs_review',
  review:review('Standing tall, feet together, hands on the hips.','Step forward and lower straight down until both knees bend about 90°, then push off the front foot back to standing.','Back knee hovers just above the floor, front shin close to vertical.','Front knee collapsing inward, leaning the torso far forward, back knee slamming the floor.')},

 {id:'reverse-lunge',name_en:'Reverse Lunge',name_fa:'لانج معکوس',catalog:['ex-010'],equipment:'dumbbell',
  view:'side',frames:32,ms:70,poster:0.48,
  keys:[[0,{root:[126,STAND_Y],legs:{n:plant(128),f:plant(124)}}],[0.06,{root:[126,STAND_Y],legs:{n:plant(128),f:plant(124)}}],
   [0.2,{root:[116,138],legs:{n:{ik:[104,192],foot:72},f:plant(124)}}],
   [0.42,{root:[97,165],legs:{n:{ik:[62,197],foot:50,bend:[0.2,1]},f:plant(130)}}],
   [0.54,{root:[97,165],legs:{n:{ik:[62,197],foot:50,bend:[0.2,1]},f:plant(130)}}],
   [0.78,{root:[116,138],legs:{n:{ik:[104,192],foot:72},f:plant(126)}}],
   [0.92,{root:[126,STAND_Y],legs:{n:plant(128),f:plant(124)}}],[1,{root:[126,STAND_Y],legs:{n:plant(128),f:plant(124)}}]],
  build:p=>({...p,lean:4,head:-4,arms:hang}),
  props:p=>({back:shadow(104,96),...sideDumbbells(p)}),
  status:'needs_review',
  review:review('Standing tall with dumbbells at the sides.','Step one foot back and lower until both knees bend about 90°, then drive through the front foot to return.','Back knee hovers just above the floor, torso stays tall, front knee over the mid-foot.','Short step that pushes the front knee far forward, torso folding, wobbling sideways.')},

 {id:'bulgarian-split-squat',name_en:'Bulgarian Split Squat',name_fa:'اسپلیت اسکوات بلغاری',catalog:['ex-011'],equipment:'dumbbell',
  view:'side',frames:30,ms:72,poster:0.5,
  keys:rep({root:[110,141],lean:8},{root:[106,171],lean:14}),
  build:p=>({...p,head:-6,legs:{n:{ik:[82,162],foot:-96,bend:[0.1,1]},f:plant(140)},arms:hang}),
  props:p=>({back:bench(34,92,169,{pad:8})+shadow(130,50),...sideDumbbells(p)}),
  status:'needs_review',
  review:review('Rear foot laces-down on a bench, front foot far enough forward, dumbbells at the sides.','Lower straight down by bending the front knee; the rear knee travels towards the floor; drive up through the front heel.','Until the front thigh is about parallel and the rear knee is near the floor.','Front foot too close to the bench, front heel lifting, pushing off the rear leg.')},

 {id:'step-up',name_en:'Step-Up',name_fa:'استپ آپ',catalog:['ex-012'],equipment:'bodyweight',
  view:'side',frames:32,ms:72,poster:0.5,
  keys:[[0,{root:[106,STAND_Y+2],lean:8,legs:{n:{ik:[143,165],foot:90},f:plant(106)}}],[0.08,{root:[106,STAND_Y+2],lean:8,legs:{n:{ik:[143,165],foot:90},f:plant(106)}}],
   [0.34,{root:[130,112],lean:10,legs:{n:{ik:[143,165],foot:90},f:{ik:[122,186],foot:70}}}],
   [0.5,{root:[141,96],lean:2,legs:{n:{ik:[143,165],foot:90},f:{ik:[138,165],foot:90}}}],
   [0.6,{root:[141,96],lean:2,legs:{n:{ik:[143,165],foot:90},f:{ik:[138,165],foot:90}}}],
   [0.76,{root:[130,112],lean:10,legs:{n:{ik:[143,165],foot:90},f:{ik:[118,188],foot:75}}}],
   [0.92,{root:[106,STAND_Y+2],lean:8,legs:{n:{ik:[143,165],foot:90},f:plant(106)}}],[1,{root:[106,STAND_Y+2],lean:8,legs:{n:{ik:[143,165],foot:90},f:plant(106)}}]],
  build:p=>({...p,head:-4,arms:onHips(p.root,p.lean)}),
  props:()=>({back:box(126,184,172)}),
  status:'needs_review',
  review:review('Whole foot on a box or step, the other foot on the floor, hands on hips.','Drive through the foot on the box to stand up on it, bring the other foot up, then step back down under control.','From the floor to standing tall on the box.','Pushing off the floor foot, knee caving in, leaning far forward.')},

 {id:'hip-thrust',name_en:'Hip Thrust',name_fa:'هیپ تراست',catalog:['ex-013'],aliases:['Barbell Hip Thrust'],equipment:'barbell',
  view:'side',frames:30,ms:74,poster:0.5,
  keys:rep({lean:-56,head:46},{lean:-90,head:50},{down:0.42,hold:0.14}),
  build:p=>{const S=[92,157],root=rootFromShoulder(S,p.lean);const f=frame(root,p.lean),bar=f.at(-2,15);
   return {root,lean:p.lean,head:p.head,legs:{n:{...plant(168),bend:[0.2,-1]},f:{...plant(164),bend:[0.2,-1]}},arms:{n:{ik:add(bar,[-3,0]),bend:[0,1]},f:{ik:add(bar,[-6,0]),bend:[0,1]}}};},
  props:({sk})=>({back:bench(30,94,166,{pad:9}),front:plateSide(add(add(sk.P,sk.lowFront,15),sk.lowUp,-2),15)}),
  status:'needs_review',
  review:review('Upper back against the bench edge, bar over the hip crease, feet flat about shoulder width, knees bent.','Drive through the heels to lift the hips until the torso is in line with the thighs, chin tucked, then lower.','Top: shins about vertical and torso parallel to the floor; bottom: hips a few inches above the floor.','Over-arching the lower back at the top, pushing through the toes, feet too far away.')},

 {id:'glute-bridge',name_en:'Glute Bridge',name_fa:'پل باسن',catalog:['ex-014'],equipment:'bodyweight',
  view:'side',frames:28,ms:76,poster:0.5,
  keys:rep({lean:-90},{lean:-112},{down:0.42,hold:0.16}),
  build:p=>{const S=[70,198];return {root:rootFromShoulder(S,p.lean),lean:p.lean,head:24,legs:{n:{...plant(150),bend:[0.2,-1]},f:{...plant(146),bend:[0.2,-1]}},arms:{n:{a1:84,a2:88},f:{a1:84,a2:88}}};},
  props:()=>({back:mat(10,190)}),
  status:'needs_review',
  review:review('Lying on the back, knees bent, feet flat and hip width, arms by the sides.','Squeeze the glutes to lift the hips until shoulders, hips and knees form a line, then lower slowly.','Hips from the floor to full hip extension, without arching the lower back.','Arching the lower back, pushing through the toes, knees falling outward.')},

 {id:'cable-glute-kickback',name_en:'Cable Glute Kickback',name_fa:'کیک‌بک سیم‌کش',catalog:['ex-015'],aliases:['Cable Kickback'],equipment:'cable',
  view:'side',frames:28,ms:72,poster:0.5,
  keys:rep({hip:5,knee:4},{hip:-36,knee:-24},{down:0.4,hold:0.14}),
  build:p=>({root:[128,137],lean:26,head:-14,legs:{n:{a1:p.hip,a2:p.knee},f:plant(136)},arms:{n:{ik:[186,116],bend:[-0.2,1]},f:{ik:[184,118],bend:[-0.2,1]}}}),
  props:({sk})=>({back:tower(196,36,{stackTop:140})+pulley([190,203])+shadow(140,60),front:cable([190,203],sk.limbs.n.ankle)}),
  status:'needs_review',
  review:review('Facing the cable column, ankle strap on the working leg, hands on the frame, slight forward lean.','Drive the working leg back by squeezing the glute, knee slightly bent; return slowly.','Until the hip is fully extended without arching the lower back.','Arching the back to lift higher, swinging, rotating the hips open.')},

 {id:'hip-abduction-machine',name_en:'Hip Abduction Machine',name_fa:'ابداکتور دستگاه',catalog:['ex-016'],aliases:['Abductor Machine'],equipment:'machine',
  view:'front',frames:28,ms:74,poster:0.5,
  keys:rep({open:0.12},{open:0.8},{down:0.42,hold:0.12}),
  build:p=>({root:[120,160],lean:0,head:0,legs:{n:{a1:-90,a2:-4-12*p.open,s1:p.open},f:{a1:90,a2:4+12*p.open,s1:p.open}},arms:{n:{ik:[94,166],bend:[-1,0]},f:{ik:[146,166],bend:[1,0]}}}),
  props:({sk})=>{const kn=sk.limbs.n.knee,kf=sk.limbs.f.knee;
   return {back:rect(92,96,56,66,10,EQ.pad)+rect(84,166,72,10,4,EQ.pad)+beam([120,176],[120,G],8,EQ.frameDark)+beam([84,G-2],[156,G-2],5,EQ.frameDark),
    front:rect(kn[0]-12,kn[1]-9,7,20,3,EQ.padDark)+rect(kf[0]+5,kf[1]-9,7,20,3,EQ.padDark)};},
  status:'needs_review',
  review:review('Seated tall with the back on the pad, pads on the outside of the knees.','Push the knees apart against the pads, pause, then let them come back together slowly.','As wide as is comfortable without the hips lifting or the torso leaning.','Leaning forward to cheat, letting the weight stack slam, bouncing.')},

 {id:'hip-adduction-machine',name_en:'Hip Adduction Machine',name_fa:'جمع‌کننده ران دستگاه',catalog:['ex-017'],aliases:['Adductor Machine'],equipment:'machine',
  view:'front',frames:28,ms:74,poster:0.5,
  keys:rep({open:0.8},{open:0.12},{down:0.42,hold:0.12}),
  build:p=>({root:[120,160],lean:0,head:0,legs:{n:{a1:-90,a2:-4-12*p.open,s1:p.open},f:{a1:90,a2:4+12*p.open,s1:p.open}},arms:{n:{ik:[94,166],bend:[-1,0]},f:{ik:[146,166],bend:[1,0]}}}),
  props:({sk})=>{const kn=sk.limbs.n.knee,kf=sk.limbs.f.knee;
   return {back:rect(92,96,56,66,10,EQ.pad)+rect(84,166,72,10,4,EQ.pad)+beam([120,176],[120,G],8,EQ.frameDark)+beam([84,G-2],[156,G-2],5,EQ.frameDark),
    front:rect(kn[0]+5,kn[1]-9,7,20,3,EQ.padDark)+rect(kf[0]-12,kf[1]-9,7,20,3,EQ.padDark)};},
  status:'needs_review',
  review:review('Seated tall with the back on the pad, legs open, pads on the inside of the knees.','Squeeze the knees together against the pads, then open slowly.','From a comfortable wide position until the pads nearly meet.','Using momentum, opening wider than is comfortable, leaning forward.')},

 {id:'standing-calf-raise',name_en:'Standing Calf Raise',name_fa:'ساق پا ایستاده',catalog:['ex-018'],equipment:'machine',
  view:'side',frames:26,ms:72,poster:0.5,
  keys:rep({a:106},{a:54},{down:0.38,hold:0.16}),
  build:p=>{const toe=[141,191],v=dir(p.a),w=[v[1],-v[0]],A=add(add(toe,v,-13),w,7.5);
   const root=[A[0]-3,A[1]-69],f=frame(root,0),grip=f.at(36,12);
   return {root,lean:0,head:-2,legs:{n:{ik:A,foot:p.a},f:{ik:add(A,[-4,0]),foot:p.a}},arms:{n:{ik:grip,bend:[-0.3,1]},f:{ik:add(grip,[-3,0]),bend:[-0.3,1]}}};},
  // shoulder yoke rides on the shoulders; the column carries it on a lever behind the character
  props:({sk})=>{const pad=add(sk.S,[0,-1]);return {back:rect(84,24,10,G-24,3,EQ.frame)+beam([89,pad[1]+2],add(pad,[-6,2]),5,EQ.metal)+rect(136,192,40,G-192,3,EQ.box)+shadow(150,40),
   body:rect(pad[0]-15,pad[1]-4,30,9,4,EQ.padDark)};},
  status:'needs_review',
  review:review('Balls of the feet on the step edge, heels hanging, shoulders under the pads, legs straight.','Rise as high as possible onto the toes, pause, then lower the heels below the step.','Full range: heels below the step at the bottom to the highest toe stand at the top.','Bouncing at the bottom, bending the knees, rolling onto the outer edge of the feet.')},

 {id:'seated-calf-raise',name_en:'Seated Calf Raise',name_fa:'ساق پا نشسته',catalog:['ex-019'],equipment:'machine',
  view:'side',frames:26,ms:72,poster:0.5,
  keys:rep({a:104},{a:56},{down:0.38,hold:0.16}),
  build:p=>{const toe=[140,190],v=dir(p.a),w=[v[1],-v[0]],A=add(add(toe,v,-13),w,7.5);
   return {root:[96,150],lean:-4,head:-4,legs:{n:{ik:A,foot:p.a,bend:[0.3,-1]},f:{ik:add(A,[-3,0]),foot:p.a,bend:[0.3,-1]}},arms:{n:{ik:[124,142],bend:[-0.5,1]},f:{ik:[121,142],bend:[-0.5,1]}}};},
  props:({sk})=>{const k=sk.limbs.n.knee;return {back:board([66,162],[110,162],9)+beam([86,166],[86,G],6,EQ.frameDark)+rect(134,190,40,G-190,3,EQ.box)+beam([60,G-2],[176,G-2],4,EQ.frameDark),
   front:rect(k[0]-16,k[1]-14,26,8,4,EQ.padDark)};},
  status:'needs_review',
  review:review('Seated, knees bent about 90° under the pad, balls of the feet on the block.','Lift the heels as high as possible, pause, then lower below the block.','Full ankle range from a deep stretch to the highest heel lift.','Bouncing, short range of motion, pushing with the hands.')},

 {id:'box-squat',name_en:'Box Squat',name_fa:'اسکوات روی باکس',catalog:['ex-065'],aliases:['Chair Squat'],equipment:'bodyweight',
  view:'side',frames:30,ms:72,poster:0.52,
  keys:rep({root:[118,STAND_Y-1],lean:4,reach:20},{root:[96,165],lean:30,reach:82},{down:0.44,hold:0.16}),
  build:p=>({root:p.root,lean:p.lean,head:-10,legs:{n:plant(124),f:plant(119)},arms:{n:{a1:p.reach,a2:p.reach},f:{a1:p.reach-4,a2:p.reach-4}}}),
  props:()=>({back:box(66,104,175)+shadow(122,50)}),
  status:'needs_review',
  review:review('Standing in front of a box or chair, feet shoulder width.','Sit the hips back and down to touch the box under control, keep the chest up, then stand by driving through the feet.','Until the hips lightly touch the box; no full relaxation on it.','Dropping onto the box, rocking back to stand, knees caving in.')},

 {id:'walking-lunge',name_en:'Walking Lunge',name_fa:'لانج راه رفتنی',catalog:['ex-067'],equipment:'dumbbell',
  view:'side',frames:40,ms:66,poster:0.1,
  keys:[[0,{root:[120,165],legs:{n:plant(152),f:{ik:[86,197],foot:50,bend:[0.2,1]}}}],[0.1,{root:[120,165],legs:{n:plant(152),f:{ik:[86,197],foot:50,bend:[0.2,1]}}}],
   [0.3,{root:[120,136],legs:{n:plant(122),f:{ik:[128,190],foot:78}}}],
   [0.5,{root:[120,165],legs:{f:plant(152),n:{ik:[86,197],foot:50,bend:[0.2,1]}}}],[0.6,{root:[120,165],legs:{f:plant(152),n:{ik:[86,197],foot:50,bend:[0.2,1]}}}],
   [0.8,{root:[120,136],legs:{f:plant(122),n:{ik:[128,190],foot:78}}}],
   [1,{root:[120,165],legs:{n:plant(152),f:{ik:[86,197],foot:50,bend:[0.2,1]}}}]],
  build:p=>({...p,lean:4,head:-4,arms:hang}),
  props:p=>({back:floorTicks(p.t,{speed:2,spacing:60})+shadow(120,80),...sideDumbbells(p)}),
  status:'needs_review',
  review:review('Dumbbells at the sides, standing tall.','Step forward into a lunge, then bring the back foot through into the next step without stopping.','Each step: back knee just above the floor, front shin about vertical.','Short steps, leaning forward, pushing the front knee past the toes with the heel lifting.')},

 {id:'single-leg-romanian-deadlift',name_en:'Single Leg Romanian Deadlift',name_fa:'ددلیفت تک‌پا',catalog:['ex-068'],aliases:['Single-Leg RDL'],equipment:'dumbbell',
  view:'side',frames:32,ms:74,poster:0.55,
  keys:rep({root:[120,STAND_Y],lean:4,free:-8,knee:-34},{root:[106,140],lean:74,free:-74,knee:-74}),
  build:p=>({root:p.root,lean:p.lean,head:-8-p.lean*0.25,legs:{n:plant(124),f:{a1:p.free,a2:p.knee,footRel:80}},arms:{n:{a1:2,a2:2},f:{a1:-2,a2:-2}}}),
  props:({hands})=>({back:shadow(124,40),mid:dumbbell(hands.f,90,9)}),
  status:'needs_review',
  review:review('Standing on one leg with a soft knee, dumbbell in the opposite hand.','Hinge at the hip of the standing leg; the free leg rises behind in line with the torso, back flat, hips square.','Until the torso is near parallel or the hamstring stretch limits it, then return to standing.','Rotating the hips open, rounding the back, bending the standing knee into a squat.')},

 {id:'wall-sit',name_en:'Wall Sit',name_fa:'وال سیت',catalog:[],aliases:['Wall Squat Hold'],equipment:'bodyweight',
  view:'side',frames:16,ms:125,poster:0,static:true,
  keys:breathe({root:[86,168],lean:-2},{root:[86,167.2],lean:-2.5}),
  build:p=>({...p,head:-4,legs:{n:plant(124),f:plant(120)},arms:{n:{ik:[118,160],bend:[-0.3,-1]},f:{ik:[115,160],bend:[-0.3,-1]}}}),
  props:()=>({back:rect(52,24,16,G-24,3,EQ.wall,'#D3C8E4',1.4)+shadow(112,70)}),
  status:'needs_review',
  review:review('Back flat against a wall, feet about shoulder width and far enough forward that the knees stay over the ankles.','Static hold with thighs about parallel to the floor and knees at about 90°; breathe steadily.','Hold for the prescribed time.','Knees drifting past the toes, hips sliding above knee height, hands pushing on the thighs.')},

 {id:'glute-bridge-march',name_en:'Glute Bridge March',name_fa:'پل باسن مارچ',catalog:[],aliases:['Marching Glute Bridge'],equipment:'bodyweight',
  view:'side',frames:32,ms:80,poster:0.25,
  keys:(()=>{const foot=x=>({...plant(x),bend:[0.2,-1]}),up={ik:[140,178],foot:110,bend:[0.2,-1]};
   return [[0,{n:foot(150),f:foot(146)}],[0.08,{n:foot(150),f:foot(146)}],[0.25,{n:up,f:foot(146)}],[0.42,{n:foot(150),f:foot(146)}],[0.58,{n:foot(150),f:foot(146)}],[0.75,{n:foot(150),f:up}],[0.92,{n:foot(150),f:foot(146)}],[1,{n:foot(150),f:foot(146)}]];})(),
  build:p=>{const S=[70,198],lean=-112;return {root:rootFromShoulder(S,lean),lean,head:24,legs:{n:p.n,f:p.f},arms:{n:{a1:84,a2:88},f:{a1:84,a2:88}}};},
  props:()=>({back:mat(10,190)}),
  status:'needs_review',
  review:review('Holding the top of a glute bridge: shoulders on the floor, hips lifted in line with the knees.','Lift one knee towards the chest (about 90° at the hip), set the foot down, then the other, without the hips dropping or rotating.','Alternating knee lifts while the bridge height stays the same.','Hips sagging or twisting as a foot lifts, arching the lower back.')},

 {id:'squat-to-shoulder-press',name_en:'Squat to Shoulder Press',name_fa:'اسکوات + شولدر پرس',catalog:[],aliases:['Dumbbell Thruster','Squat Press'],equipment:'dumbbell',
  view:'side',frames:36,ms:66,poster:0.3,
  keys:[[0,{root:[119,STAND_Y-1],lean:4,press:0}],[0.06,{root:[119,STAND_Y-1],lean:4,press:0}],[0.3,{root:[104,174],lean:24,press:0}],[0.38,{root:[104,174],lean:24,press:0}],
   [0.58,{root:[119,STAND_Y-1],lean:2,press:0.3}],[0.72,{root:[119,STAND_Y-1],lean:0,press:1}],[0.8,{root:[119,STAND_Y-1],lean:0,press:1}],[1,{root:[119,STAND_Y-1],lean:4,press:0}]],
  build:p=>{const f=frame(p.root,p.lean),rack=f.at(44,10),top=f.at(46+38,6),hand=mix(rack,top,p.press);
   return {root:p.root,lean:p.lean,head:-8,legs:{n:plant(124),f:plant(119)},arms:{n:{ik:hand,bend:[0,1]},f:{ik:add(hand,[-3,0]),bend:[0,1]}}};},
  props:({hands})=>({back:shadow(120,60),front:dumbbellEnd(hands.n),mid:dumbbellEnd(hands.f)}),
  draw:{armBehindHead:true},
  status:'needs_review',
  review:review('Standing with dumbbells held at the shoulders, feet shoulder width.','Squat down with the chest up, then stand and use the drive to press the dumbbells overhead; lower them back to the shoulders.','Thighs about parallel in the squat; arms straight overhead at the top.','Pressing before standing up, arching the back overhead, knees caving.')},
];
