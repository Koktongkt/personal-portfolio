import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel/square";
import Shell from "@/components/shell/Shell";
import { getContent } from "@/lib/content";
import { VIEW_SCRIPT } from "@/lib/journal-view";
import { SITE_URL } from "@/lib/site-url";
import { buildTree } from "@/lib/terminal/tree";
import "./globals.css";

export function generateMetadata(): Metadata {
  const { site } = getContent();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: site.title, template: "%s | KT" },
    description: site.message,
    alternates: { canonical: "/" },
    openGraph: { siteName: "KT", type: "website", locale: "en", images: [{ url: "/share.png", width: 1200, height: 630, alt: `${site.title}: ${site.headline}` }] },
    twitter: { card: "summary_large_image", images: ["/share.png"] },
  };
}

export const viewport: Viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const content = getContent();
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "KT",
    url: SITE_URL,
    description: content.site.message,
    sameAs: content.site.links.map((link) => link.href),
  };
  return (
    <html lang="en" className={`${GeistMono.variable} ${GeistPixelSquare.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: VIEW_SCRIPT }} />
      </head>
      <body>
        <noscript>
          <style>{".prompt,.playback,.flip{display:none!important}"}</style>
        </noscript>
        <Shell tree={buildTree(content)}>{children}</Shell>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
