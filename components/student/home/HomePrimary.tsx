'use client';
import type {ComponentProps} from 'react';
import {computeHero} from '@/lib/student/schedule';
import {WorkoutHero,workoutIsRelevant} from './WorkoutHero';
import {NextMealCard} from './NextMealCard';
import {useClock} from './LiveClock';

type HeroProps=Omit<ComponentProps<typeof WorkoutHero>,'compact'>;
type MealProps=Omit<ComponentProps<typeof NextMealCard>,'featured'>|null;

/**
 * The top of the Home: workout card then meal card. When no workout is relevant right
 * now (rest day, done, nothing published), the meal card leads and the workout card
 * shrinks. Order only; the states themselves come from computeHero / pickMeal unchanged.
 */
export function HomePrimary({hero,meal}:{hero:HeroProps;meal:MealProps}){
 const {nowMs,tz}=useClock();
 const relevant=workoutIsRelevant(computeHero({nowMs,tz,occurrences:hero.occurrences,sessions:hero.sessions,exercises:hero.exercises,logs:hero.logs,weekStart:hero.weekStart}));
 const workout=<WorkoutHero key="workout" {...hero} compact={!relevant&&Boolean(meal)}/>;
 const food=meal&&<NextMealCard key="meal" {...meal} featured={!relevant}/>;
 return <>{relevant||!food?[workout,food]:[food,workout]}</>;
}
