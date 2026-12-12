import type { Metadata } from "next";
import IndexView from "@/components/work/IndexView";

export const metadata: Metadata = { title: "Index" };

export default function WorkPage() {
  return <IndexView />;
}
