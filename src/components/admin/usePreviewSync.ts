"use client";

/**
 * Keeps a preview page current and on the part being edited. Shared by every
 * site; the site's own PreviewSite only has to load and draw the content.
 */
import { useCallback, useEffect, useRef } from "react";
import { draftChannel } from "@/lib/admin/draft-channel";

/** What is being edited: the words in the field, and the item they belong to. */
export type Look = { text: string; item?: string; flash?: boolean };

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Brings the words being edited into view, so a change is never made off screen.
 * Pages need no markup for this. Where an item's words are not on the page, mark
 * its card with data-preview-item="<slug>" and it is shown instead.
 */
function reveal({ text, item, flash }: Look) {
  const card = item ? document.querySelector<HTMLElement>(`[data-preview-item="${CSS.escape(item)}"]`) : null;
  const root = card ?? document.querySelector<HTMLElement>(".site-preview main");
  const words = squash(text).toLowerCase();
  const found = words.length > 1 && root
    ? [...root.querySelectorAll<HTMLElement>("*")]
        .filter((el) => el.getClientRects().length && squash(el.textContent ?? "").toLowerCase().includes(words))
        .sort((a, b) => a.textContent!.length - b.textContent!.length)[0]
    : undefined;
  const target = found ?? card;
  if (!target) return;
  const box = target.getBoundingClientRect();
  if (box.top < 80 || box.bottom > window.innerHeight - 20) target.scrollIntoView({ block: "center", behavior: "smooth" });
  if (flash) {
    target.animate(
      [{ outline: "3px solid #ffb800", outlineOffset: "6px" }, { outline: "3px solid transparent", outlineOffset: "6px" }],
      { duration: 1600, easing: "ease-in" },
    );
  }
}

type Options = {
  projectName: string;
  embed?: boolean;
  /** `full` also fetches the published files again. */
  refresh: (full?: boolean) => Promise<void>;
  /** The content now on screen; null until first drawn. */
  loaded: unknown;
};

export function usePreviewSync({ projectName, embed, refresh, loaded }: Options) {
  const look = useRef<Look | null>(null);
  const ready = !!loaded;

  const onMessage = useCallback(
    (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "cms:draft") void refresh(!!event.data.full);
      if (event.data?.type === "cms:look") {
        look.current = event.data.look;
        if (event.data.look.flash) reveal(event.data.look);
      }
    },
    [refresh],
  );

  useEffect(() => {
    void refresh();
    window.addEventListener("message", onMessage);
    if (embed) return () => window.removeEventListener("message", onMessage);

    // In its own tab: follow typing over the channel, and catch up on returning.
    const onFocus = () => void refresh();
    const channel = draftChannel(projectName);
    let timer: ReturnType<typeof setTimeout>;
    channel.onmessage = ({ data }) => {
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(!!data.published), 200);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(timer);
      channel.close();
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("message", onMessage);
    };
  }, [refresh, onMessage, embed, projectName]);

  // Ask the editor what is being worked on once the page is drawn...
  useEffect(() => {
    if (ready && embed) window.parent.postMessage({ type: "cms:ready" }, window.location.origin);
  }, [ready, embed]);
  // ...and keep it in view while it changes.
  useEffect(() => {
    if (loaded && look.current) reveal({ ...look.current, flash: false });
  }, [loaded]);
}
