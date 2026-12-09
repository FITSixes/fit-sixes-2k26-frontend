import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AuthProvider } from "@/lib/auth";
import { UrgentAnnouncementPopup } from "@/components/UrgentAnnouncementPopup";
import "./globals.css";

const barlow = localFont({
  src: [
    { path: "./fonts/barlow-400.woff2", weight: "400" },
    { path: "./fonts/barlow-500.woff2", weight: "500" },
    { path: "./fonts/barlow-600.woff2", weight: "600" },
    { path: "./fonts/barlow-700.woff2", weight: "700" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

const bigShoulders = localFont({
  src: "./fonts/big-shoulders-display.woff2",
  weight: "700 900",
  variable: "--font-big-shoulders",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FIT Sixes 2K26",
  description:
    "The annual six-a-side cricket tournament of the Faculty of Information Technology, University of Moratuwa.",
  icons: { icon: "/images/fit-sixes-mark.webp" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#04162e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${bigShoulders.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
        <UrgentAnnouncementPopup />
      </body>
    </html>
  );
}
