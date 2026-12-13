"use client";

import { useEffect } from "react";
import { isCoarse } from "@/utils/device";

/** The star's colours, one after another: butter, vermilion, white. */
const COLOURS = ["#FFD84D", "#DA1F2C", "#FFFFFF"];

/**
 * The tab icon's star changes colour on a blue disc. src/app/icon.svg is the same picture, shown first and by
 * anything that cannot animate; it stays still for visitors who prefer reduced motion.
 */
export default function FaviconBlink() {
  useEffect(() => {
    // Phones have no tab strip to show it in.
    if (isCoarse() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // The three pictures never change, so each is drawn once.
    const frames = COLOURS.map((colour) => {
      ctx.clearRect(0, 0, 64, 64);
      ctx.fillStyle = "#1537E0";
      ctx.beginPath();
      ctx.arc(32, 32, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 ? 15 : 25;
        ctx.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a));
      }
      ctx.fill();
      return canvas.toDataURL("image/png");
    });

    let at = 0;
    const show = () => {
      const url = frames[at++ % frames.length];
      document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach((l) => {
        l.type = "image/png";
        l.removeAttribute("sizes");
        l.href = url;
      });
    };
    show();
    const id = window.setInterval(show, 800);
    return () => window.clearInterval(id);
  }, []);

  return null;
}
