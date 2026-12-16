import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps other websites from showing this one (and its /admin) inside a frame. The demo apps are on the same site.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  // Lets a phone on the same Wi-Fi open the dev server (http://<this Mac's IP>:3000) with live reload.
  allowedDevOrigins: ["192.168.0.12", "192.168.0.10", "127.0.0.1", "*.local"],
  // The Varnmala app (an Expo web build in public/varnmala-app) routes on its own: any path inside it that is not a
  // real file gets the app's page, and the app shows the right screen.
  async rewrites() {
    return [
      { source: "/varnmala-app", destination: "/varnmala-app/index.html" },
      { source: "/varnmala-app/:path*", destination: "/varnmala-app/index.html" },
      // Noto (a Vite build in public/noto-app) is a single page.
      { source: "/noto-app", destination: "/noto-app/index.html" },
    ];
  },
  async redirects() {
    // The Lab used to be called Canvas.
    return [
      { source: "/canvas", destination: "/lab", permanent: false },
      // The old experiment pages are gone; links to them land in the Lab.
      { source: "/lab/:old(claw|stickers|vending)", destination: "/lab", permanent: false },
    ];
  },
};

export default nextConfig;
