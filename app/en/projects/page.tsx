import type { Metadata } from "next";
import ProjectsPage, { projectsMetadata } from "@/app/projects/ProjectsPage";

export const revalidate = 300;
export const metadata: Metadata = projectsMetadata("en");

export default ProjectsPage;
