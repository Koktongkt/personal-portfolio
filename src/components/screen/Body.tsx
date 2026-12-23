import Markdown, { type Components } from "react-markdown";

const isElsewhere = (address = "") => /^(https?:)?\/\//.test(address);

const parts: Components = {
  h1: ({ children }) => <Heading>{children}</Heading>,
  h2: ({ children }) => <Heading>{children}</Heading>,
  a: ({ href, children }) => (
    <a className="lk" href={href} {...(isElsewhere(href) && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
    </a>
  ),
  img: ({ src, alt }) => {
    const source = typeof src === "string" ? src : "";
    const address = isElsewhere(source) ? source : `/pictures/${source.replace(/^\/?pictures\//, "")}`;
    // Sizes of pictures inside the text are not known, so they load as they are.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={address} alt={alt ?? ""} loading="lazy" />;
  },
};

function Heading({ children }: { children?: React.ReactNode }) {
  return (
    <h2>
      <span aria-hidden="true">## </span>
      {children}
    </h2>
  );
}

/** Text written in a content file. */
export default function Body({ text, className = "read" }: { text: string; className?: string }) {
  if (!text) return null;
  return (
    <div className={className}>
      <Markdown components={parts}>{text}</Markdown>
    </div>
  );
}
