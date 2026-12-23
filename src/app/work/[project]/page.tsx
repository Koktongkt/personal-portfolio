import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectView from "@/components/screen/ProjectView";
import Screen from "@/components/screen/Screen";
import { getContent } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().projects.map((project) => ({ project: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[project]">): Promise<Metadata> {
  const { project: slug } = await params;
  const project = getContent().projects.find((candidate) => candidate.slug === slug);
  return { title: project?.title, description: project?.summary, alternates: { canonical: `/work/${slug}` } };
}

export default async function ProjectPage({ params }: PageProps<"/work/[project]">) {
  const { project: slug } = await params;
  const { projects } = getContent();
  const index = projects.findIndex((candidate) => candidate.slug === slug);
  const project = projects[index];
  if (!project) notFound();
  const next = projects[index + 1];
  return (
    <Screen href={`/work/${slug}`} title={project.title} next={next && `/work/${next.slug}`}>
      <ProjectView project={project} />
    </Screen>
  );
}
