// One definition of the student questionnaire, shared by onboarding, profile editing
// and the coach view. Limits mirror the CHECK constraints on public.student_profiles.

export type StudentProfile = {
 student_id:string;age:number|null;height_cm:number|null;weight_kg:number|null;goal:string;training_experience:string;
 weekly_sessions:number|null;training_location:string;equipment:string;injuries:string;meals_per_day:number|null;
 allergies:string;food_restrictions:string;dietary_habits:string;occupation:string;activity_level:string;
 sleep_hours:number|null;sleep_notes:string;medications:string;notes:string;onboarding_step:number;
 onboarding_completed_at:string|null;updated_at:string;
};
export type ProfileField = keyof Omit<StudentProfile,'student_id'|'onboarding_step'|'onboarding_completed_at'|'updated_at'>;
export type ProfileAnswers = Partial<Record<ProfileField|'full_name',string>>;

type Choice = {value:string;label:string};
export type FieldSpec = {
 name:ProfileField|'full_name';label:string;kind:'text'|'number'|'textarea'|'choice';required?:boolean;
 min?:number;max?:number;step?:number;maxLength?:number;placeholder?:string;hint?:string;choices?:Choice[];suggestions?:string[];
};

export const LOCATIONS:Choice[] = [{value:'gym',label:'باشگاه'},{value:'home',label:'خانه'},{value:'both',label:'هر دو'}];
export const ACTIVITY_LEVELS:Choice[] = [
 {value:'low',label:'کم‌تحرک · بیشتر نشسته'},{value:'normal',label:'معمولی · کمی پیاده‌روی'},
 {value:'active',label:'فعال · کار سرپا یا پرتحرک'},
];
const label=(list:Choice[],v:string)=>list.find(x=>x.value===v)?.label??v;
export const locationLabel=(v:string)=>v?label(LOCATIONS,v):'';
export const activityLabel=(v:string)=>v?label(ACTIVITY_LEVELS,v).split(' · ')[0]:'';

export const ONBOARDING_STEPS:{key:string;title:string;subtitle:string;fields:FieldSpec[]}[] = [
 {key:'basics',title:'آشنایی اولیه',subtitle:'مربی برای شروع، مشخصات پایه‌ات رو لازم داره.',fields:[
  {name:'full_name',label:'نام و نام خانوادگی',kind:'text',required:true,maxLength:80,placeholder:'مثلاً سارا محمدی'},
  {name:'age',label:'سن',kind:'number',required:true,min:18,max:110,placeholder:'سال'},
  {name:'height_cm',label:'قد (سانتی‌متر)',kind:'number',required:true,min:70,max:250,step:0.1},
  {name:'weight_kg',label:'وزن فعلی (کیلوگرم)',kind:'number',required:true,min:20,max:400,step:0.1},
 ]},
 {key:'goal',title:'هدف و سابقه تمرین',subtitle:'هدفت مسیر برنامه رو مشخص می‌کنه.',fields:[
  {name:'goal',label:'هدف اصلی',kind:'text',required:true,maxLength:300,suggestions:['کاهش چربی','افزایش حجم عضلانی','افزایش قدرت','تناسب اندام و سلامتی','آمادگی رشته ورزشی']},
  {name:'training_experience',label:'سابقه تمرین',kind:'text',maxLength:300,placeholder:'مثلاً ۶ ماه بدنسازی، الان ۲ ماه وقفه'},
  {name:'weekly_sessions',label:'چند جلسه در هفته وقت تمرین داری؟',kind:'number',required:true,min:0,max:14},
 ]},
 {key:'training',title:'محل تمرین و محدودیت‌ها',subtitle:'تا حرکات با شرایطت هماهنگ باشن.',fields:[
  {name:'training_location',label:'محل تمرین',kind:'choice',required:true,choices:LOCATIONS},
  {name:'equipment',label:'وسایل در دسترس',kind:'textarea',maxLength:1000,placeholder:'مثلاً دمبل تا ۱۰ کیلو، کش، دستگاه‌های باشگاه'},
  {name:'injuries',label:'آسیب‌ها یا محدودیت‌های جسمی',kind:'textarea',maxLength:2000,placeholder:'اگر نداری بنویس «ندارم»',hint:'درد مفصل، جراحی قبلی، دیسک کمر و…'},
 ]},
 {key:'nutrition',title:'تغذیه',subtitle:'برنامه غذایی باید با عادت‌ها و محدودیت‌هات جور باشه.',fields:[
  {name:'meals_per_day',label:'تعداد وعده‌های روزانه',kind:'number',required:true,min:1,max:12},
  {name:'food_restrictions',label:'غذاهایی که نمی‌خوری',kind:'textarea',maxLength:2000,placeholder:'مثلاً گیاهخوارم، ماهی دوست ندارم'},
  {name:'allergies',label:'حساسیت یا عدم تحمل غذایی',kind:'textarea',maxLength:2000,placeholder:'مثلاً لاکتوز، بادام‌زمینی؛ اگر نداری بنویس «ندارم»'},
  {name:'dietary_habits',label:'عادت‌های غذایی فعلی',kind:'textarea',maxLength:2000,placeholder:'مثلاً صبحانه نمی‌خورم، شام دیر وقت'},
 ]},
 {key:'lifestyle',title:'سبک زندگی',subtitle:'فعالیت روزانه و خواب روی برنامه اثر دارن.',fields:[
  {name:'occupation',label:'شغل',kind:'text',maxLength:120},
  {name:'activity_level',label:'میزان فعالیت روزانه',kind:'choice',required:true,choices:ACTIVITY_LEVELS},
  {name:'sleep_hours',label:'میانگین ساعت خواب',kind:'number',min:0,max:24,step:0.5},
  {name:'sleep_notes',label:'کیفیت و عادت خواب',kind:'textarea',maxLength:1000,placeholder:'مثلاً دیر می‌خوابم، شب‌ها بیدار می‌شم'},
 ]},
 {key:'health',title:'سلامت و نکات پایانی',subtitle:'این اطلاعات فقط برای خودت و مربی‌ات قابل مشاهده‌ست.',fields:[
  {name:'medications',label:'داروهای مرتبط',kind:'textarea',maxLength:2000,placeholder:'اگر داروی خاصی مصرف نمی‌کنی، خالی بذار'},
  {name:'notes',label:'نکته دیگری که مربی باید بدونه',kind:'textarea',maxLength:2000},
 ]},
];
export const ALL_FIELDS = ONBOARDING_STEPS.flatMap(s=>s.fields);

