import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
 return {name:'FitFlow — فیت‌فلو',short_name:'FitFlow',description:'مدیریت برنامه غذایی و تمرینی مربی و شاگرد',start_url:'/',display:'standalone',background_color:'#F7F5F1',theme_color:'#39266C',icons:[{src:'/fitflow-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'},{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};
}
