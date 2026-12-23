import type { ReactNode } from "react";
import type { Link } from "@/lib/content/types";
import Line from "./Line";

export type Fact = { label: string; value: ReactNode };

const plainAddress = (href: string) => href.replace(/^(https?:\/\/(www\.)?|mailto:)/, "").replace(/\/$/, "");

export function linkFacts(links: Link[]): Fact[] {
  return links.map(({ label, href }) => ({
    label: label.toLowerCase(),
    value: (
      <a className="lk" href={href} {...(!href.startsWith("mailto:") && { target: "_blank", rel: "noopener noreferrer" })}>
        {plainAddress(href)}
      </a>
    ),
  }));
}

export default function Facts({ facts, start }: { facts: Fact[]; start: number }) {
  if (facts.length === 0) return null;
  return (
    <dl className="facts">
      {facts.map(({ label, value }, index) => (
        <Line key={label} at={start + index * 2}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </Line>
      ))}
    </dl>
  );
}
