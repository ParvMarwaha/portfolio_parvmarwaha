"use client";

import Link from "next/link";
import { useRef } from "react";

/**
 * The site's one call-to-action: a boxed label with a square for its arrow, one size everywhere. It leans towards the
 * pointer, a comic burst opens behind it, the words flip over and the arrow swings round.
 *
 * `plain` is the quieter colouring for a second choice; `dark` is for when it sits on a black or blue ground.
 */
type Props = {
  children: string;
  href?: string;
  onClick?: () => void;
  download?: string;
  plain?: boolean;
  dark?: boolean;
  icon?: "↗" | "↓" | "→" | "←" | "↻";
  className?: string;
};

export default function Cta({ children, href, onClick, download, plain, dark, icon, className = "" }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.09}px ${(e.clientY - r.top - r.height / 2) * 0.14}px`;
  };
  const leave = () => ref.current && (ref.current.style.translate = "0px 0px");

  const edge = dark ? "border-white" : "border-ink";
  const shadow = dark
    ? "shadow-[4px_4px_0_#fff] group-hover:shadow-[7px_7px_0_#fff] group-active:shadow-[1px_1px_0_#fff]"
    : "shadow-[4px_4px_0_var(--ink)] group-hover:shadow-[7px_7px_0_var(--ink)] group-active:shadow-[1px_1px_0_var(--ink)]";
  const face = plain ? "bg-paper text-ink" : "bg-cobalt text-white";
  const roll = "transition-[translate] duration-[450ms] ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-full";

  const inner = (
    <span ref={ref} className="relative inline-flex transition-[translate] duration-500 ease-out">
      <span aria-hidden className="cta-burst absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 scale-0 bg-butter transition-[scale] duration-500 ease-[cubic-bezier(0.2,1.15,0.4,1)] group-hover:scale-90 group-focus-visible:scale-90" />
      <span className={`relative flex h-11 items-stretch whitespace-nowrap border-2 transition-[box-shadow,background-color,color] duration-300 group-hover:bg-vermilion group-hover:text-white ${edge} ${face} ${shadow}`}>
        <span className="relative block h-10 overflow-hidden px-4 text-[0.8125rem] font-bold uppercase leading-10 tracking-tight">
          <span className={`block ${roll}`}>{children}</span>
          <span aria-hidden className={`absolute inset-x-0 top-full block px-4 ${roll}`}>
            {children}
          </span>
        </span>
        <span aria-hidden className={`flex w-10 items-center justify-center border-l-2 bg-butter text-[1rem] text-[#0C0C0C] ${edge}`}>
          <span className="transition-[rotate] duration-500 group-hover:rotate-45">{icon ?? (download ? "↓" : "↗")}</span>
        </span>
      </span>
    </span>
  );
  const shared = { className: `group relative inline-block text-left ${className}`, onPointerMove: move, onPointerLeave: leave };

  if (!href)
    return (
      <button type="button" onClick={onClick} {...shared}>
        {inner}
      </button>
    );
  // Pages of this site go through the router; everything else is an ordinary link.
  if (href.startsWith("/") && !download && !href.endsWith(".pdf"))
    return (
      <Link href={href} onClick={onClick} {...shared}>
        {inner}
      </Link>
    );
  const away = download ? { download } : /^(mailto|tel|data|blob):/.test(href) ? {} : { target: "_blank", rel: "noopener noreferrer" };
  return (
    <a href={href} onClick={onClick} {...shared} {...away}>
      {inner}
    </a>
  );
}
