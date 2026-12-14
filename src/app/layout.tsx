import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Northfield Academy · Education Management System",
  description: "A frontend-only educational management system demo: students, teachers, classes, attendance, grades, timetable and fees.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const themeScript = `try{var s=JSON.parse(localStorage.getItem('edu-ui')||'{}');var t=s.state&&s.state.theme;if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-bg text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

