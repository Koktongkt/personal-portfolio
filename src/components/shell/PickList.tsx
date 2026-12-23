"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import RunLink from "./RunLink";
import { useShell } from "./Shell";

export type Row = { href: string; name: string; title: string; meta?: string; /** Keeps `meta` on phones, where it is usually left out. */ keep?: boolean; time?: { text: string; iso: string } };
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
  return (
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
                    {row.time && <time dateTime={row.time.iso}>{row.time.text}</time>}
                  </span>
                </RunLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
