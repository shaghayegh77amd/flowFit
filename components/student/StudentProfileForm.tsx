"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

type Profile = {age:number|null;height_cm:number|null;weight_kg:number|null;goal:string;training_experience:string;weekly_sessions:number|null;training_location:string;equipment:string;injuries:string;meals_per_day:number|null;allergies:string;occupation:string;activity_level:string;sleep_hours:number|null;medications:string;notes:string};
function numberOrNull(value:FormDataEntryValue|null){return value && String(value).trim()!==""?Number(value):null;}
export function StudentProfileForm({studentId,initial}:{studentId:string;initial:Profile|null}) {
 const router=useRouter();const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [done,setDone]=useState(false);
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setDone(false);const form=new FormData(e.currentTarget);
   const obj:Profile={age:numberOrNull(form.get("age")),height_cm:numberOrNull(form.get("height_cm")),weight_kg:numberOrNull(form.get("weight_kg")),goal:String(form.get("goal")||""),training_experience:String(form.get("training_experience")||""),weekly_sessions:numberOrNull(form.get("weekly_sessions")),training_location:String(form.get("training_location")||""),equipment:String(form.get("equipment")||""),injuries:String(form.get("injuries")||""),meals_per_day:numberOrNull(form.get("meals_per_day")),allergies:String(form.get("allergies")||""),occupation:String(form.get("occupation")||""),activity_level:String(form.get("activity_level")||""),sleep_hours:numberOrNull(form.get("sleep_hours")),medications:String(form.get("medications")||""),notes:String(form.get("notes")||"")};
   const db = createClient();
   const payload = {...obj, updated_at:new Date().toISOString()};
   const {error} = initial
     ? await db.from("student_profiles").update(payload).eq("student_id",studentId)
     : await db.from("student_profiles").insert({...payload,student_id:studentId});
   if(error)setError("ذخیره اطلاعات انجام نشد: "+error.message);else {setDone(true);router.refresh();}setBusy(false);
 }
 return <form className="card stack" onSubmit={submit}><div className="form-grid">
   <label>سن<input required type="number" name="age" min={18} max={110} defaultValue={initial?.age??""}/></label>
   <label>قد (سانتی‌متر)<input required type="number" name="height_cm" min={70} max={250} step="0.1" defaultValue={initial?.height_cm??""}/></label>
   <label>وزن فعلی (کیلوگرم)<input required type="number" name="weight_kg" min={20} max={400} step="0.1" defaultValue={initial?.weight_kg??""}/></label>
   <label>هدف اصلی<input name="goal" required placeholder="مثلاً افزایش قدرت" defaultValue={initial?.goal??""}/></label>
   <label>سابقه تمرین<input name="training_experience" placeholder="مثلاً ۲ سال" defaultValue={initial?.training_experience??""}/></label>
   <label>جلسه تمرینی در هفته<input name="weekly_sessions" type="number" min={0} max={14} defaultValue={initial?.weekly_sessions??""}/></label>
   <label>محل تمرین<select name="training_location" defaultValue={initial?.training_location??"gym"}><option value="gym">باشگاه</option><option value="home">خانه</option><option value="both">هر دو</option></select></label>
   <label>وسایل در دسترس<input name="equipment" placeholder="دمبل، کش و ..." defaultValue={initial?.equipment??""}/></label>
   <label>تعداد وعده غذایی روزانه<input name="meals_per_day" type="number" min={1} max={12} defaultValue={initial?.meals_per_day??""}/></label>
   <label>سطح فعالیت روزانه<select name="activity_level" defaultValue={initial?.activity_level??"normal"}><option value="low">کم‌تحرک</option><option value="normal">معمولی</option><option value="active">فعال</option></select></label>
   <label>ساعت خواب معمول<input type="number" name="sleep_hours" min={0} max={24} step="0.5" defaultValue={initial?.sleep_hours??""}/></label>
   <label>شغل<input name="occupation" defaultValue={initial?.occupation??""}/></label>
   <label className="wide">آسیب‌ها و محدودیت‌های حرکتی<textarea name="injuries" defaultValue={initial?.injuries??""} placeholder="در صورت نداشتن، بنویس ندارم"/></label>
   <label className="wide">غذاهای غیرمجاز، ترجیحات و حساسیت‌ها<textarea name="allergies" defaultValue={initial?.allergies??""} placeholder="در صورت نداشتن، بنویس ندارم"/></label>
   <label className="wide">داروهای مصرفی (در صورت وجود)<textarea name="medications" defaultValue={initial?.medications??""}/></label>
   <label className="wide">نکته دیگری که مربی باید بداند<textarea name="notes" defaultValue={initial?.notes??""}/></label>
 </div><p className="muted small-text">این اطلاعات سلامت شخصی و محرمانه هستند؛ فقط خودت و مربی متصل به حسابت باید به آن‌ها دسترسی داشته باشید. از ارسال اطلاعات غیرضروری خودداری کن.</p>
 {error&&<p className="error" role="alert">{error}</p>}{done&&<p className="success" role="status">پروفایل ذخیره شد ✓</p>}
 <button disabled={busy} type="submit">{busy?"در حال ذخیره...":"ذخیره اطلاعات"}</button></form>;
}
