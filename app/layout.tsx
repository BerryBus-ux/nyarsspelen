import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nyårsspelen",
  description: "Datingshow, Het moordspel och Sjoelen – slumpa kort direkt i telefonen.",
  appleWebApp: { capable: true, title: "Nyårsspelen", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#111b36",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body className="antialiased">{children}</body>
    </html>
  );
}
