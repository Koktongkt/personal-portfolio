"use client";

import EitherView from "@/components/screen/EitherView";
import RunLink from "./RunLink";
import { useShell } from "./Shell";

export default function BackLink() {
  const { back } = useShell();
  return (
    <RunLink href={back} className="cmd">
      <EitherView markdown="cd .. (back)" reader="Back" />
    </RunLink>
  );
}
