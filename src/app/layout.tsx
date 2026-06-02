import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TechPulse — Noticias de Tecnología",
    template: "%s — TechPulse",
  },
  description:
    "Agregador de noticias de tecnología enfocado en IA, programación, arquitectura de software y despliegue.",
  metadataBase: new URL("https://techpulse.app"),
  openGraph: {
    title: "TechPulse",
    description: "Noticias de IA, programación, arquitectura y despliegue",
    siteName: "TechPulse",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "TechPulse",
    description: "Noticias de tecnología — IA, programación, arquitectura, despliegue",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
