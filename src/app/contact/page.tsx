import type { Metadata } from "next";
import Facts, { linkFacts } from "@/components/screen/Facts";
import Screen from "@/components/screen/Screen";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  const { site } = getContent();
  const links = [...(site.email ? [{ label: "email", href: `mailto:${site.email}` }] : []), ...site.links];
  return (
    <Screen href="/contact" title="Have an interesting problem?" footAt={14}>
      <Facts facts={linkFacts(links)} start={5} />
    </Screen>
  );
}
