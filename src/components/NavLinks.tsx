"use client";

import Link from "next/link";
import { getLenis, rem } from "@/utils/lenis";

export const LINKS = [
  { label: "Home", href: "/", active: (p: string) => p === "/" },
  { label: "Work", href: "/#work", active: (p: string) => p.startsWith("/work") },
  { label: "Lab", href: "/lab", active: (p: string) => p === "/lab" },
  { label: "About", href: "/about", active: (p: string) => p === "/about" },
  { label: "Contact", href: "/contact", active: (p: string) => p === "/contact" },
  { label: "Off hours", href: "/play", active: (p: string) => p === "/play" },
];

/** The main navigation: plain words, the current page in full ink. */
export default function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav className="flex gap-5 whitespace-nowrap lg:gap-7" aria-label="Primary">
      {LINKS.filter((l) => l.href !== "/").map((l) => (
        <Link
          key={l.href}
          href={l.href}
          onClick={(e) => {
            // Already on the home page: glide to the work section instead of jumping.
            if (l.href === "/#work" && pathname === "/") {
              e.preventDefault();
              const el = document.getElementById("work");
              if (el) getLenis()?.scrollTo(el, { offset: -rem(72), duration: 1.2 });
            }
          }}
          className={`text-[0.875rem] transition-colors hover:text-ink ${l.active(pathname) ? "font-medium text-ink underline decoration-vermilion decoration-2 underline-offset-8" : "text-mute"}`}
          aria-current={l.active(pathname) ? "page" : undefined}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
