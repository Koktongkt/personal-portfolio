"use client";

import RunLink from "./RunLink";
import { useShell } from "./Shell";

export default function BackLink() {
  const { back } = useShell();
  return (
    <RunLink href={back} className="cmd">
      cd .. (back)
    </RunLink>
  );
}
