import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PickList from "@/components/shell/PickList";
import Body from "@/components/screen/Body";
import EntryView from "@/components/screen/EntryView";
import GithubView from "@/components/screen/GithubView";
import JournalPage from "@/components/screen/JournalPage";
import ProjectView from "@/components/screen/ProjectView";
import Screen from "@/components/screen/Screen";
import { itemRow } from "@/components/screen/rows";
import { getContent } from "@/lib/content";
import { topicItems } from "@/lib/content/select";

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return getContent().topics.map((topic) => ({ topic: topic.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[topic]">): Promise<Metadata> {
  const { topic: slug } = await params;
  const content = getContent();
  const topic = content.topics.find((candidate) => candidate.slug === slug);
  const items = topicItems(content, slug);
  // A topic with one item shows that item, so search engines are pointed to the item's own page.
  const canonical = items.length === 1 && topic?.layout === "list" ? `/${items[0].type}/${items[0].item.slug}` : `/${slug}`;
  return { title: topic?.title, alternates: { canonical } };
}

export default async function TopicPage({ params }: PageProps<"/[topic]">) {
  const { topic: slug } = await params;
  const content = getContent();
  const index = content.topics.findIndex((candidate) => candidate.slug === slug);
  const topic = content.topics[index];
  if (!topic) notFound();

  const items = topicItems(content, slug);
  const next = content.topics[index + 1];
  const [only] = items;
  return (
    <Screen href={`/${slug}`} title={topic.title} next={next && `/${next.slug}`} footAt={topic.layout === "github" ? 26 : 20}>
      <Body text={topic.body} className="intro" />
      {topic.layout === "github" ? (
        <GithubView />
      ) : items.length > 1 ? (
        <PickList label={topic.title} look="files" groups={[{ rows: items.map(itemRow) }]} />
      ) : only?.type === "work" ? (
        <ProjectView project={only.item} named />
      ) : only?.type === "journal" ? (
        <JournalPage>
          <EntryView entry={only.item} named />
        </JournalPage>
      ) : (
        !topic.body && <p className="quiet">Nothing here yet.</p>
      )}
    </Screen>
  );
}
