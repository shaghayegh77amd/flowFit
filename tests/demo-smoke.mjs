import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const base=path.resolve(import.meta.dirname,'..');
const store=new Map();const listeners={};const root={innerHTML:''};
let toast='',hash='login';
const document={
 getElementById:()=>root,
 addEventListener:(name,fn)=>{listeners[name]=fn},
 querySelector:()=>null,
 createElement:()=>({className:'',textContent:'',remove(){}}),
 body:{appendChild(el){toast=el.textContent}}
};
const location={get hash(){return hash},set hash(x){hash=String(x).replace(/^#/,'')}};
const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
class MockFormData{constructor(form){this.values=form.values||{}}entries(){return Object.entries(this.values)}}
const window={addEventListener:(name,fn)=>{listeners[name]=fn}};
const context={window,document,location,localStorage,URL,confirm:()=>true,alert:()=>{},FormData:MockFormData,setTimeout:()=>0,structuredClone,Math,Number,String,Boolean,Array,Object,JSON,Date};
vm.runInNewContext(fs.readFileSync(path.join(base,'demo/preview.js'),'utf8'),context,{filename:'preview.js'});
function click(action,extra={}){listeners.click({target:{closest:()=>({dataset:{action,...extra}})}})}
function change(type,props){listeners.change({target:{dataset:{change:type,...props},value:props.value,checked:props.checked}})}
function submit(type,values,attrs={}){const form={dataset:{form:type,...attrs},values,querySelector:()=>({files:[{name:'example.mp4'}]})};listeners.submit({target:{closest:()=>form},preventDefault(){}})}
function state(){return JSON.parse(store.get('fitflow-demo-v1.4'))}
assert.match(root.innerHTML,/این دمو ورود امن واقعی ندارد/);
click('login-coach');assert.match(root.innerHTML,/زمانت برای مربیگریه/);
click('new-program');assert.equal(state().programs.length,3);assert.equal(state().programs.at(-1).status,'draft');
assert.match(root.innerHTML,/کتابخانه ۴۹ غذا/);
click('pick-catalog-food',{id:'food-023'});
assert.equal(state().selectedFoodCatalog,'food-023');
assert.match(root.innerHTML,/مقدار مجاز اختصاصی/);
const starterFood=JSON.parse(fs.readFileSync(path.join(base,'data/seed-catalog.json'),'utf8')).foods.find(x=>x.id==='food-023');
submit('food',{type:starterFood.meal_type,name:starterFood.name,portion:'مقدار اصلاح‌شده توسط مربی',recipe:starterFood.instructions,instagram:'',cap:'',saveLibrary:''});
assert.ok(state().programs.at(-1).meals.some(x=>x.name===starterFood.name&&x.portion.includes('اصلاح‌شده')));
assert.ok(!state().foodsLibrary.some(x=>x.name===starterFood.name),'preset is not automatically saved to coach library');
click('editor-tab',{tab:'exercise'});
assert.match(root.innerHTML,/اول روز تمرین را انتخاب کن/);
assert.doesNotMatch(root.innerHTML,/نام فارسی.*name="name"/s,'Exercise editor is hidden before selecting a day');
click('select-workout-day',{day:'0'});
assert.equal(state().workoutDayOpen,true);
assert.match(root.innerHTML,/روز تمرینی 1/);
assert.match(root.innerHTML,/کتابخانه ۶۸ حرکت/);
click('select-workout-day',{day:'3'});
assert.equal(state().workoutDay,3);
click('next-workout-day');
assert.equal(state().workoutDay,3,'Cannot advance from an empty training day');
click('select-workout-day',{day:'0'});
const originalExerciseLibraryCount=state().workoutsLibrary.length;
click('pick-catalog-exercise',{id:'ex-003'});
assert.equal(state().selectedExerciseCatalog,'ex-003');
submit('exercise',{name:'پرس پا',en:'Leg Press',day:'0',sets:'5',reps:'۸',tips:'با دامنه کنترل‌شده',video:'https://www.youtube.com/watch?v=oujca3_Shgw',category:'main',saveLibrary:''});
assert.ok(state().programs.at(-1).exercises.some(x=>x.en==='Leg Press'&&x.sets===5&&x.reps==='۸'));
assert.equal(state().workoutsLibrary.length,originalExerciseLibraryCount,'preset must not create a library duplicate by default');
click('next-workout-day');assert.equal(state().workoutDay,1);assert.equal(state().workoutDayOpen,true);
assert.match(root.innerHTML,/روز تمرینی 2/);
submit('exercise',{name:'ددلیفت تک‌پا',en:'Single Leg RDL',day:'0',sets:'4',reps:'۱۰',tips:'کنترل تعادل',video:'',category:'main',saveLibrary:''});
assert.ok(state().programs.at(-1).exercises.some(x=>x.en==='Single Leg RDL'&&x.day===1),'Exercise is assigned to selected day, not stale form day');
const day0Count=state().programs.at(-1).exercises.filter(x=>x.day===0).length;
click('close-workout-day');assert.equal(state().workoutDayOpen,false);
assert.match(root.innerHTML,/اول روز تمرین را انتخاب کن/);
click('select-workout-day',{day:'0'});assert.equal(state().programs.at(-1).exercises.filter(x=>x.day===0).length,day0Count,'Reopening preserves day exercises');
click('select-workout-day',{day:'1'});
assert.match(root.innerHTML,/ددلیفت تک‌پا/);
click('edit-exercise',{id:state().programs.at(-1).exercises.find(x=>x.en==='Single Leg RDL').id});
assert.match(root.innerHTML,/ثبت ویرایش/);
assert.equal(state().workoutDay,1);
click('cancel-exercise');
submit('food',{type:'lunch',name:'آزمایش غذا',portion:'۱۰۰ گرم',recipe:'ساده',instagram:'',cap:'2',saveLibrary:'on'});
assert.ok(state().programs.at(-1).meals.some(x=>x.name==='آزمایش غذا'));assert.ok(state().foodsLibrary.some(x=>x.name==='آزمایش غذا'));
submit('exercise',{name:'آزمایش حرکت',en:'Demo Move',day:'1',sets:'3',reps:'12',tips:'کنترل',video:'',category:'main',saveLibrary:'on'});
assert.ok(state().programs.at(-1).exercises.some(x=>x.name==='آزمایش حرکت'));assert.ok(state().workoutsLibrary.some(x=>x.name==='آزمایش حرکت'));
click('publish-program');assert.equal(state().programs.at(-1).status,'published');
click('switch-role');assert.match(root.innerHTML,/برنامه غذایی/);
location.hash='student/meals';listeners.hashchange();assert.match(root.innerHTML,/برنامه کلی غذایی/);
location.hash='student/meals/week';listeners.hashchange();
assert.match(root.innerHTML,/هنوز برای این هفته برنامه غذایی نچیدی/);
assert.doesNotMatch(root.innerHTML,/data-change="weekly"/,'No pointless toggle');
click('start-meal-week');assert.match(root.innerHTML,/ذخیره برنامه هفته/);
const approved=state().programs.at(-1).meals.find(x=>x.name==='آزمایش غذا');
change('meal-choice',{day:'0',meal:'lunch',value:approved.id});
assert.equal(state().mealWeekDraft['0|lunch'],approved.id);assert.equal(state().selection['0|lunch'],undefined,'Draft must not overwrite saved choices');
change('meal-choice',{day:'1',meal:'lunch',value:approved.id});
assert.equal(state().mealWeekDraft['1|lunch'],approved.id);
change('meal-choice',{day:'2',meal:'lunch',value:approved.id});
assert.equal(state().mealWeekDraft['2|lunch'],undefined,'weekly limit respected');
click('save-meal-week');
assert.equal(state().selection['0|lunch'],approved.id);
assert.match(root.innerHTML,/برنامه ذخیره‌شده/);
assert.match(root.innerHTML,/ویرایش برنامه/);
assert.match(root.innerHTML,/آزمایش غذا/);
location.hash='student/meals';listeners.hashchange();
location.hash='student/meals/week';listeners.hashchange();
assert.match(root.innerHTML,/ویرایش برنامه/,'Saved meal week survives navigation');
click('edit-meal-week');change('meal-choice',{day:'0',meal:'lunch',value:''});
click('cancel-meal-week');assert.equal(state().selection['0|lunch'],approved.id,'Cancelling does not overwrite the plan');
click('edit-meal-week');change('meal-choice',{day:'0',meal:'lunch',value:''});click('save-meal-week');
assert.equal(state().selection['0|lunch'],undefined,'Editing is persisted after save');
location.hash='student/checkin';listeners.hashchange();submit('checkin',{weight:'75.5',weekly:'4',note:'مرور هفته'});
assert.equal(state().checkins.length,3);
location.hash='student/workouts';listeners.hashchange();assert.match(root.innerHTML,/برنامه کلی تمرینی/);
location.hash='student/workouts/week';listeners.hashchange();assert.match(root.innerHTML,/هنوز برنامه تمرین این هفته رو نچیدی/);
click('start-workout-week');
change('workout-week-choice',{day:'0',value:'0'});assert.equal(state().workoutWeekDraft['0'],0);assert.equal(state().workoutWeek['0'],undefined);
change('workout-week-choice',{day:'1',value:'0'});assert.equal(state().workoutWeekDraft['1'],undefined,'cannot schedule the same coach session twice');
change('workout-week-choice',{day:'1',value:'1'});assert.equal(state().workoutWeekDraft['1'],1);
click('save-workout-week');assert.equal(state().workoutWeek['1'],1);
assert.match(root.innerHTML,/ویرایش برنامه/);
location.hash='student/workouts';listeners.hashchange();location.hash='student/workouts/week';listeners.hashchange();
assert.match(root.innerHTML,/تقویم تمرینی من/,'Workout week survives navigation');
click('edit-workout-week');change('workout-week-choice',{day:'1',value:''});click('cancel-workout-week');
assert.equal(state().workoutWeek['1'],1,'Cancel workout edit does not modify saved schedule');
location.hash='student/workouts/day/0';listeners.hashchange();assert.match(root.innerHTML,/ارسال ویدیوی همین حرکت/);assert.match(root.innerHTML,/youtube.com\/watch/);
const exercise=state().programs.at(-1).exercises[0];change('exercise-done',{id:exercise.id,checked:true});assert.equal(state().workoutLog[exercise.id],true);
location.hash='student/videos';listeners.hashchange();submit('video',{exercise:'پرس پا',note:'بررسی فرم'});assert.equal(state().videos.length,1);
click('switch-role');location.hash='coach/reviews';listeners.hashchange();
submit('feedback',{feedback:'کنترل دامنه خوب است.'},{id:state().videos[0].id});assert.equal(state().videos[0].feedback,'کنترل دامنه خوب است.');
console.log('PASS: persistent weekly meal/workout summary, empty/edit/save/cancel, demo login, starter catalog browse/customize, optional private library, copy/publish, meal/workout calendars, exercise tutorials, check-in and video feedback');
