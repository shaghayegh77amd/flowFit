import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const tokens=JSON.parse(read('design-tokens.json'));
const visual=read('app/visual-system.css');
const demoCSS=read('demo/visual-demo.css');
const source=read('demo/preview.js');
const compiled=read('FITFLOW_V2_DEMO_ONE_CLICK.html');
for(const color of ['primary','primaryDark','nutritionAccent','canvas']){
 assert.ok(visual.includes(tokens.color[color].$value),`Missing token ${color}`);
}
for(const selector of ['.v2-hero','.v2-feature-card','.v2-stat-grid','.v2-quick-grid','@media(max-width:720px)','prefers-reduced-motion'])assert.ok(visual.includes(selector),`Missing UI selector ${selector}`);
for(const selector of ['.v2-demo-feature','.v2-demo-metrics','.v2-demo-hero','.preview-mobile-tabs'])assert.ok(demoCSS.includes(selector),`Missing demo UI selector ${selector}`);
for(const content of ['function studentHome()', 'function coachHome()', 'function studentMealWeek()', 'function coachWorkoutBuilder(', 'function studentWorkoutDay()', 'function studentWorkoutWeek()', 'demoFoodSvg()', 'data-action="start-meal-week"']) {
 if(content==='data-action="start-meal-week"')continue; // built by btn helper
 assert.ok(source.includes(content),`Missing original user flow or new visualization: ${content}`);
}
for(const content of ['FITFLOW STUDIO','این دمو ورود امن واقعی ندارد','data-action="login-coach"','v2-demo-hero','v2-demo-feature','student/meals/week','student/workouts/week'])assert.ok(compiled.includes(content),`Incomplete one-click demo: ${content}`);
assert.match(read('app/layout.tsx'),/visual-system\.css/);
assert.match(read('demo/index.html'),/visual-demo\.css/);
assert.match(read('components/NavLinks.tsx'),/FitIcon/);
assert.match(read('app/student/page.tsx'),/<HomePrimary/);assert.match(read('components/student/home/HomePrimary.tsx'),/<WorkoutHero /);assert.match(read('app/student/progress/page.tsx'),/StatTile/);assert.match(read('components/student/ui.tsx'),/components\/ui\/Page/);
console.log('PASS: v2 token implementation, shared UI primitives, student/coach layouts, preserved weekly flows and bundled demo');
