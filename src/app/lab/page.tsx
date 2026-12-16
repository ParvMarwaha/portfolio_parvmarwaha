import type { Metadata } from "next";
import PatchLab from "@/components/patch/PatchLab";

export const metadata: Metadata = {
  title: "Lab",
  description: "Wire a few boxes together and make your own moving picture.",
};

export default function LabPage() {
  return <PatchLab />;
}
