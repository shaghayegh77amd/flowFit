// Maps Supabase / network failures to short Persian messages a student can act on.
// Raw database messages are never shown: they can leak internals and are not localized.
type ErrorLike = {message?:string;code?:string;status?:number}|null|undefined;

const KNOWN:[RegExp,string][] = [
 [/Weekly allowance exceeded/i,'یکی از غذاها بیشتر از سقف مجاز مربی در هفته انتخاب شده.'],
 [/Not an approved meal option/i,'فقط غذاهای تأییدشده مربی برای همان وعده قابل انتخاب‌اند.'],
 [/Duplicate workout day|already scheduled/i,'هر جلسه تمرینی فقط یک بار در هفته قابل انتخابه.'],
 [/not approved by coach|not part of your coach plan/i,'این جلسه در برنامه مربی وجود نداره.'],
 [/Published program not accessible|Program not available|not in your published program/i,'برنامه مربی تغییر کرده. صفحه رو تازه کن تا نسخه جدید رو ببینی.'],
 [/Invalid session date/i,'تاریخ تمرین نمی‌تونه در آینده یا بیشتر از یک سال قبل باشه.'],
 [/Invalid weight\b/i,'وزنه باید بین ۰ تا ۱۰۰۰ کیلوگرم باشه.'],
 [/Invalid body weight/i,'وزن باید بین ۲۰ تا ۴۰۰ کیلوگرم باشه.'],
 [/Invalid measurement date/i,'تاریخ ثبت وزن معتبر نیست.'],
 [/Invalid workout time/i,'ساعت شروع تمرین رو درست وارد کن.'],
 [/Duplicate schedule day/i,'هر روز هفته فقط یک بار قابل انتخابه.'],
 [/Invalid timezone/i,'منطقه زمانی دستگاه شناخته نشد.'],
 [/Could not find the function|schema cache|PGRST202/i,'این قابلیت هنوز روی سرور فعال نشده. بعداً دوباره امتحان کن.'],
 [/Current weight is required/i,'وزن فعلی رو وارد کن.'],
 [/Complete onboarding first/i,'اول پرسشنامه اولیه رو کامل کن.'],
 [/Onboarding is incomplete/i,'چند پاسخ ضروری هنوز خالیه. مراحل قبل رو بررسی کن.'],
 [/Full name required/i,'نام و نام خانوادگی رو وارد کن.'],
 [/Text too long/i,'یکی از متن‌ها خیلی طولانیه.'],
 [/Payload too large|exceeded the maximum allowed size|413/i,'حجم ویدیو بیشتر از حد مجازه.'],
 [/mime type|invalid_mime_type/i,'فرمت ویدیو پشتیبانی نمی‌شه.'],
 [/check constraint|violates/i,'یکی از مقادیر خارج از محدوده مجازه.'],
];

export function isSessionError(error:ErrorLike){
 const m=error?.message??'';
 return error?.status===401||error?.code==='PGRST301'||/JWT|jwt expired|not authenticated|Auth session missing|refresh token/i.test(m);
}
/** The table or RPC is not deployed yet (migration not applied). */
export function isMissingRelation(error:ErrorLike){
 const m=error?.message??'';
 return error?.code==='PGRST205'||error?.code==='PGRST202'||error?.code==='42P01'||error?.code==='42883'||/does not exist|schema cache|Could not find the (table|function)/i.test(m);
}
export function isNetworkError(error:ErrorLike){return /Failed to fetch|NetworkError|Load failed|network/i.test(error?.message??'');}

export function friendlyError(error:ErrorLike,fallback='ذخیره انجام نشد. دوباره تلاش کن.'){
 if(!error)return fallback;
 if(isSessionError(error))return 'نشست ورود منقضی شده. دوباره وارد حساب شو؛ اطلاعات ذخیره‌شده‌ات محفوظه.';
 if(isNetworkError(error))return 'اتصال اینترنت برقرار نیست. بعد از اتصال دوباره تلاش کن.';
 const m=error.message??'';
 for(const [pattern,text] of KNOWN)if(pattern.test(m))return text;
 return fallback;
}
