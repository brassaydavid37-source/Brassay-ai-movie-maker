import type { Metadata, Viewport } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import PwaRegister from "@/app/components/pwa-register";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#020617",
};

export const metadata: Metadata = {
  applicationName: "BRASSAY AI MOVIE MAKER",
  title: "BRASSAY AI MOVIE MAKER | BRASSAY STUDIOS",
  description: "Create, organize and edit movie projects with the Android-first BRASSAY production workspace.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BRASSAY",
  },
  icons: {
    icon: "/brassay-icon.svg",
    apple: "/brassay-icon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
