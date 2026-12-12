"use client";

/** A visual editor that reads and writes Markdown. */
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote } from "lucide-react";
import { useState } from "react";
import { HREF_PATTERN } from "@/lib/content/schema";
import { useAdmin } from "./AdminProvider";
import { LibraryButton, UploadButton } from "./ImageInput";
import { buttonClass, inputClass } from "./ui";

function extensions(preview: (src: string) => string) {
  return [
    StarterKit.configure({ underline: false, heading: { levels: [2, 3] }, link: { openOnClick: false } }),
    // Show not-yet-published images while keeping their real address in the text.
    Image.extend({
      addNodeView() {
        return ({ node }) => {
          const dom = document.createElement("img");
          dom.src = preview(node.attrs.src);
          dom.alt = node.attrs.alt ?? "";
          return { dom };
        };
      },
    }),
    Markdown,
  ];
}

export function RichText({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { preview } = useAdmin();
  const editor = useEditor({
    extensions: extensions(preview),
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: { attributes: { class: "prose-article min-h-72 p-4 outline-none", "aria-label": "Article text", role: "textbox" } },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });
  if (!editor) return <div className="mt-1.5 min-h-72 rounded-2xl border border-black/10 bg-white" />;
  return (
    <div className="mt-1.5 rounded-2xl border border-black/10 bg-white focus-within:border-black/40">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linkDraft, setLinkDraft] = useState<string | null>(null);
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
    }),
  });
  const chain = () => editor.chain().focus();
  const tools: [string, typeof Bold, boolean, () => void][] = [
    ["Bold", Bold, active.bold, () => chain().toggleBold().run()],
    ["Italic", Italic, active.italic, () => chain().toggleItalic().run()],
    ["Heading", Heading2, active.h2, () => chain().toggleHeading({ level: 2 }).run()],
    ["Subheading", Heading3, active.h3, () => chain().toggleHeading({ level: 3 }).run()],
    ["Bulleted list", List, active.bullets, () => chain().toggleBulletList().run()],
    ["Numbered list", ListOrdered, active.numbers, () => chain().toggleOrderedList().run()],
    ["Quote", Quote, active.quote, () => chain().toggleBlockquote().run()],
    ["Link", Link2, active.link, () => setLinkDraft(editor.getAttributes("link").href ?? "")],
  ];

  function applyLink() {
    const href = linkDraft?.trim() ?? "";
    if (!href) chain().unsetLink().run();
    else if (HREF_PATTERN.test(href)) chain().extendMarkRange("link").setLink({ href }).run();
    else return;
    setLinkDraft(null);
  }

  return (
    <div className="sticky top-0 z-10 rounded-t-2xl border-b border-black/10 bg-white p-2">
      <div className="flex flex-wrap items-center gap-1">
        {tools.map(([label, Icon, on, run]) => (
          <button key={label} type="button" aria-label={label} title={label} aria-pressed={on} className={`inline-flex size-9 items-center justify-center rounded-full ${on ? "bg-night text-white" : "hover:bg-black/5"}`} onClick={run}>
            <Icon className="size-4" />
          </button>
        ))}
        <UploadButton label="Add image" onUploaded={([src]) => chain().setImage({ src }).run()} />
        <LibraryButton onPick={([src]) => chain().setImage({ src }).run()} />
      </div>
      {linkDraft !== null && (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="min-w-56 flex-1 text-xs font-medium text-black/60">
            Select some text, then paste the address here (empty removes the link)
            <input
              className={inputClass}
              value={linkDraft}
              placeholder="https://… or /contact"
              onChange={(e) => setLinkDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyLink();
                }
              }}
            />
          </label>
          <button type="button" className={buttonClass} onClick={applyLink}>Apply</button>
          <button type="button" className={buttonClass} onClick={() => setLinkDraft(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
