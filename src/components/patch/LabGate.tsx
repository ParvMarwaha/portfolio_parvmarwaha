"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getLenis } from "@/utils/lenis";
import { openPortal } from "./portal";

/**
 * Any link to the Lab, anywhere on the site, goes through the portal: it opens where you clicked, the page changes
 * behind it, and it opens again onto the Lab. Back and forward, and anyone who asks for less motion, skip it.
 */
export default function LabGate() {
  const router = useRouter();
  const pathname = usePathname();
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    let busy = false;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.getAttribute("href") !== "/lab" || window.location.pathname === "/lab") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (busy) return e.preventDefault();
      // A keyboard click has no place of its own: open from the middle.
      const portal = openPortal(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
      if (!portal) return;
      e.preventDefault();
      busy = true;
      (window as { __portal?: boolean }).__portal = true;
      getLenis()?.stop();
      void (async () => {
        await portal.cover();
        const there = new Promise<void>((r) => (arrived.current = r));
        router.push("/lab");
        // A page that has to be built first (in development) can take a few seconds.
        await Promise.race([there, new Promise((r) => setTimeout(r, 10000))]);
        await new Promise((r) => setTimeout(r, 250));
        window.scrollTo(0, 0);
        (window as { __portal?: boolean }).__portal = false;
        window.dispatchEvent(new Event("pm:lab-open"));
        await portal.reveal();
        portal.close();
        getLenis()?.start();
        busy = false;
      })();
    };
    // Capture phase, so this is decided before the link acts on the click.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