/** Validates one step. Returns a map of field → Persian message. */
export function validateFields(fields:FieldSpec[],answers:ProfileAnswers){
 const errors:Record<string,string>={};
 for(const f of fields){
  const raw=(answers[f.name]??'').trim();
  if(!raw){if(f.required)errors[f.name]=f.kind==='choice'?'یک گزینه رو انتخاب کن.':'این مورد لازمه.';continue;}
  if(f.kind==='number'){
   const n=Number(raw);
   if(!Number.isFinite(n))errors[f.name]='یک عدد معتبر وارد کن.';
   else if((f.min!==undefined&&n<f.min)||(f.max!==undefined&&n>f.max))errors[f.name]=`عدد باید بین ${f.min} تا ${f.max} باشه.`;
   else if(!f.step&&!Number.isInteger(n))errors[f.name]='عدد صحیح وارد کن.';
  }
  if(f.kind==='choice'&&f.choices&&!f.choices.some(c=>c.value===raw))errors[f.name]='یک گزینه رو انتخاب کن.';
  if(f.name==='full_name'&&raw.length<2)errors[f.name]='نام کامل رو وارد کن.';
  if(f.maxLength&&raw.length>f.maxLength)errors[f.name]=`حداکثر ${f.maxLength} کاراکتر.`;
 }
 return errors;
}

/** Converts form answers to the columns of public.student_profiles. */
export function toProfileColumns(fields:FieldSpec[],answers:ProfileAnswers){
 const row:Record<string,string|number|null>={};
 for(const f of fields){
  if(f.name==='full_name')continue;
  const raw=(answers[f.name]??'').trim();
  row[f.name]=f.kind==='number'?(raw?Number(raw):null):raw;
 }
 return row;
}

/** Builds editable answers from a saved profile. */
export function answersFromProfile(profile:Partial<StudentProfile>|null,fullName:string):ProfileAnswers{
 const out:ProfileAnswers={full_name:fullName};
 for(const f of ALL_FIELDS){
  if(f.name==='full_name')continue;
  const v=profile?.[f.name];
  out[f.name]=v===null||v===undefined?'':String(v);
 }
 return out;
}

/** First step that still has a missing required answer, or the saved step. */
export function resumeStep(profile:Partial<StudentProfile>|null,fullName:string){
 const answers=answersFromProfile(profile,fullName);
 const firstInvalid=ONBOARDING_STEPS.findIndex(s=>Object.keys(validateFields(s.fields,answers)).length>0);
 const saved=Math.min(profile?.onboarding_step??0,ONBOARDING_STEPS.length-1);
 return firstInvalid===-1?saved:Math.min(firstInvalid,saved);
}
