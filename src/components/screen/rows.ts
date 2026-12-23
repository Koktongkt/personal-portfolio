import type { Preview, Row } from "@/components/shell/PickList";
import { opening } from "@/lib/content/lead";
import type { TopicItem } from "@/lib/content/select";
import type { Entry, Project } from "@/lib/content/types";
import { when } from "@/lib/content/when";

/** The best one thing to show of a project: its picture, else its agents, else how it opens. */
function projectPreview({ picture, agents, body, stack }: Project): Preview | undefined {
  const text = opening(body);
  const shown = picture ? { picture } : agents.length > 0 ? { agents } : text ? { text } : undefined;
  return shown && { ...shown, ...(stack && { note: stack }) };
}

function entryPreview({ body, kind }: Entry): Preview | undefined {
  const text = opening(body);
  return text ? { text, note: kind } : undefined;
}

export const projectRow = (project: Project): Row => ({
  href: `/work/${project.slug}`,
  name: `${project.slug}/`,
  title: project.summary,
  meta: project.stack,
  preview: projectPreview(project),
});

export const entryRow = (entry: Entry): Row => ({
  href: `/journal/${entry.slug}`,
  name: `${entry.slug}.md`,
  title: entry.title,
  meta: entry.kind,
  time: when(entry),
  preview: entryPreview(entry),
});

export const itemRow = (entry: TopicItem): Row => (entry.type === "work" ? projectRow(entry.item) : entryRow(entry.item));
