import {AY,G,STAND_Y,plant,frame,breathe,rep,rootFromShoulder,review} from './lib.mjs';
import {mat,rect,line,shadow,cable,pulley,tower,floorTicks,EQ} from '../props.mjs';
import {add,mix} from '../rig.mjs';

/** Forearm plank: elbows under shoulders, body in one line from head to heels, on the toes. */
const plankPose=(dy=0,head=-26)=>{const S=[150,181+dy],lean=78;return {root:rootFromShoulder(S,lean),lean,head,
 legs:{n:{a1:-78,a2:-78,footRel:-80},f:{a1:-77,a2:-77,footRel:-80}},arms:{n:{a1:-2,a2:90},f:{a1:-4,a2:88}}};};
/** Lying on the back on the floor; shoulders at x, pelvis follows lean/curl. */
const SUP=[70,198];
const supine=(o={})=>{const lean=o.lean??-90,curl=o.curl??0;return {root:rootFromShoulder(SUP,lean,curl),lean,curl,head:o.head??22,legs:o.legs,arms:o.arms??{n:{a1:84,a2:88},f:{a1:84,a2:88}}};};
/** Quadruped (hands under shoulders, knees under hips). */
const quad=(o={})=>{const root=[98,166],lean=90,curl=o.curl??0,f=frame(root,lean,curl);
 return {root,lean:lean+(o.tilt??0),curl,head:o.head??-62,
  legs:{n:o.n??{a1:0,a2:-90,footRel:-70},f:o.f??{a1:1,a2:-89,footRel:-70}},
  arms:{n:o.an??{ik:[f.S[0]+2,AY+1],bend:[-1,0]},f:o.af??{ik:[f.S[0],AY+1],bend:[-1,0]}}};};
/** High plank on the hands: shoulders over the wrists, straight body. */
const highPlank=(legs,{S=[150,158]}={})=>{const lean=74;return {root:rootFromShoulder(S,lean),lean,head:-30,legs,arms:{n:{ik:[152,AY],bend:[-1,0]},f:{ik:[149,AY],bend:[-1,0]}}};};

