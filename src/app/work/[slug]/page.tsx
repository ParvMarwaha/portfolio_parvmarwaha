import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects, getProject, displayTitle } from "@/content/projects";
import { ReadingProgress } from "@/components/ProjectChrome";
import ProjectView from "@/components/work/ProjectView";
import StartAtTop from "@/components/work/StartAtTop";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  return project ? { title: displayTitle(project), description: project.summary } : {};
}

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <>
      <StartAtTop />
      <ReadingProgress />
      <ProjectView project={project} />
    </>
  );
}
