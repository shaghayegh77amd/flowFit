import data from '@/data/seed-catalog.json';
/** Curated starter examples. Quantities are placeholders, NOT individualized nutrition prescriptions.
 * Exercise cues are educational summaries and need review by the coach.
 * Video links are present ONLY when an exact public demonstration was verified.
 */
export type SeedFood = typeof data.foods[number];
export type SeedExercise = typeof data.exercises[number];
export const SEED_FOODS = data.foods;
export const SEED_EXERCISES = data.exercises;
