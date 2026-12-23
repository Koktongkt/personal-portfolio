import type { Metadata } from "next";
import PickList from "@/components/shell/PickList";
import Screen from "@/components/screen/Screen";
import { projectRow } from "@/components/screen/rows";
import { getContent } from "@/lib/content";
import { workGroups } from "@/lib/content/select";

export const metadata: Metadata = { title: "Work", alternates: { canonical: "/work" } };

export default function WorkPage() {
  const groups = workGroups(getContent()).map(({ group, projects }) => ({ label: group, rows: projects.map(projectRow) }));
  return (
    <Screen href="/work" title="Work" footAt={12}>
      <PickList label="Projects" look="wide" groups={groups} />
    </Screen>
  );
}
