"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useShell } from "./Shell";

/** A link inside the site. Clicking types its command first; opening it in a new tab, or without JavaScript, just works. */
export default function RunLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  const { go } = useShell();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        event.preventDefault();
        go(href);
      }}
    />
  );
}
