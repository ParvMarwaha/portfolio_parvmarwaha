import WorkIndex from "@/components/WorkIndex";
import SiteFooter from "@/components/SiteFooter";
import type { ContentProps } from "@/content/projects";

export default function IndexView({ site, projects }: ContentProps) {
  return (
    <>
      <main className="min-h-screen px-4 pb-20 pt-28 md:px-6 md:pb-28 md:pt-36">
        <div className="mx-auto max-w-[100vw]">
        <WorkIndex projects={projects} />
        </div>
      </main>
      <SiteFooter site={site} />
    </>
  );
}
