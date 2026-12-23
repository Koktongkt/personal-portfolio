"use client";

import { READER, VIEW_KEY } from "@/lib/journal-view";

/** Flips the journal between markdown and the reader view. CSS shows the matching words, so there is no state to keep here. */
export default function FlipView() {
  const flip = () => {
    const root = document.documentElement;
    const reader = root.dataset.journal !== READER;
    if (reader) root.dataset.journal = READER;
    else delete root.dataset.journal;
    try {
      if (reader) localStorage.setItem(VIEW_KEY, READER);
      else localStorage.removeItem(VIEW_KEY);
    } catch {
      // Private windows may refuse to store it. The view still flips.
    }
  };
  return (
    <button type="button" className="flip" onClick={flip}>
      <span className="as-markdown">reader view</span>
      <span className="as-reader">markdown view</span>
    </button>
  );
}
