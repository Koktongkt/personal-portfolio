import PickList from "@/components/shell/PickList";
import RunLink from "@/components/shell/RunLink";
import Line from "@/components/screen/Line";
import { getContent } from "@/lib/content";
import { when } from "@/lib/content/when";
import { getAllTimeContributions } from "@/lib/github";

export const revalidate = 3600;

export default async function Home() {
  const { site, topics, entries } = getContent();
  const latest = entries[0];
  const contributions = topics.some((topic) => topic.layout === "github") ? await getAllTimeContributions() : undefined;
  const rows = topics.map((topic) => {
    const live = topic.layout === "github" && contributions;
    return {
      href: `/${topic.slug}`,
      name: `${topic.slug}/`,
      title: topic.title,
      meta: live ? `${live.toLocaleString("en")} contributions, all time` : topic.hint,
      keep: Boolean(live),
    };
  });
  return (
    <>
      <h1 className="ln hero">
        {site.headline}
        <span className="block" aria-hidden="true" />
      </h1>
      <PickList
        label="What I'm exploring"
        groups={[{ rows }]}
      />
      {latest && (
        <Line at={9} as="p" className="latest">
          <span>latest note</span>
          <time dateTime={when(latest).iso}>{when(latest).text}</time>
          <RunLink href={`/journal/${latest.slug}`}>{latest.title}</RunLink>
        </Line>
      )}
    </>
  );
}
