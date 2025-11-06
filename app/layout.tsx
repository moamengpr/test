import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "نظام إدارة عمارة 62",
  description: "نظام إدارة شامل للعمارة السكنية",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Initialize database on server side only at runtime
  if (typeof window === 'undefined') {
    try {
      const { initializeDatabase } = require('@/lib/db/database');
      initializeDatabase();
    } catch (error) {
      console.error('Database initialization error:', error);
    }
  }

  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
