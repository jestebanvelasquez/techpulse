import type { Metadata } from "next";
import { Newsreader, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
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
    <html
      lang="es"
      className={`${newsreader.variable} ${plexSans.variable} ${plexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <div className="flex flex-1 flex-col">{children}</div>
          <footer className="border-t border-stone-200 dark:border-stone-800">
            <div className="mx-auto flex max-w-[860px] items-center justify-between px-4 py-7 text-xs text-stone-400 dark:text-stone-600 sm:px-6">
              <span>
                &copy; TechPulse &mdash; AI, programming, architecture &amp; deployment news
              </span>
              <span>RSS &middot; 14 fuentes activas</span>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
