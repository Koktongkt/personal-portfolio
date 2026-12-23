import type { Metadata } from "next";
import Facts from "@/components/screen/Facts";
import Screen from "@/components/screen/Screen";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Commands", alternates: { canonical: "/help" } };

export default function HelpPage() {
  const { topics, entries } = getContent();
  const folders = [...topics.map((topic) => topic.slug), "work", "journal"];
  return (
    <Screen href="/help" title="Commands" footAt={15}>
      <Facts
        start={4}
        facts={[
          { label: "ls", value: "list what is here" },
          { label: "cd work", value: `open a folder: ${folders.join(", ")}` },
          { label: "cat", value: entries[0] ? `read a journal entry, such as cat ${entries[0].slug}.md` : "read a journal entry" },
          { label: "cd ..", value: "go back" },
          { label: "contact", value: "ways to reach me" },
          { label: "bot", value: "call the cursor down. bot home sends it back up, bot off lets it rest" },
        ]}
      />
    </Screen>
  );
}
