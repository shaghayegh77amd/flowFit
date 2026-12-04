import legs from './legs.mjs';
import push from './push.mjs';
import pull from './pull.mjs';
import shoulders from './shoulders.mjs';
import arms from './arms.mjs';
import core from './core.mjs';
import conditioning from './conditioning.mjs';
import mobility from './mobility.mjs';

export const EXERCISES=[...legs,...push,...pull,...shoulders,...arms,...core,...conditioning,...mobility];

/**
 * Exercises with no animation yet, and why. The app shows the "animation not ready" state for them;
 * nothing else is substituted. To add one: write a spec in the right file, build, review, then remove it here.
 */
export const PENDING=[
 {name_en:'Hip Mobility Flow',name_fa:'بازکردن لگن',catalog:['ex-059'],reason:'The library entry does not define which movements the flow contains; a coach needs to specify the sequence before it can be animated accurately.'},
 {name_en:'Crunch + Plank',name_fa:'پلانک + کرانچ',catalog:[],reason:'A combined prescription of two exercises (see crunch and plank); a single animation would misrepresent it.'},
];
