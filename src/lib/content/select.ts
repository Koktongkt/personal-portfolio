import type { Content, Entry, Project } from "./types";

export type TopicItem = { type: "work"; item: Project } | { type: "journal"; item: Entry };

/** Everything that names this topic: projects in their order, then entries newest first. */
export function topicItems(content: Content, topic: string): TopicItem[] {
  return [
    ...content.projects.filter((project) => project.topics.includes(topic)).map((item) => ({ type: "work" as const, item })),
    ...content.entries.filter((entry) => entry.topics.includes(topic)).map((item) => ({ type: "journal" as const, item })),
  ];
}

export function workGroups(content: Content): Array<{ group: string; projects: Project[] }> {
  const groups = new Map<string, Project[]>();
  for (const project of content.projects) groups.set(project.group, [...(groups.get(project.group) ?? []), project]);
  return Array.from(groups, ([group, projects]) => ({ group, projects }));
}
