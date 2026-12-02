import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { Toaster } from "@/components/ui/sonner";
import { siteConfig } from "@/config/site";
import { getSiteUrl } from "@/lib/supabase/env";
import "./globals.css";

/**
 * Brand typefaces (sources in public/fonts, subset to Latin and converted to WOFF2).
 * HAL Matex: headings and body. Book is the lighter cut, Regular the heavier.
 * Proto Mono: caps-only monospace for labels, numbers and small tags.
 */
const halMatex = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [
    { path: "../../public/fonts/HALMatex-Book.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/HALMatex-Regular.woff2", weight: "500", style: "normal" },
  ],
  fallback: ["ui-sans-serif", "system-ui", "Helvetica Neue", "Arial", "sans-serif"],
});

const protoMono = localFont({
  variable: "--font-proto-mono",
  display: "swap",
  src: [{ path: "../../public/fonts/ProtoMono-Medium.woff2", weight: "500", style: "normal" }],
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

const siteUrl = getSiteUrl();
const defaultTitle = `${siteConfig.name} · ${siteConfig.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: siteConfig.keywords,
  authors: [{ name: siteConfig.name, url: siteUrl }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: "legal",
  openGraph: {
    type: "website",
    url: "/",
    siteName: siteConfig.name,
    title: defaultTitle,
    description: siteConfig.description,
    locale: siteConfig.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { title: siteConfig.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${halMatex.variable} ${protoMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        {children}
        <Toaster theme="light" richColors position="top-center" />
      </body>
    </html>
  );
}
