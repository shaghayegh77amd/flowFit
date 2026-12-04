// Exercise-video rules. They mirror the private `exercise-videos` bucket
// (30 MB, MP4 / WebM / MOV) so invalid files fail before any upload starts.
export const MAX_VIDEO_BYTES=30*1024*1024;
const TYPES:Record<string,string>={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
const BY_EXTENSION:Record<string,string>={mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mov:'video/quicktime'};

/** Some phones report an empty MIME type; fall back to the file extension. */
export function videoMime(file:{type:string;name:string}){
 if(TYPES[file.type])return file.type;
 const ext=file.name.split('.').pop()?.toLowerCase()??'';
 return file.type?null:BY_EXTENSION[ext]??null;
}
export function validateVideo(file:{type:string;name:string;size:number}){
 if(!videoMime(file))return 'فرمت ویدیو باید MP4، MOV یا WebM باشه.';
 if(file.size===0)return 'فایل انتخاب‌شده خالیه.';
 if(file.size>MAX_VIDEO_BYTES)return `حجم ویدیو ${formatBytes(file.size)} است؛ حداکثر ۳۰ مگابایت مجازه. یک ویدیوی کوتاه‌تر ضبط کن.`;
 return null;
}
export const videoExtension=(mime:string)=>TYPES[mime]??'mp4';
export function formatBytes(n:number){return n>=1024*1024?`${(n/1024/1024).toLocaleString('fa-IR',{maximumFractionDigits:1})} مگابایت`:`${Math.max(1,Math.round(n/1024)).toLocaleString('fa-IR')} کیلوبایت`;}

export class UploadError extends Error{constructor(message:string,readonly status:number){super(message);}}

/**
 * PUTs a file to a Supabase signed upload URL and reports progress (0..1).
 * The URL embeds a short-lived token scoped to one object path, so no session
 * header is needed and the file never becomes publicly readable.
 */
export function uploadToSignedUrl(signedUrl:string,file:Blob,contentType:string,onProgress:(ratio:number)=>void,signal?:AbortSignal){
 return new Promise<void>((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  xhr.open('PUT',signedUrl);
  xhr.setRequestHeader('content-type',contentType);
  xhr.setRequestHeader('cache-control','max-age=3600');
  xhr.setRequestHeader('x-upsert','false');
  xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(e.loaded/e.total);};
  xhr.onload=()=>{
   if(xhr.status>=200&&xhr.status<300){onProgress(1);resolve();return;}
   let message=xhr.statusText;try{message=JSON.parse(xhr.responseText).message??message;}catch{}
   reject(new UploadError(message||'Upload failed',xhr.status));
  };
  xhr.onerror=()=>reject(new UploadError('Failed to fetch',0));
  xhr.onabort=()=>reject(new UploadError('Upload cancelled',-1));
  signal?.addEventListener('abort',()=>xhr.abort(),{once:true});
  xhr.send(file);
 });
}
