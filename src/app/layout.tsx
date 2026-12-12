import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";

import SiteChrome from "@/components/SiteChrome";
import SmoothScroll from "@/components/SmoothScroll";
import CustomCursor from "@/components/CustomCursor";
import Preloader from "@/components/Preloader";
import TopBar from "@/components/TopBar";
import Confetti from "@/components/Confetti";
import { site } from "@/content/site";
import { THEME_KEY, modeScript, themeCss } from "@/content/themes";
import PageTransition from "@/components/PageTransition";
import FaviconAnimator from "@/components/FaviconAnimator";
import FpsMeter from "@/components/FpsMeter";

// Variable font: the weight axis runs 100 to 900, which the cover headline plays with.
const grotesk = localFont({
  src: "../../public/fonts/OverusedGrotesk-VF.woff2",
  variable: "--font-grotesk",
  weight: "100 900",
  display: "swap",
});

// Used for one emphasised word at a time, never for body copy.
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: site.title, template: `%s — ${site.name}` },
  description: site.description,
  openGraph: { title: site.title, description: site.description, type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#2D3BFF",
};

// Runs before first paint so returning visitors never see the intro curtain flash.
// Every visit opens in Cobalt, however the last one ended: an old saved palette is cleared, never restored.
// It also sets light or dark (the saved choice, else the device) so a dark visit never flashes white.
const introScript = `try{if(sessionStorage.getItem('pm-intro')==='1')document.documentElement.dataset.intro='done'}catch(e){}try{localStorage.removeItem('${THEME_KEY}')}catch(e){}${modeScript}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${grotesk.variable} ${instrument.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss() }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip font-sans bg-paper text-ink tracking-tight" suppressHydrationWarning>
        <SiteChrome admin={children}>
          <SmoothScroll>
            <Preloader />
            <CustomCursor />
            <FpsMeter />
            <TopBar />
            <PageTransition />
            <FaviconAnimator />
            <Confetti />
            {children}
          </SmoothScroll>
        </SiteChrome>
      </body>
    </html>
  );
}
