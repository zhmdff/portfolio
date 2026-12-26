"use client";

import { useEffect, useState } from "react";
import ProjectCard, { ProjectCardSkeleton } from "./ProjectCard";
import { fetchPinnedPortfolioList, getCachedPinnedPortfolioList, PortfolioListItem } from "@/lib/portfolio-api";
import { useLanguage } from "@/context/LanguageContext";
import { translations } from "@/lib/translations";
import Link from "next/link";
import RevealOnScroll from "@/components/RevealOnScroll";

type ShowcaseKind = "web" | "software" | "package";

interface ShowcaseSectionProps {
  kind: ShowcaseKind;
  title: string;
  viewAllLabel: string;
  id: string;
  initial: PortfolioListItem[] | null; // server-fetched (ISR-cached); null if server fetch failed
}

function ShowcaseSection({ kind, title, viewAllLabel, id, initial }: ShowcaseSectionProps) {
  const { href } = useLanguage();
  const [projects, setProjects] = useState<PortfolioListItem[]>(initial ?? []);
  const [loading, setLoading] = useState(initial === null);

  useEffect(() => {
    // Server data present: skip client fetch (avoids hydration mismatch + cold-API wait).
    if (initial !== null) return;
    let cancelled = false;
    const cached = getCachedPinnedPortfolioList(kind);
    if (cached) {
      setProjects(cached);
      setLoading(false);
    }
    fetchPinnedPortfolioList(kind)
      .then((list) => {
        if (!cancelled) {
          setProjects(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setProjects([]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [kind, initial]);

  // Hide the section entirely when there are no pinned items (after loading completes)
  if (!loading && projects.length === 0) return null;

  return (
    <section className="py-12 space-y-8" id={id}>
      <RevealOnScroll className="flex items-center justify-between">
        <div className="flex items-center space-x-8 flex-1">
          <h2 className="text-xs uppercase tracking-[0.5em] font-medium whitespace-nowrap">
            {title}
          </h2>
          <div className="geometric-line"></div>
        </div>
        <Link
          href={href("/projects")}
          className="text-[10px] uppercase tracking-widest font-medium border border-foreground/20 px-4 py-2 hover:border-foreground hover:bg-foreground hover:text-background transition-all duration-300 ml-8 whitespace-nowrap"
        >
          {viewAllLabel} &rarr;
        </Link>
      </RevealOnScroll>

      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16"
        aria-busy={loading}
      >
        {loading
          ? Array.from({ length: 3 }, (_, idx) => <ProjectCardSkeleton key={idx} />)
          : projects.map((project, idx) => (
              <RevealOnScroll key={project.Id} delay={idx * 0.08}>
                <ProjectCard project={project} />
              </RevealOnScroll>
            ))}
      </div>
    </section>
  );
}

export function WebShowcase({ initial }: { initial: PortfolioListItem[] | null }) {
  const { language } = useLanguage();
  const t = translations[language];
  return (
    <ShowcaseSection
      kind="web"
      title={t.web_projects_title}
      viewAllLabel={t.view_all_projects}
      id="web-projects"
      initial={initial}
    />
  );
}

export function SoftwareShowcase({ initial }: { initial: PortfolioListItem[] | null }) {
  const { language } = useLanguage();
  const t = translations[language];
  return (
    <ShowcaseSection
      kind="software"
      title={t.software_title}
      viewAllLabel={t.view_all_projects}
      id="software"
      initial={initial}
    />
  );
}

export function PackagesShowcase({ initial }: { initial: PortfolioListItem[] | null }) {
  const { language } = useLanguage();
  const t = translations[language];
  return (
    <ShowcaseSection
      kind="package"
      title={t.packages_title}
      viewAllLabel={t.view_all_projects}
      id="packages"
      initial={initial}
    />
  );
}