export default [
 {id:'plank',name_en:'Plank',name_fa:'پلانک',catalog:['ex-047'],aliases:['Forearm Plank'],equipment:'bodyweight',
  view:'side',frames:16,ms:125,poster:0,static:true,
  keys:breathe(plankPose(0),plankPose(-0.9,-28)),
  props:()=>({back:mat(18,206)}),
  status:'needs_review',
  review:review('Forearms on the floor with elbows under the shoulders, legs straight, on the toes.','Static hold: brace the trunk and glutes so the body stays in one straight line; breathe steadily.','Hold for the prescribed time without the position changing.','Hips sagging, hips piked up, shoulders drifting behind the elbows, holding the breath.')},

 {id:'side-plank',name_en:'Side Plank',name_fa:'پلانک بغل',catalog:['ex-048'],equipment:'bodyweight',
  view:'front',frames:16,ms:125,poster:0,static:true,
  keys:breathe({root:[136,180],lean:-72,head:44,legs:{n:{a1:72,a2:72},f:{a1:71,a2:71}},arms:{n:{a1:-2,a2:-2,s2:0.3},f:{a1:150,a2:178}}},
   {root:[136,178.8],lean:-73,head:46,legs:{n:{a1:73,a2:73},f:{a1:72,a2:72}},arms:{n:{a1:-2,a2:-2,s2:0.3},f:{a1:150,a2:178}}}),
  props:()=>({back:mat(20,224)}),
  status:'needs_review',
  review:review('Lying on one side, elbow under the shoulder, legs straight and stacked, top arm up or on the hip.','Static hold: lift the hips so the body forms a straight line from head to feet; breathe steadily.','Hold for the prescribed time on each side.','Hips sagging towards the floor, rolling forward or back, shoulder shrugging up to the ear.')},

 {id:'crunch',name_en:'Crunch',name_fa:'کرانچ شکم',catalog:['ex-046'],equipment:'bodyweight',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({curl:0,head:20},{curl:34,head:24},{down:0.4,hold:0.14}),
  build:p=>{const root=[116,198],f=frame(root,-90,p.curl);return {root,lean:-90,curl:p.curl,head:p.head,legs:{n:{...plant(150),bend:[0.2,-1]},f:{...plant(146),bend:[0.2,-1]}},
   arms:{n:{ik:add(f.S,[14,6]),bend:[0,-1]},f:{ik:add(f.S,[11,6]),bend:[0,-1]}}};},
  props:()=>({back:mat(10,190)}),
  status:'needs_review',
  review:review('Lying on the back, knees bent, feet flat, arms crossed on the chest.','Curl the upper back off the floor by bracing the abs, chin slightly tucked, then lower slowly.','Shoulder blades just clear the floor; the lower back stays down.','Pulling on the neck, sitting all the way up, holding the breath.')},

 {id:'dead-bug',name_en:'Dead Bug',name_fa:'ددباگ',catalog:['ex-049'],equipment:'bodyweight',
  view:'side',frames:40,ms:70,poster:0.25,
  keys:(()=>{const up={a1:180,a2:180},tab={a1:178,a2:92,footRel:90},armOut={a1:264,a2:262},legOut={a1:86,a2:86,footRel:80};
   const neutral={arms:{n:up,f:up},legs:{n:tab,f:tab}},a={arms:{n:armOut,f:up},legs:{n:tab,f:legOut}},b={arms:{n:up,f:armOut},legs:{n:legOut,f:tab}};
   return [[0,neutral],[0.06,neutral],[0.24,a],[0.32,a],[0.5,neutral],[0.56,neutral],[0.74,b],[0.82,b],[1,neutral]];})(),
  build:p=>supine({...p,head:24}),
  props:()=>({back:mat(10,214)}),
  status:'needs_review',
  review:review('Lying on the back, arms straight up, hips and knees bent 90° with shins level.','Slowly lower one arm overhead and the opposite leg towards the floor without the lower back arching, return, switch sides.','Arm and leg just above the floor, lower back stays in contact.','Arching the lower back, moving same-side arm and leg, rushing.')},

 {id:'bird-dog',name_en:'Bird Dog',name_fa:'برد داگ',catalog:['ex-050'],equipment:'bodyweight',
  view:'side',frames:40,ms:70,poster:0.25,
  keys:(()=>{const knee={a1:0,a2:-90,footRel:-70},legBack={a1:-88,a2:-88,footRel:-80};
   const n0={n:knee,f:{a1:1,a2:-89,footRel:-70}};
   return [[0,{legs:n0,r:[0,0]}],[0.06,{legs:n0,r:[0,0]}],[0.24,{legs:{n:knee,f:legBack},r:[1,0]}],[0.32,{legs:{n:knee,f:legBack},r:[1,0]}],[0.5,{legs:n0,r:[0,0]}],[0.56,{legs:n0,r:[0,0]}],[0.74,{legs:{n:legBack,f:{a1:1,a2:-89,footRel:-70}},r:[0,1]}],[0.82,{legs:{n:legBack,f:{a1:1,a2:-89,footRel:-70}},r:[0,1]}],[1,{legs:n0,r:[0,0]}]];})(),
  build:p=>{const reach=k=>({a1:mix([0,0],[0,92],k)[1],a2:mix([0,0],[0,92],k)[1]});
   const base=quad({n:p.legs.n,f:p.legs.f});const S=frame(base.root,90).S;
   const arm=(k,dx)=>k>0.02?reach(k):{ik:[S[0]+dx,AY+1],bend:[-1,0]};
   return {...base,arms:{n:arm(p.r[0],2),f:arm(p.r[1],0)}};},
  props:()=>({back:mat(18,214)}),
  status:'needs_review',
  review:review('On hands and knees, hands under shoulders, knees under hips, back flat.','Reach one arm forward and the opposite leg back until both are level with the torso, pause, return, switch.','Arm and leg in line with the body; hips stay level.','Arching the back, rotating the hips open, lifting the leg too high.')},

 {id:'pallof-press',name_en:'Pallof Press',name_fa:'پالوف پرس',catalog:['ex-051'],equipment:'band',
  view:'front',frames:28,ms:76,poster:0.5,
  keys:rep({p:0},{p:1},{down:0.4,hold:0.18}),
  build:p=>{const s=1-0.62*p.p;return {root:[124,STAND_Y+1],lean:0,head:0,legs:{n:{ik:[112,AY],foot:90},f:{ik:[136,AY],foot:90}},
   arms:{n:{ik:[124,128-4*p.p],s1:s,s2:s,bend:[-1,0.6]},f:{ik:[124,128-4*p.p],s1:s,s2:s,bend:[1,0.6]}}};},
  props:({hands})=>({back:tower(22,40,{stackTop:150})+pulley([28,128])+shadow(124,60),front:cable([28,128],hands.n)+line(add(hands.n,[-4,0]),add(hands.n,[4,0]),4,EQ.metalDark)}),
  status:'needs_review',
  review:review('Standing side-on to a cable or band anchored at chest height, handle held at the sternum, feet shoulder width.','Press the handle straight out in front of the chest and hold, resisting the pull to rotate; bring it back to the chest.','From the chest to straight arms, torso square the whole time.','Twisting towards the anchor, leaning away, shrugging.')},

 {id:'russian-twist',name_en:'Russian Twist',name_fa:'چرخش روسی',catalog:['ex-052'],equipment:'bodyweight',
  view:'front',frames:32,ms:70,poster:0.25,
  keys:[[0,{x:0}],[0.25,{x:1}],[0.5,{x:0}],[0.75,{x:-1}],[1,{x:0}]],
  build:p=>{const hx=120+26*p.x;return {root:[120,196],lean:4*p.x,ts:0.82,head:-6*p.x,legs:{n:{a1:-160,a2:-20,s1:0.5,s2:0.7},f:{a1:160,a2:20,s1:0.5,s2:0.7}},
   arms:{n:{ik:[hx,172],bend:[-0.4,1]},f:{ik:[hx+4,172],bend:[0.4,1]}}};},
  props:()=>({back:mat(60,180)}),
  status:'needs_review',
  review:review('Seated, knees bent, heels on the floor (or lifted), torso leaned back with a long spine, hands together.','Rotate the ribcage to bring the hands beside one hip, then the other, moving from the trunk.','Rotation to each side within a controlled, pain-free range.','Rounding the back, only moving the arms, collapsing backwards.')},

 {id:'reverse-crunch',name_en:'Reverse Crunch',name_fa:'کرانچ معکوس',catalog:['ex-053'],equipment:'bodyweight',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({k:0},{k:1},{down:0.4,hold:0.14}),
  build:p=>{const tilt=26*p.k;return {...supine({lean:-90-tilt,curl:tilt,head:22}),legs:{n:{a1:178+38*p.k,a2:92+30*p.k,footRel:90},f:{a1:176+38*p.k,a2:90+30*p.k,footRel:90}}};},
  props:()=>({back:mat(10,190)}),
  status:'needs_review',
  review:review('Lying on the back, hips and knees bent about 90°, arms on the floor.','Curl the pelvis up off the floor to bring the knees towards the chest, then lower slowly.','Hips just lift from the floor; no swinging of the legs.','Swinging the legs for momentum, lifting the head and neck, dropping the hips fast.')},

 {id:'lying-knee-raise',name_en:'Lying Knee Raise',name_fa:'بالا آوردن زانو خوابیده',catalog:['ex-066'],aliases:['Lying Leg Raise'],equipment:'bodyweight',
  view:'side',frames:28,ms:74,poster:0.5,
  keys:rep({k:0},{k:1},{down:0.42,hold:0.12}),
  build:p=>({...supine({head:22}),legs:{n:{a1:84+108*p.k,a2:86+16*p.k,footRel:80},f:{a1:83+108*p.k,a2:85+16*p.k,footRel:80}}}),
  props:()=>({back:mat(10,214)}),
  status:'needs_review',
  review:review('Lying on the back, legs extended just above the floor (or heels lightly down), arms by the sides.','Bend the hips and knees to bring the knees towards the chest, then extend the legs slowly.','Knees above the hips at the top; lower back stays on the floor throughout.','Arching the lower back as the legs extend, using momentum.')},

 {id:'mountain-climber',name_en:'Mountain Climber',name_fa:'شکم کوهنورد',catalog:[],aliases:['Mountain Climbers'],equipment:'bodyweight',
  view:'side',frames:24,ms:60,poster:0.25,curve:'inOut',
  keys:(()=>{const back={a1:-74,a2:-74,footRel:-80},drive={a1:-8,a2:-118,footRel:-60};
   return [[0,{legs:{n:back,f:back}}],[0.25,{legs:{n:drive,f:back}}],[0.5,{legs:{n:back,f:back}}],[0.75,{legs:{n:back,f:drive}}],[1,{legs:{n:back,f:back}}]];})(),
  build:p=>highPlank(p.legs),
  props:()=>({back:mat(18,206)}),
  status:'needs_review',
  review:review('High plank: hands under the shoulders, body straight, on the toes.','Drive one knee towards the chest, return it and drive the other, keeping the hips level.','Knee under the chest, foot returns fully back each rep.','Hips bouncing up and down, shoulders drifting behind the hands, short choppy steps.')},

 {id:'bear-crawl',name_en:'Bear Crawl',name_fa:'بیر کراول',catalog:[],aliases:['Bear Crawls'],equipment:'bodyweight',
  view:'side',frames:32,ms:66,poster:0.1,
  // knees hover a few centimetres above the floor; opposite hand and foot step together
  keys:(()=>{const kn=(dx,lift)=>({ik:[96+dx,AY-1-lift],foot:60,bend:[1,0]});
   const h=(dx,lift)=>({ik:[150+dx,AY+1-lift],bend:[-1,0]});
   const s=(a,b)=>({legs:{n:kn(a,0),f:kn(-a,0)},arms:{n:h(-a,0),f:h(a,0)}});
   const mid=(a)=>({legs:{n:kn(0,a>0?7:0),f:kn(0,a<0?7:0)},arms:{n:h(0,a<0?7:0),f:h(0,a>0?7:0)}});
   return [[0,s(10,0)],[0.25,mid(1)],[0.5,s(-10,0)],[0.75,mid(-1)],[1,s(10,0)]];})(),
  build:p=>({root:[98,152],lean:88,head:-56,legs:p.legs,arms:p.arms}),
  props:({t})=>({back:floorTicks(t,{speed:2,spacing:40})}),
  status:'needs_review',
  review:review('On hands and feet, knees bent about 90° and hovering just off the floor, back flat.','Step the opposite hand and foot forward together with small steps, keeping hips low and level.','Small controlled steps; knees never touch the floor.','Hips rising high, knees dragging, rushing with big steps.')},
];
