import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./visual-system.css";
import "./student-app.css";
import "./app-system.css";
import "./student-home.css";
export const metadata: Metadata = { title: { default: "FitFlow | فیت‌فلو", template: "%s · FitFlow" }, description: "اپ اختصاصی مربی و شاگرد برای برنامه غذایی، تمرین و چک‌این", manifest: "/manifest.webmanifest", icons: { icon: "/fitflow-icon.svg", apple: "/icons/apple-touch-icon.png" }, applicationName: "FitFlow", appleWebApp: { capable: true, title: "FitFlow", statusBarStyle: "default" }, formatDetection: { telephone: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F7F5F1" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
