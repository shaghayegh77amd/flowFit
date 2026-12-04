/**
 * Client-safe half of the exercise animation system: picks the file set for a student's preferred
 * mascot from the small per-exercise info the server resolved (lib/exerciseAnimations.ts holds the
 * manifest and is not needed in student bundles).
 */
export type MascotCharacter='female'|'male';
export const MASCOT_CHARACTERS:readonly {key:MascotCharacter;label:string}[]=[{key:'female',label:'کاراکتر خانم فیت‌فلو'},{key:'male',label:'کاراکتر آقا فیت‌فلو'}];
/** Used until the coach chooses a mascot for a student (coach_students.exercise_mascot is NULL). */
export const DEFAULT_CHARACTER:MascotCharacter='female';
export const isMascotCharacter=(v:unknown):v is MascotCharacter=>v==='female'||v==='male';
export const characterLabel=(c:MascotCharacter)=>MASCOT_CHARACTERS.find(x=>x.key===c)!.label;

/** What the server sends per exercise: enough to switch characters without the manifest. */
export type DemoInfo={id:string;name_fa:string;verified:boolean;variants:Record<MascotCharacter,boolean>};
export type DemoSources={webp:string;gif:string;poster:string};
export const demoSources=(id:string,character:MascotCharacter):DemoSources=>({
 webp:`/exercise-animations/${id}/${character}.webp`,gif:`/exercise-animations/${id}/${character}.gif`,poster:`/exercise-animations/${id}/poster-${character}.webp`});

export type PickedDemo={id:string;name_fa:string;verified:boolean;character:MascotCharacter;fallback:boolean;sources:DemoSources};
/** The coach-selected character when rendered, otherwise the other one (flagged), otherwise nothing. */
export function pickDemo(info:DemoInfo|null|undefined,preferred:MascotCharacter):PickedDemo|null{
 if(!info)return null;
 const other:MascotCharacter=preferred==='female'?'male':'female';
 const character=info.variants[preferred]?preferred:info.variants[other]?other:null;
 if(!character)return null;
 return {id:info.id,name_fa:info.name_fa,verified:info.verified,character,fallback:character!==preferred,sources:demoSources(info.id,character)};
}
