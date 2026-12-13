import { nextOf, numberOf, displayTitle, projectHref, linkTarget, projectsOpenOnBehance, projects as liveProjects, type ContentProps, type Project } from "@/content/projects";
import SiteFooter from "@/components/SiteFooter";
import RootsStory from "./RootsStory";
import VarnmalaStory from "./VarnmalaStory";
import NotoStory from "./NotoStory";
import ProjectStory from "./ProjectStory";

// Projects that tell their own story; the rest use the standard case-study page (ProjectStory).
const STORIES: Record<string, (props: { project: Project }) => React.ReactNode> = { "roots-foundation": RootsStory, varnmala: VarnmalaStory, noto: NotoStory };

/** One project's page. The live page and the admin's preview both draw this. */
export default function ProjectView({ project, site, projects = liveProjects }: { project: Project } & ContentProps) {
  const next = nextOf(project.slug, projects);
  const Story = STORIES[project.slug];

  return (
    <>
      <main>
        {Story ? <Story project={project} /> : <ProjectStory project={project} />}

        {/* The next project opens where it would from the home page: its own page, or Behance in a new tab */}
        <a
          href={projectHref(next)}
          {...linkTarget(next)}
          className="group relative block overflow-hidden border-t border-line py-20 md:py-32"
          data-cursor-label={projectsOpenOnBehance(next) ? "Behance" : "Next"}
        >
          {/* Just the arrow: it slides off to the right as if leading the way; no picture flooding the band */}
          <div className="relative mx-auto box-content max-w-[100vw] px-4 md:px-6">
            <p className="label mb-4 text-mute">Next · {numberOf(next, projects)}</p>
            <p className="flex items-baseline gap-[0.2em] text-5xl font-bold tracking-[-0.05em] md:text-8xl lg:text-9xl">
              <span>{displayTitle(next)}</span>
              <span aria-hidden className="inline-block text-vermilion transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.2,1)] group-hover:translate-x-[0.35em] group-focus-visible:translate-x-[0.35em]">
                {projectsOpenOnBehance(next) ? "↗" : "→"}
              </span>
            </p>
          </div>
        </a>
      </main>
      <SiteFooter site={site} />
    </>
  );
}
