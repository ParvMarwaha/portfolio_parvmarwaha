import type { Metadata } from "next";
import ExperimentsCanvas from "@/components/toys/ExperimentsCanvas";

export const metadata: Metadata = { title: "Experiments", description: "Little physical toys to grab, tear and fling." };

export default function ExperimentsPage() {
  return <ExperimentsCanvas />;
}
