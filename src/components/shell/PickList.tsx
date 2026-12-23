"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import type { Agent, Picture } from "@/lib/content/types";
import type { Moment } from "@/lib/content/when";
import EitherView from "@/components/screen/EitherView";
import PreviewPane from "./PreviewPane";
import RunLink from "./RunLink";
import { useShell } from "./Shell";

/** One of a picture, agents or text, and a few words about it. */
export type Preview = { picture?: Picture; agents?: Agent[]; text?: string; note?: string };
export type Row = { href: string; name: string; title: string; meta?: string; /** Keeps `meta` on phones, where it is usually left out. */ keep?: boolean; time?: Moment; preview?: Preview };
export type RowGroup = { label?: string; rows: Row[] };

/** Rows with one always selected, moved by pointer, focus or arrow keys. */
export default function PickList({ groups, label, look, start = 4 }: { groups: RowGroup[]; label: string; look?: "wide" | "files"; start?: number }) {
  const { setList, picked, pick, move } = useShell();
  const box = useRef<HTMLDivElement>(null);
  const rows = groups.flatMap((group) => group.rows);
  const hrefs = rows.map((row) => row.href).join(" ");

  useEffect(() => {
    setList(hrefs ? hrefs.split(" ") : null);
    return () => setList(null);
  }, [hrefs, setList]);

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const next = move(event.key === "ArrowUp" ? -1 : 1);
    box.current?.querySelector<HTMLElement>(`[href="${next}"]`)?.focus();
  };

  const selected = picked ?? rows[0]?.href;
  const shown = rows.find((row) => row.href === selected);
  // With one item there is nothing to compare, so the list stands alone.
  const previews = rows.length > 1 && rows.some((row) => row.preview);
  const list = (
    <div ref={box} onKeyDown={onKey}>
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="group">
          {group.label && (
            <h2 className="ln" style={{ "--i": start } as CSSProperties}>
              {group.label}
            </h2>
          )}
          <ul aria-label={group.label ?? label}>
            {group.rows.map((row) => (
              <li key={row.href} className="ln" style={{ "--i": start + 1 + rows.indexOf(row) } as CSSProperties}>
                <RunLink
                  href={row.href}
                  className={["row", look, selected === row.href && "on"].filter(Boolean).join(" ")}
                  onMouseEnter={() => pick(row.href)}
                  onFocus={() => pick(row.href)}
                >
                  <span className="name">{row.name}</span>
                  <span className="title">{row.title}</span>
                  <span className={row.keep ? "meta keep" : "meta"}>
                    {row.meta && <span>{row.meta}</span>}
                    {row.time && <time dateTime={row.time.iso}><EitherView markdown={row.time.text} reader={row.time.long} /></time>}
                  </span>
                </RunLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
  if (!previews || !shown) return list;
  return (
    <div className="browse">
      {list}
      <PreviewPane row={shown} />
    </div>
  );
}
