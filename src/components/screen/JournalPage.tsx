import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";

/** Everything inside follows the reader's chosen journal view. */
export default function JournalPage({ children }: { children: ReactNode }) {
  return <div className={`journal ${GeistSans.variable}`}>{children}</div>;
}
