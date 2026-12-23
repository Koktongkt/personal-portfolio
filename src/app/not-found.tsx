import type { Metadata } from "next";
import RunLink from "@/components/shell/RunLink";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <>
      <h1 className="heading">Not found</h1>
      <div className="output">
        <p>There is nothing at this address.</p>
      </div>
      <p className="foot">
        <RunLink href="/" className="cmd">
          cd ~ (home)
        </RunLink>
      </p>
    </>
  );
}
