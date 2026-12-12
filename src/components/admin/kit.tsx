"use client";

/** Small building blocks used across the dashboard. */
import { AlertTriangle } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { buttonClass, primaryClass } from "./ui";

export function PageHeader({ title, hint, back, children }: { title: React.ReactNode; hint?: React.ReactNode; back?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
          {hint && <p className="mt-1 text-sm text-black/55">{hint}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

const tones = {
  live: "bg-emerald-100 text-emerald-800",
  new: "bg-lime-pop text-night",
  edited: "bg-amber-100 text-amber-900",
  hidden: "bg-black/10 text-black/60",
  alert: "bg-red-100 text-red-800",
};

export function Pill({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-3xl bg-white px-6 py-14 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-canvas">{icon}</span>
      <p className="mt-4 font-medium">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-black/55">{children}</p>}
    </div>
  );
}

type Question = { title: string; body?: string; action: string };
type Ask = (question: Question) => Promise<boolean>;
const ConfirmContext = createContext<Ask>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

/** A clear "are you sure?" box, instead of the browser's own. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [question, setQuestion] = useState<Question | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<(value: boolean) => void>(() => {});

  const ask = useCallback<Ask>(
    (next) =>
      new Promise((resolve) => {
        answer.current = resolve;
        setQuestion(next);
      }),
    [],
  );
  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);

  const close = (value: boolean) => {
    dialog.current?.close();
    setQuestion(null);
    answer.current(value);
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); close(false); }} className="m-auto w-[min(26rem,92vw)] rounded-3xl p-6 backdrop:bg-black/40">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-100"><AlertTriangle className="size-5" /></span>
        <h2 className="mt-4 text-xl font-medium">{question?.title}</h2>
        {question?.body && <p className="mt-1 text-sm text-black/60">{question.body}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className={buttonClass} onClick={() => close(false)}>Cancel</button>
          <button type="button" className={primaryClass} onClick={() => close(true)}>{question?.action}</button>
        </div>
      </dialog>
    </ConfirmContext.Provider>
  );
}
