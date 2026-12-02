import type { Metadata } from "next";
import ProjectDetailPage, { projectMetadata } from "./ProjectDetailPage";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return projectMetadata("az", (await params).slug);
}

export default async function Page({ params }: PageProps) {
  return <ProjectDetailPage lang="az" slug={(await params).slug} />;
}
