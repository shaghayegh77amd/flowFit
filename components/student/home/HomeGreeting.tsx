'use client';
import {greetingFor,zonedNow} from '@/lib/student/time';
import {useClock} from './LiveClock';

/** Time-of-day greeting in the student's zone; updates with the live clock. */
export function HomeGreeting({firstName}:{firstName:string}){
 const {nowMs,tz}=useClock();
 return <h1>{greetingFor(zonedNow(nowMs,tz).minutes)}، {firstName}</h1>;
}
