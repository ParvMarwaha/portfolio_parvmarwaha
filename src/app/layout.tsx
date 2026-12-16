import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Instrument_Serif } from "next/font/google";
import "./globals.css";

import SiteChrome from "@/components/SiteChrome";
import SmoothScroll from "@/components/SmoothScroll";
import TopBar from "@/components/TopBar";
import LabGate from "@/components/patch/LabGate";
import Confetti from "@/components/Confetti";
import { site } from "@/content/site";
import { THEME_KEY, modeScript, themeCss } from "@/content/themes";
import FpsMeter from "@/components/FpsMeter";
import FaviconBlink from "@/components/FaviconBlink";

// Variable font: the weight axis runs 100 to 900, which the cover headline plays with.
const grotesk = localFont({
  src: "../../public/fonts/OverusedGrotesk-VF.woff2",
  variable: "--font-grotesk",
  weight: "100 900",
  display: "swap",
});

// Used for one emphasised word or a small serif heading, never for body copy.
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
  themeColor: "#F4F1EA",
};

// Runs before first paint. There is no intro curtain, so pages that wait for one are told it is already over.
// Every visit opens in Cobalt, however the last one ended: an old saved palette is cleared, never restored.
// It also sets light or dark (the saved choice, else the device) so a dark visit never flashes white.
// The opening plays once per visit (and again with ?intro in the address). Decided before anything is painted.
const introScript = `(function(){var d=false;try{d=sessionStorage.getItem("pm-intro")==="1"}catch(e){}var q=/[?&]intro\\b/.test(location.search);d=!q&&(d||window.matchMedia("(prefers-reduced-motion: reduce)").matches||location.pathname!=="/");window.__introDone=d;if(d)document.documentElement.setAttribute("data-intro","done")})();try{localStorage.removeItem('${THEME_KEY}')}catch(e){}${modeScript}`;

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
            <FpsMeter />
            <TopBar />
            <LabGate />
            <FaviconBlink />
            <Confetti />
            {children}
          </SmoothScroll>
        </SiteChrome>
      </body>
    </html>
  );
}
