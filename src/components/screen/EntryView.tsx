import type { Entry } from "@/lib/content/types";
import { when } from "@/lib/content/when";
import Body from "./Body";
import EitherView from "./EitherView";
import FlipView from "./FlipView";
import Line from "./Line";

/** One journal entry. `named` adds its title, for a topic that shows its only entry directly. */
export default function EntryView({ entry, named }: { entry: Entry; named?: boolean }) {
  const { text, long, iso } = when(entry);
  return (
    <article>
      {named && (
        <Line as="p" at={4} className="named">
          {entry.title}
        </Line>
      )}
      <Line as="p" at={4} className="dateline">
        <span>{entry.kind}</span> <time dateTime={iso}><EitherView markdown={text} reader={long} /></time>
        <FlipView />
      </Line>
      <Line at={6}>
        <Body text={entry.body} />
      </Line>
    </article>
  );
}
