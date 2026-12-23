import Shot from "@/components/screen/Shot";
import type { Row } from "./PickList";
import RunLink from "./RunLink";

/** What the selected row holds, beside the list. The row is the real link, so this one is for the pointer only. */
export default function PreviewPane({ row }: { row: Row }) {
  const { picture, agents, text, note } = row.preview ?? {};
  return (
    <div className="preview ln" role="group" aria-label={`Preview of ${row.name}`}>
      {picture ? (
        <Shot key={row.href} picture={picture} preview />
      ) : (
        <div key={row.href} className="shot words">
          {agents ? (
            <ul>
              {agents.map((agent) => (
                <li key={agent.name}>
                  <b>{agent.name}</b> {agent.role}
                </li>
              ))}
            </ul>
          ) : (
            <p>{text ?? row.title}</p>
          )}
        </div>
      )}
      <p className="note">
        <span>{row.name}</span> {note}
      </p>
      <RunLink href={row.href} className="open" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
