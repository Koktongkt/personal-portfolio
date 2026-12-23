/** The same words said two ways: one for the markdown view, one for the reader view. */
export default function EitherView({ markdown, reader }: { markdown: string; reader: string }) {
  return (
    <>
      <span className="as-markdown">{markdown}</span>
      <span className="as-reader">{reader}</span>
    </>
  );
}
