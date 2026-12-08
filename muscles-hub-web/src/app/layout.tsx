import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/context/language-context";
import { AuthProvider } from "@/context/auth-context";

export const metadata: Metadata = {
  title: "Muscles Hub — Fitness Platform",
  description: "Next.js App Router frontend foundation for Muscles Hub .NET 10 Web API",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090B10",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className="dark">
      <body className="min-h-screen bg-[#090B10] text-[#E5E9EF] antialiased flex flex-col selection:bg-[#D6A85F]/30 selection:text-[#D6A85F]">
        <LanguageProvider>
          <AuthProvider>{children}</AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
