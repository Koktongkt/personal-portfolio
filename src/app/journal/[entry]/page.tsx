import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EntryView from "@/components/screen/EntryView";
import JournalPage from "@/components/screen/JournalPage";
import Screen from "@/components/screen/Screen";
import { getContent } from "@/lib/content";
import { when } from "@/lib/content/when";

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().entries.map((entry) => ({ entry: entry.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[entry]">): Promise<Metadata> {
  const { entry: slug } = await params;
  const entry = getContent().entries.find((candidate) => candidate.slug === slug);
  if (!entry) return {};
  return {
    title: entry.title,
    alternates: { canonical: `/journal/${slug}` },
    openGraph: { type: "article", title: entry.title, url: `/journal/${slug}`, publishedTime: when(entry).iso, images: ["/share.png"] },
  };
}

export default async function EntryPage({ params }: PageProps<"/journal/[entry]">) {
  const { entry: slug } = await params;
  const { entries } = getContent();
  const index = entries.findIndex((candidate) => candidate.slug === slug);
  const entry = entries[index];
  if (!entry) notFound();
  const next = entries[index + 1];
  return (
    <JournalPage>
      <Screen href={`/journal/${slug}`} title={entry.title} next={next && `/journal/${next.slug}`} nextTitle={next?.title} article footAt={10}>
        <EntryView entry={entry} />
      </Screen>
    </JournalPage>
  );
}
