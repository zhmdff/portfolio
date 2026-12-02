import type { Metadata } from "next";
import AboutPage, { aboutMetadata } from "@/app/about/AboutPage";

export const metadata: Metadata = aboutMetadata("en");

export default function Page() {
  return <AboutPage lang="en" />;
}
