import type {SupabaseClient} from '@supabase/supabase-js';
import {DEFAULT_CHARACTER,isMascotCharacter,type MascotCharacter} from './exerciseDemo';

/**
 * The mascot a student's coach chose for exercise demonstrations (coach_students.exercise_mascot,
 * migration 0011). Students without a choice yet, and databases without the column, get the
 * documented default (DEFAULT_CHARACTER). Read separately from other membership queries so a missing
 * column never hides the membership itself.
 */
export async function getExerciseMascot(supabase:SupabaseClient,studentId:string):Promise<{mascot:MascotCharacter;chosen:boolean}>{
 const {data,error}=await supabase.from('coach_students').select('exercise_mascot').eq('student_id',studentId).maybeSingle();
 const value=error?null:(data as {exercise_mascot?:unknown}|null)?.exercise_mascot;
 return isMascotCharacter(value)?{mascot:value,chosen:true}:{mascot:DEFAULT_CHARACTER,chosen:false};
}
