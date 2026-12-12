import type { Metadata } from "next";
import ContactView from "@/components/contact/ContactView";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return <ContactView />;
}
