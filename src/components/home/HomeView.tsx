import HeroMini from "@/components/home/hero/HeroMini";
import Intro from "@/components/home/Intro";
import WorkGrid from "@/components/home/WorkGrid";
import SiteFooter from "@/components/SiteFooter";
import type { ContentProps } from "@/content/projects";

/** The home page. The live page and the admin's preview both draw this. */
export default function HomeView(content: ContentProps) {
  return (
    <>
      <main className="relative">
        <div data-hero-sticky>
          <HeroMini site={content.site} />
        </div>
        <Intro {...content} />
        <WorkGrid {...content} />
      </main>
      <SiteFooter site={content.site} />
    </>
  );
}
