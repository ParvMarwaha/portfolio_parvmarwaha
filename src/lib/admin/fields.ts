/** Describes the admin forms: labels and helper text. Only things that really show on the website are listed. */
import { PROJECT_TYPES, STORY_SLUGS, VARNMALA_GALLERY } from "@/lib/content/schema";

export type Field = { name: string; label: string; help?: string } & (
  | { kind: "text" | "textarea" | "number" | "lines" | "image" | "images" | "checkbox" | "color" }
  /** Single pictures inside a list that must keep its length and order. */
  | { kind: "slots"; slots: { index: number; label: string }[] }
  | { kind: "select" | "checks"; options: readonly string[] }
  | { kind: "group"; fields: Field[] }
  | { kind: "list"; fields: Field[]; itemName: string; titleKey: string; create: () => Record<string, unknown> }
);

export const newId = () => Math.random().toString(36).slice(2, 10);

/** The "Text & contact" screen, card by card. */
export const siteGroups: { id: string; title: string; note: string; fields: Field[] }[] = [
  {
    id: "home",
    title: "Home page",
    note: "The blue cover and the sentence under it.",
    fields: [
      { kind: "text", name: "coverLine", label: "Line on the cover", help: "The first word is set in the italic serif." },
      {
        kind: "textarea",
        name: "intro",
        label: "Introduction",
        help: "Keep the words interfaces, identities and experiences: visitors click them to filter your work. “designer” is set in the italic serif.",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    note: "Shown on the contact page, About and in the footer.",
    fields: [
      { kind: "text", name: "email", label: "Email" },
      { kind: "text", name: "phone", label: "Phone", help: "With the country code, like +91 98765 43210. Tapping it on a phone calls this number." },
      { kind: "text", name: "availability", label: "Availability", help: "Shown on the cover, the home page, About, Contact and in the footer." },
      {
        kind: "list",
        name: "socials",
        label: "Social links",
        itemName: "link",
        titleKey: "label",
        fields: [
          { kind: "text", name: "label", label: "Name" },
          { kind: "text", name: "href", label: "Address", help: "Paste the full https:// address." },
        ],
        create: () => ({ label: "", href: "" }),
      },
    ],
  },
  {
    id: "about",
    title: "About page",
    note: "",
    fields: [
      {
        kind: "group",
        name: "about",
        label: "About",
        fields: [
          { kind: "textarea", name: "lead", label: "Opening line" },
          { kind: "lines", name: "paragraphs", label: "Paragraphs", help: "Each new line is a new paragraph." },
          {
            kind: "group",
            name: "disciplines",
            label: "What I do",
            fields: [
              { kind: "textarea", name: "UI/UX", label: "What I do: UI/UX design" },
              { kind: "textarea", name: "Branding", label: "What I do: brand identity" },
              { kind: "textarea", name: "Motion", label: "What I do: motion graphics" },
              { kind: "textarea", name: "Illustration", label: "What I do: illustration", help: "Appears only once you have an illustration project." },
            ],
          },
        ],
      },
      { kind: "lines", name: "tools", label: "Toolkit", help: "One per line. Also listed on the home page." },
      { kind: "group", name: "aiNote", label: "Note about AI", fields: [{ kind: "textarea", name: "short", label: "Note about AI" }] },
    ],
  },
  {
    id: "search",
    title: "Search and sharing",
    note: "What Google and link previews show.",
    fields: [
      { kind: "text", name: "title", label: "Browser and search title", help: "About 60 characters works best." },
      { kind: "textarea", name: "description", label: "Search description", help: "One or two sentences." },
    ],
  },
];
export const siteFields = siteGroups.flatMap((group) => group.fields);

/** Shown in the narrow right-hand column of a project. */
export const SIDE_FIELDS = ["image", "type", "also", "year", "published", "accent", "hidden"];

export const isStory = (slug: string) => STORY_SLUGS.includes(slug);

/** The form for one project. A hand-built case study only lists what it actually uses. */
export function projectFields(slug: string): Field[] {
  const story = isStory(slug);
  const fields: (Field | false)[] = [
    { kind: "text", name: "title", label: "Project name" },
    { kind: "text", name: "kind", label: "What it is", help: "Optional. Shown after the name, e.g. brand identity." },
    { kind: "textarea", name: "summary", label: "Summary", help: story ? "One or two sentences, shown on the project’s card and in search results." : "One or two sentences, shown on the project’s card and at the top of its page." },
    { kind: "lines", name: "tools", label: "Tools", help: story ? "One per line. Shown on the project’s card; the case study has its own line in the code." : "One per line." },
    !story && { kind: "lines", name: "fields", label: "Fields", help: "One per line, e.g. Logo Design." },
    !story && { kind: "images", name: "gallery", label: "Gallery", help: "Add as many as you like, then drag to reorder." },
    slug === "varnmala" && {
      kind: "slots",
      name: "gallery",
      label: "Pictures in the case study",
      slots: [
        { index: VARNMALA_GALLERY.wireframes, label: "Wireframes" },
        { index: VARNMALA_GALLERY.screens, label: "App screens" },
      ],
    },
    !story && { kind: "text", name: "behance", label: "Behance link", help: "With a link, clicking the project opens Behance in a new tab." },
    !story && { kind: "checkbox", name: "page", label: "Open its page on this website instead", help: "The page then links to Behance." },
    (!story || slug === "varnmala") && { kind: "text", name: "vimeo", label: "Vimeo film", help: "Optional. Only the number at the end of the Vimeo address." },
    (!story || slug === "roots-foundation") && { kind: "text", name: "prototype", label: "Figma prototype link", help: "Optional. From Figma: Share prototype, then copy the link." },
    { kind: "image", name: "image", label: "Cover picture", help: "Shown on the home page and at the top of the project. Wide pictures (16:9) work best." },
    { kind: "select", name: "type", label: "Type", options: PROJECT_TYPES },
    { kind: "checks", name: "also", label: "Also counts as", help: "Extra filters it should appear under.", options: PROJECT_TYPES },
    { kind: "number", name: "year", label: "Year" },
    !story && { kind: "text", name: "published", label: "Published", help: "e.g. July 2025" },
    { kind: "color", name: "accent", label: "Accent colour", help: "Pick one from the cover. Used in the Lab’s small details." },
    !story && { kind: "checkbox", name: "hidden", label: "Hide from the website", help: "Keep working on it without showing it." },
  ];
  return fields.filter((f): f is Field => !!f);
}

export const createProject = (title: string, slug: string): Record<string, unknown> => ({
  slug,
  accent: "#2D3BFF",
  title,
  type: "UI/UX",
  year: new Date().getFullYear(),
  published: new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
  summary: "",
  tools: [],
  fields: [],
  image: "",
  gallery: [],
});

export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}
