// Shared helpers for exercise specs.
//
// A spec is:
//   id         stable animation id (folder name, DB animation_key) — never rename once published
//   name_en / name_fa, catalog: starter-catalog ids it demonstrates, aliases: other English names
//              used by imported programs (only for linking legacy rows that predate animation_key)
//   view       'side' (character faces right) or 'front'
//   frames, ms frame count and per-frame delay; one loop = one full repetition (start → end → start)
//   keys       [[t, pose], ...] keyframes (t 0..1, last = first), or pose(t) for cyclic movements
//   props      ({sk,hands,t,c}) => {back, mid, body, preArm, front} SVG layers
//   status     'needs_review' until a qualified coach has checked the form; then 'verified'
//   review     {start, movement, rom, mistakes, sources} — the checklist the reviewer signs off
//
// Pose: {root:[x,y] pelvis, lean: torso forward tilt (deg), curl: upper-spine flexion, head,
//        ts: torso foreshortening, shrug, legs:{n,f}, arms:{n,f}}; each limb is
//        {ik:[x,y], bend:[x,y]} (target ankle / wrist) or {a1,a2} absolute segment angles, plus
//        s1/s2 foreshortening and, for legs, foot (absolute) or footRel (relative to the shin).
import {dir,add} from '../rig.mjs';
export {G,AY} from '../props.mjs';
import {AY} from '../props.mjs';

export const STAND_Y=135;  // pelvis height with straight legs on the floor
/** Foot flat on the floor at x. */
export const plant=(x,o={})=>({ik:[x,AY],foot:90,...o});
/** Torso axes for a pelvis position and lean, to place hands relative to the body. */
export function frame(root,lean=0,curl=0,torso=46){
 const up=dir(180-lean),front=[-up[1],up[0]];
 const M=add(root,up,torso*0.48),upU=dir(180-lean-curl),S=add(M,upU,torso*0.52);
 return {up,front,S,M,at:(along,fwd)=>add(add(root,up,along),front,fwd)};
}
/** Hands resting on the hips (the mascots' signature pose) for bodyweight leg exercises. */
export const onHips=(root,lean=0)=>{const f=frame(root,lean);return {n:{ik:f.at(9,13),bend:[-1,-0.3]},f:{ik:f.at(9,9),bend:[-1,-0.3]}};};
/** Pelvis position that puts the shoulders at S (for exercises where the upper back is supported). */
export function rootFromShoulder(S,lean,curl=0,torso=46){
 const up1=dir(180-lean),up2=dir(180-lean-curl);
 return add(add(S,up2,-torso*0.52),up1,-torso*0.48);
}
/** Standard rep: hold start, move to end, short hold, return. */
export const rep=(a,b,{down=0.45,hold=0.12,lead=0.06}={})=>[[0,a],[lead,a],[lead+down,b],[lead+down+hold,b],[1,a]];
/** Static hold: tiny breathing motion between two near-identical poses. */
export const breathe=(a,b)=>[[0,a],[0.5,b],[1,a]];

export const REVIEW_SOURCES=['NSCA, Exercise Technique Manual for Resistance Training (3rd ed.)','ACE Exercise Library (acefitness.org)','ExRx.net exercise directory'];
export const review=(start,movement,rom,mistakes)=>({start,movement,rom,mistakes,checkAgainst:REVIEW_SOURCES,reviewedBy:null,reviewedOn:null});
