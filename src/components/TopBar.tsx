"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Cta from "@/components/ui/Cta";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { site as liveSite } from "@/content/site";
import type { ContentProps } from "@/content/projects";
import { getLenis } from "@/utils/lenis";
import ModeToggle, { ModeRow } from "@/components/ModeToggle";
import NavLinks, { LINKS as links } from "@/components/NavLinks";

/**
 * One quiet bar: name, navigation, light / dark.
 * `preview`: the page the admin's preview is showing.
 */
export default function TopBar({ site = liveSite, preview }: { preview?: string } & Pick<ContentProps, "site">) {
  const route = usePathname();
  const pathname = preview ?? route;
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (open) getLenis()?.stop();
    else getLenis()?.start();
    return () => getLenis()?.start();
  }, [open]);

  // The Lab is full screen and carries its own way back.
  if (pathname === "/lab" || pathname.startsWith("/lab/")) return null;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[60] border-b border-line bg-paper text-ink">
        <div className="flex h-16 items-center justify-between gap-6 px-4 md:px-6">
          <Link href="/" className="self-stretch bg-cobalt px-4 text-[0.9375rem] font-semibold tracking-tight text-white flex items-center -ml-4 md:-ml-6">
            {site.name}
          </Link>
          <div className="flex items-center gap-4 lg:gap-7">
            <div className="hidden md:block">
              <NavLinks pathname={pathname} />
            </div>
            <ModeToggle />
            <span className="hidden sm:block">
              <Cta href="/contact">Hire me</Cta>
            </span>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="text-[0.875rem] font-medium md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ clipPath: "circle(0px at calc(100% - 40px) 32px)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 40px) 32px)" }}
            exit={{ clipPath: "circle(0px at calc(100% - 40px) 32px)" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="on-primary fixed inset-0 z-[55] md:hidden flex flex-col justify-between bg-cobalt px-6 pb-8 pt-28 text-paper"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {links.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
                >
                  <Link href={l.href} className="block text-4xl font-medium tracking-tighter">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <ModeRow />
              </div>
            <div className="label flex flex-col gap-2 opacity-80">
              <a href={`mailto:${site.email}`}>{site.email}</a>
              <span>2026 © {site.name}</span>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
