import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content";
import { SITE_URL } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const { topics, projects, entries } = getContent();
  return [
    { url: SITE_URL, priority: 1 },
    ...["work", "journal", "contact", ...topics.map((topic) => topic.slug)].map((name) => ({ url: `${SITE_URL}/${name}` })),
    ...projects.map((project) => ({ url: `${SITE_URL}/work/${project.slug}` })),
    ...entries.map((entry) => ({ url: `${SITE_URL}/journal/${entry.slug}`, lastModified: entry.date })),
  ];
}
