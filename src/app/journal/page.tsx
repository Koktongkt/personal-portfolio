import type { Metadata } from "next";
import PickList from "@/components/shell/PickList";
import FlipView from "@/components/screen/FlipView";
import JournalPage from "@/components/screen/JournalPage";
import Screen from "@/components/screen/Screen";
import { entryRow } from "@/components/screen/rows";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Journal", alternates: { canonical: "/journal" } };

export default function JournalList() {
  const { entries } = getContent();
  return (
    <JournalPage>
      <Screen href="/journal" title="Journal" footAt={12}>
        <div className="intro">
          <p>What I&apos;m testing, and what I learn from it.</p>
          {entries.length > 0 && <FlipView />}
        </div>
        {entries.length > 0 ? <PickList label="Entries" look="files" groups={[{ rows: entries.map(entryRow) }]} /> : <p>The first entry is on its way.</p>}
      </Screen>
    </JournalPage>
  );
}
