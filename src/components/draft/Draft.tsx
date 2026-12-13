/* The drawing-board pieces the site is built from: selection boxes with square handles, guide lines, the running
   band of small print, and the circle-and-crosshair construction. */

const CORNERS = ["-left-1 -top-1", "-right-1 -top-1", "-left-1 -bottom-1", "-right-1 -bottom-1"];

/** Four square handles for the corners of a positioned box. */
export function Handles({ className = "bg-white border-ink/30" }: { className?: string }) {
  return (
    <>
      {CORNERS.map((c) => (
        <span key={c} aria-hidden className={`pointer-events-none absolute z-10 h-2 w-2 border ${c} ${className}`} />
      ))}
    </>
  );
}

/** A band of small print that runs sideways for ever. */
export function Ticker({ items, className = "" }: { items: string[]; className?: string }) {
  // The band slides by exactly half its length and starts over, so each half has to be wider than any screen.
  const times = Math.max(1, Math.ceil(520 / Math.max(1, items.join("").length + items.length * 5)));
  const long = Array.from({ length: times }, () => items).flat();
  const run = (hidden: boolean) => (
    <span className="flex shrink-0" aria-hidden={hidden || undefined}>
      {long.map((t, i) => (
        <span key={i} className="px-[2.5ch]">{t}</span>
      ))}
    </span>
  );
  return (
    <div className={`overflow-hidden whitespace-nowrap text-[0.9375rem] uppercase leading-none ${className}`}>
      {/* The same speed however much is on the band. */}
      <div className="ticker flex w-max" style={{ animationDuration: `${Math.round((long.join("").length + long.length * 5) * 0.32)}s` }}>
        {run(false)}
        {run(true)}
      </div>
    </div>
  );
}

/** A circle set out on a crosshair, with a square node wherever the lines meet. */
export function Construction({ className = "" }: { className?: string }) {
  const nodes = [[500, 20], [500, 980], [20, 500], [980, 500], [500, 500]];
  return (
    <svg viewBox="0 0 1000 1000" className={className} fill="none" stroke="currentColor" aria-hidden>
      <g vectorEffect="non-scaling-stroke">
        <circle cx="500" cy="500" r="480" />
        <circle cx="500" cy="500" r="300" strokeDasharray="4 8" />
        <path d="M-2000 500H3000M500 -500V1500" />
      </g>
      {nodes.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 6} y={y - 6} width="12" height="12" fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}
