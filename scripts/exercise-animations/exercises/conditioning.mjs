import {AY,G,STAND_Y,review} from './lib.mjs';
import {rect,line,beam,board,circle,dumbbell,floorTicks,shadow,EQ} from '../props.mjs';
import {add,dir} from '../rig.mjs';

const TAU=Math.PI*2;
/**
 * Walking gait for one leg at phase u (0..1): 60% stance (foot planted, sliding back with the
 * ground or belt), 40% swing (foot lifts and travels forward). Returns the ankle target.
 */
function gait(u,x,ground,stride=17,lift=9){
 u=((u%1)+1)%1;
 if(u<0.6){const k=u/0.6;return {ik:[x+stride-2*stride*k,ground],foot:90};}
 const k=(u-0.6)/0.4;return {ik:[x-stride+2*stride*k,ground-Math.sin(k*Math.PI)*lift],foot:90-Math.sin(k*Math.PI)*18};
}
const swing=(u,amp)=>Math.sin(u*TAU)*amp;

export default [
 {id:'treadmill-walk',name_en:'Treadmill Walk',name_fa:'راه رفتن روی تردمیل',catalog:['ex-054'],aliases:['Treadmill','Treadmill Walking'],equipment:'treadmill',
  view:'side',frames:24,ms:55,poster:0,curve:'linear',
  pose:t=>{const belt=AY-13,bob=Math.abs(Math.cos(t*TAU))*2;
   return {root:[112,STAND_Y-12-bob],lean:4,head:-4,legs:{n:gait(t,114,belt),f:gait(t+0.5,114,belt)},
    arms:{n:{a1:-swing(t,20),a2:-swing(t,20)+22},f:{a1:swing(t,20),a2:swing(t,20)+22}}};},
  props:({t})=>{const top=G-13;let ticks='';for(let i=0;i<6;i++){const x=40+((i*28-t*68)%168+168)%168;ticks+=line([x,top+5],[x+8,top+5],1.6,EQ.frameDark);}
   return {back:beam([186,top],[196,70],6,EQ.frameDark)+rect(178,58,30,14,5,EQ.frame)+beam([150,98],[192,74],4,EQ.frame)+rect(30,top,174,10,5,EQ.belt)+ticks+rect(30,G-3,174,5,2,EQ.frameDark)};},
  status:'needs_review',
  review:review('Standing tall on the belt, looking ahead, light hold on the rails only if needed.','Natural walking: heel strike under the body, opposite arm swings with each step.','Comfortable stride length at the prescribed speed and incline.','Holding the rails tightly and leaning back, over-striding, looking down at the feet.')},

 {id:'stationary-cycling',name_en:'Stationary Cycling',name_fa:'دوچرخه ثابت',catalog:['ex-055'],aliases:['Stationary Bike','Exercise Bike'],equipment:'bike',
  view:'side',frames:24,ms:55,poster:0,curve:'linear',
  pose:t=>{const C=[128,182],r=15,pedal=a=>add(C,[Math.cos(a)*r,Math.sin(a)*r]);
   return {root:[96,128],lean:24,head:-14,legs:{n:{ik:add(pedal(t*TAU),[0,-6]),foot:96,bend:[1,-0.2]},f:{ik:add(pedal(t*TAU+Math.PI),[0,-6]),foot:96,bend:[1,-0.2]}},
    arms:{n:{ik:[156,112],bend:[-0.4,1]},f:{ik:[153,113],bend:[-0.4,1]}}};},
  props:({t})=>{const C=[128,182],r=15,p1=add(C,[Math.cos(t*TAU)*r,Math.sin(t*TAU)*r]),p2=add(C,[-Math.cos(t*TAU)*r,-Math.sin(t*TAU)*r]);
   return {back:beam([96,136],[120,186],7,EQ.frameDark)+beam([120,186],[166,120],7,EQ.frameDark)+beam([166,120],[160,104],5,EQ.frameDark)+beam([150,104],[170,104],5,EQ.frame)
    +rect(78,126,32,8,4,EQ.pad)+beam([80,G-2],[176,G-2],6,EQ.frameDark)+line(C,p2,3,EQ.metalDark)+rect(p2[0]-6,p2[1]-1.5,12,3,1.5,EQ.metalDark),
    front:circle(C,11,EQ.frame)+line(C,p1,3.4,EQ.metalDark)+rect(p1[0]-7,p1[1]-1.8,14,3.6,1.5,EQ.metal)};},
  status:'needs_review',
  review:review('Seated with the saddle at hip height so the knee stays slightly bent at the bottom, hands light on the bars.','Smooth circular pedalling, knees tracking over the feet, upper body relaxed.','Knee almost straight at the bottom of each stroke.','Saddle too low (big knee bend), rocking the hips, gripping the bars hard.')},

 {id:'elliptical',name_en:'Elliptical',name_fa:'الپتیکال',catalog:['ex-056'],aliases:['Elliptical Trainer','Cross Trainer'],equipment:'machine',
  view:'side',frames:24,ms:60,poster:0,curve:'linear',
  pose:t=>{const C=[120,AY-14],ped=a=>add(C,[Math.cos(a)*20,Math.sin(a)*6]);
   const arm=a=>({ik:[150+Math.cos(a)*-12,118+Math.sin(a)*2],bend:[-0.6,1]});
   return {root:[112,STAND_Y-16+Math.sin(t*TAU*2)*1.2],lean:3,head:-4,legs:{n:{ik:ped(t*TAU),foot:90},f:{ik:ped(t*TAU+Math.PI),foot:90}},arms:{n:arm(t*TAU),f:arm(t*TAU+Math.PI)}};},
  props:({hands,sk})=>{const n=sk.limbs.n.ankle,f=sk.limbs.f.ankle;
   return {back:beam([176,G-2],[172,60],7,EQ.frameDark)+beam(hands.f,[172,G-36],3.5,EQ.frame)+rect(f[0]-12,f[1]+7,30,5,2.5,EQ.frameDark)+beam([70,G-2],[190,G-2],6,EQ.frameDark),
    front:beam(hands.n,[172,G-36],3.5,EQ.frame)+rect(n[0]-12,n[1]+7,30,5,2.5,EQ.metal)};},
  status:'needs_review',
  review:review('Standing tall on the pedals, hands on the moving handles.','Push and pull the handles while the feet travel in a smooth oval, weight through the whole foot.','Full pedal path at a steady rhythm.','Leaning on the handles, bouncing, rising onto the toes.')},

 {id:'jump-rope',name_en:'Jump Rope',name_fa:'طناب زدن',catalog:['ex-057'],aliases:['Skipping Rope'],equipment:'rope',
  view:'front',frames:20,ms:50,poster:0,curve:'linear',
  pose:t=>{const hop=Math.max(0,Math.sin(t*TAU-Math.PI/2))*6,wrist=a=>[Math.cos(a)*3,Math.sin(a)*3];
   return {root:[120,STAND_Y-hop+1],lean:0,head:0,legs:{n:{ik:[113,AY-hop],foot:90,footRel:90},f:{ik:[127,AY-hop],foot:90}},
    arms:{n:{ik:add([96,150-hop],wrist(t*TAU)),bend:[-1,0.3]},f:{ik:add([144,150-hop],wrist(t*TAU+Math.PI)),bend:[1,0.3]}}};},
  props:({t,hands})=>{// quadratic control point: the rope's apex sits halfway between the hands and this point
   const a=t*TAU,ctrlY=74+Math.cos(a)*204,behind=Math.cos(a)<0;
   const d=`M${hands.n[0].toFixed(1)} ${hands.n[1].toFixed(1)}Q120 ${ctrlY.toFixed(1)} ${hands.f[0].toFixed(1)} ${hands.f[1].toFixed(1)}`;
   const rope=`<path d="${d}" stroke="#3A1A40" stroke-width="3.6" fill="none"/><path d="${d}" stroke="${EQ.band}" stroke-width="2" fill="none"/>`;
   return {back:shadow(120,46)+(behind?rope:''),front:behind?'':rope};},
  extent:[[40,8],[200,216]],
  status:'needs_review',
  review:review('Standing tall, elbows close to the ribs, rope handles at hip height.','Turn the rope with the wrists and make small, quiet hops on the balls of the feet.','Hops just high enough for the rope to pass; soft landings.','Jumping too high, swinging the whole arms, landing flat-footed and loud.')},

 {id:'farmer-carry',name_en:'Farmer Carry',name_fa:'فارمر کری',catalog:[],aliases:["Farmer's Carry","Farmer's Walk",'Farmer Walk'],equipment:'dumbbell',
  view:'side',frames:24,ms:60,poster:0,curve:'linear',
  pose:t=>{const bob=Math.abs(Math.cos(t*TAU))*1.6;
   return {root:[118,STAND_Y-bob],lean:0,head:-2,legs:{n:gait(t,120,AY,14,7),f:gait(t+0.5,120,AY,14,7)},arms:{n:{a1:2,a2:2},f:{a1:-2,a2:-2}}};},
  props:({t,hands})=>({back:floorTicks(t,{speed:1,spacing:56})+shadow(120,60),front:dumbbell(hands.n,90,9,[6,8.5]),mid:dumbbell(hands.f,90,9,[6,8.5])}),
  status:'needs_review',
  review:review('Standing tall with a heavy dumbbell in each hand at the sides, shoulders down and back.','Walk with short controlled steps, trunk braced and upright, weights not swinging.','The prescribed distance or time.','Leaning to one side, shrugging, letting the weights swing, rushing.')},
];
