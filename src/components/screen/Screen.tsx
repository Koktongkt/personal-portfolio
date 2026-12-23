import type { ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import RunLink from "@/components/shell/RunLink";
import { getContent } from "@/lib/content";
import { commandFor, promptPath } from "@/lib/terminal/commands";
import { buildTree } from "@/lib/terminal/tree";
import EitherView from "./EitherView";
import Line from "./Line";

type ScreenProps = { href: string; title: string; next?: string; /** Names the next page in the reader view. */ nextTitle?: string; article?: boolean; footAt?: number; children?: ReactNode };

/** A page as command output: the command that opened it, a title, the content, and where to go next. */
export default function Screen({ href, title, next, nextTitle, article, footAt = 18, children }: ScreenProps) {
  const tree = buildTree(getContent());
  const parent = tree.places[href]?.parent ?? "/";
  return (
    <>
      <Line at={0} as="p" className="ran">
        <span>{promptPath(tree, parent)} $</span> {commandFor(tree, parent, href, null)}
      </Line>
      <Line at={2} as="h1" className={article ? "heading article" : "heading"}>
        {title}
      </Line>
      <div className="output">{children}</div>
      <Line at={footAt} as="p" className="foot">
        <BackLink />
        {next && (
          <RunLink href={next} className="cmd">
            <EitherView markdown={commandFor(tree, href, next, null)} reader={`Next: ${nextTitle ?? tree.places[next]?.name}`} />
          </RunLink>
        )}
      </Line>
    </>
  );
}
