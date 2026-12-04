import data from '@/data/seed-catalog.json';
/** Curated starter examples. Quantities are placeholders, NOT individualized nutrition prescriptions.
 * Exercise cues are educational summaries and need review by the coach.
 * Demonstrations come from the FitFlow mascot animations (lib/exerciseAnimations.ts), keyed by these ids.
 */
export type SeedFood = typeof data.foods[number];
export type SeedExercise = typeof data.exercises[number];
export const SEED_FOODS = data.foods;
export const SEED_EXERCISES = data.exercises;
