import { Outfit } from "next/font/google";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-admin" });

/** The dashboard's own look. The preview is left outside it, so it matches the real website. */
export function AdminTheme({ children }: { children: React.ReactNode }) {
  return <div className={`${outfit.variable} cms min-h-screen bg-canvas text-night`}>{children}</div>;
}
