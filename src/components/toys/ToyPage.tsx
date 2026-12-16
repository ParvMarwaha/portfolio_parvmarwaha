"use client";

import Link from "next/link";
import { useState } from "react";
import ToyCanvas from "./ToyCanvas";
import { TOYS, type ToyId } from "./list";

const chip = "shrink-0 rounded-full border border-white/20 bg-[#101014]/85 px-5 py-2.5 text-[0.8125rem] font-medium text-white backdrop-blur transition-colors hover:border-white";

/** One toy, full screen, with the others a click away. */
export default function ToyPage({ id }: { id: ToyId }) {
  const toy = TOYS.find((t) => t.id === id)!;
  const next = TOYS[(TOYS.indexOf(toy) + 1) % TOYS.length];
  const [word, setWord] = useState("PARV");
  const [cut, setCut] = useState(false);
  const [reset, setReset] = useState(0);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#08080c] text-white select-none">
      <ToyCanvas id={id} word={word} cut={cut} reset={reset} />

      <nav aria-label="Site" className="absolute left-5 top-5 flex gap-3 max-sm:left-3 max-sm:top-3 max-sm:gap-2">
        <Link href="/lab/experiments" className="rounded-full bg-white px-5 py-2.5 text-[0.8125rem] font-semibold text-black">
          ← All experiments
        </Link>
        <Link href="/" className={chip}>
          Back to site
        </Link>
      </nav>

      <div className="pointer-events-none absolute left-5 top-[5.25rem] max-w-[80vw] max-sm:left-3 max-sm:top-[4.25rem] [text-shadow:0_1px_8px_#000]">
        <h1 className="text-[1.5rem] font-medium tracking-tight">{toy.title}</h1>
        <p className="mt-0.5 text-[0.8125rem] text-white/75">{toy.hint}</p>
      </div>

      <div className="absolute right-5 top-5 flex gap-3 max-sm:right-3 max-sm:top-auto max-sm:bottom-[5rem]">
        {id === "swarm" && <input value={word} maxLength={14} aria-label="Your word" onChange={(e) => setWord(e.target.value.toUpperCase())} className={`${chip} w-40 select-text`} />}
        {id === "fabric" && (
          <button type="button" aria-pressed={cut} onClick={() => setCut(!cut)} className={`${chip} ${cut ? "!border-[#ff5a4f] !text-[#ff5a4f]" : ""}`}>
            {cut ? "Cutting" : "Cut"}
          </button>
        )}
        <button type="button" onClick={() => setReset((r) => r + 1)} className={chip}>
          Reset
        </button>
      </div>

      <nav aria-label="Other experiments" className="absolute inset-x-5 bottom-5 flex justify-center max-sm:inset-x-3 max-sm:bottom-3">
        <div className="flex max-w-full gap-2 overflow-x-auto rounded-full border border-white/15 bg-[#101014]/85 p-2 backdrop-blur">
          {TOYS.map((t) => (
            <Link key={t.id} href={`/lab/experiments/${t.id}`} aria-current={t.id === id ? "page" : undefined} className={`shrink-0 rounded-full px-5 py-2 text-[0.8125rem] font-medium ${t.id === id ? "bg-white text-black" : "text-white/75 hover:text-white"}`}>
              {t.title}
            </Link>
          ))}
          <Link href="/lab" className="shrink-0 rounded-full px-5 py-2 text-[0.8125rem] font-medium text-white/75 hover:text-white">
            Visual maker
          </Link>
          <Link href={`/lab/experiments/${next.id}`} className="shrink-0 rounded-full bg-[#ffd866] px-3.5 py-1.5 text-[0.8125rem] font-semibold text-black">
            Next →
          </Link>
        </div>
      </nav>
    </main>
  );
}
