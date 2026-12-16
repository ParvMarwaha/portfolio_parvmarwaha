import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ToyPage from "@/components/toys/ToyPage";
import { TOYS } from "@/components/toys/list";

export const dynamicParams = false;
export const generateStaticParams = () => TOYS.map((t) => ({ id: t.id }));

export async function generateMetadata({ params }: PageProps<"/lab/experiments/[id]">): Promise<Metadata> {
  const { id } = await params;
  const toy = TOYS.find((t) => t.id === id);
  return { title: toy?.title, description: toy?.note };
}

export default async function ExperimentPage({ params }: PageProps<"/lab/experiments/[id]">) {
  const { id } = await params;
  const toy = TOYS.find((t) => t.id === id);
  if (!toy) notFound();
  return <ToyPage id={toy.id} />;
}
