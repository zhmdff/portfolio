"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { translations } from "@/lib/translations";
import SocialLinks from "@/components/SocialLinks";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="flex items-center space-x-8">
        <h2 className="text-xs uppercase tracking-[0.5em] font-medium whitespace-nowrap">{title}</h2>
        <div className="geometric-line flex-1"></div>
      </div>
      {children}
    </section>
  );
}

export default function AboutClient() {
  const { language, href } = useLanguage();
  const t = translations[language];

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

      <main className="flex-1 w-full max-w-3xl mx-auto px-6 sm:px-12 py-12 pb-24 space-y-16">
        <div className="space-y-6">
          <Link
            href={href("/")}
            className="text-[10px] uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity inline-flex items-center gap-2"
          >
            &larr; {t.back_to_home}
          </Link>
          <h1 className="text-4xl sm:text-5xl font-medium tracking-tighter">{t.about_page_title}</h1>
          <p className="text-lg opacity-80 leading-relaxed">{t.about_intro}</p>
        </div>

        <Section title={t.about_story_title}>
          <p className="opacity-80 leading-relaxed">{t.about_story}</p>
        </Section>

        <Section title={t.about_work_title}>
          <ul className="space-y-6">
            {t.about_work.map((w) => (
              <li key={w.name}>
                <h3 className="font-medium">{w.name}</h3>
                <p className="opacity-70 leading-relaxed">{w.text}</p>
              </li>
            ))}
          </ul>
          <Link href={href("/projects")} className="btn-geometric inline-block">
            {t.view_all_projects}
          </Link>
        </Section>

        <Section title={t.about_stack_title}>
          <p className="opacity-80 leading-relaxed">{t.about_stack}</p>
        </Section>

        <Section title={t.about_contact_title}>
          <p className="opacity-80 leading-relaxed">{t.about_contact}</p>
          <div className="flex items-center gap-8">
            <SocialLinks />
            <Link href={`${href("/")}#contact`} className="text-[10px] uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity">
              {t.about_contact_title} &rarr;
            </Link>
          </div>
        </Section>
      </main>
    </div>
  );
}
