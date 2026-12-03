import type { Metadata } from "next";
import "./globals.css";
import "./visual-system.css";
export const metadata: Metadata = { title: "FitFlow v2 | فیت‌فلو", description: "اپ اختصاصی مربی و شاگرد برای برنامه غذایی، تمرین و چک‌این", manifest: "/manifest.webmanifest", icons: { icon: "/fitflow-icon.svg", apple: "/icons/apple-touch-icon.png" }, applicationName: "FitFlow", appleWebApp: { capable: true, title: "FitFlow", statusBarStyle: "default" }, formatDetection: { telephone: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
