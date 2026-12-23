import type { Row } from "@/components/shell/PickList";
import type { TopicItem } from "@/lib/content/select";
import type { Entry, Project } from "@/lib/content/types";
import { when } from "@/lib/content/when";

export const projectRow = (project: Project): Row => ({
  href: `/work/${project.slug}`,
  name: `${project.slug}/`,
  title: project.summary,
  meta: project.stack,
});

export const entryRow = (entry: Entry): Row => ({
  href: `/journal/${entry.slug}`,
  name: `${entry.slug}.md`,
  title: entry.title,
  meta: entry.kind,
  time: when(entry),
});

export const itemRow = (entry: TopicItem): Row => (entry.type === "work" ? projectRow(entry.item) : entryRow(entry.item));
