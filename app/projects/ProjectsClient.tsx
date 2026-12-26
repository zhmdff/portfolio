"use client";

import { useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { translations } from "@/lib/translations";
import { PortfolioKind, PortfolioListItem } from "@/lib/portfolio-api";
import ProjectCard from "@/components/ProjectCard";
import SocialLinks from "@/components/SocialLinks";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

type FilterValue = "All" | PortfolioKind;

export default function ProjectsClient({ projects }: { projects: PortfolioListItem[] }) {
  const { language, href } = useLanguage();
  const t = translations[language];
  const [activeFilter, setActiveFilter] = useState<FilterValue>("All");

  const counts: Record<PortfolioKind, number> = {
    Web: projects.filter((p) => p.Kind === "Web").length,
    Software: projects.filter((p) => p.Kind === "Software").length,
    Package: projects.filter((p) => p.Kind === "Package").length,
  };

  const allFilterOptions: { value: FilterValue; label: string; count: number }[] = [
    { value: "All", label: t.filter_all, count: projects.length },
    { value: "Web", label: t.filter_web, count: counts.Web },
    { value: "Software", label: t.filter_software, count: counts.Software },
    { value: "Package", label: t.filter_packages, count: counts.Package },
  ];
  const filterOptions = allFilterOptions.filter((opt) => opt.value === "All" || opt.count > 0);

  const filteredProjects =
    activeFilter === "All"
      ? projects
      : projects.filter((p) => p.Kind === activeFilter);

  return (
    <div className="min-h-screen flex flex-col selection:bg-foreground selection:text-background">
      <nav className="sticky top-0 z-50 w-full bg-background/60 backdrop-blur-xl border-b border-foreground/5">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 flex justify-between items-center py-6">
          <Link href={href("/")} className="text-xl font-medium tracking-tighter hover:opacity-70 transition-opacity">
            zhmdff
          </Link>
          <div className="flex items-center gap-8 sm:gap-12">
            <div className="hidden sm:flex items-center gap-8">
              <SocialLinks />
              <LanguageSwitcher />
            </div>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 sm:px-12 py-12 space-y-12">
        <div className="space-y-6">
          <Link
            href={href("/")}
            className="text-[10px] uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity inline-flex items-center gap-2"
          >
            &larr; {t.back_to_home}
          </Link>
          <div className="flex items-center space-x-8">
            <h1 className="text-xs uppercase tracking-[0.5em] font-medium whitespace-nowrap">
              {t.view_all_projects}
            </h1>
            <div className="geometric-line flex-1"></div>
            <span className="text-[10px] uppercase tracking-widest opacity-60 tabular-nums">
              {filteredProjects.length}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {filterOptions.map((opt) => {
              const active = activeFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setActiveFilter(opt.value)}
                  className={`text-[10px] uppercase tracking-widest px-4 py-2 border transition-colors cursor-pointer ${
                    active
                      ? "bg-foreground text-background border-foreground"
                      : "border-foreground/20 text-foreground/70 hover:border-foreground/50 hover:text-foreground"
                  }`}
                >
                  {opt.label} <span className="opacity-60 tabular-nums">({opt.count})</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16 pb-24">
          {filteredProjects.map((project) => (
            <ProjectCard key={project.Id} project={project} />
          ))}
        </div>
      </main>
    </div>
  );
}
