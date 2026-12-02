import type { Metadata } from "next";
import AboutPage, { aboutMetadata } from "./AboutPage";

export const metadata: Metadata = aboutMetadata("az");

export default function Page() {
  return <AboutPage lang="az" />;
}
