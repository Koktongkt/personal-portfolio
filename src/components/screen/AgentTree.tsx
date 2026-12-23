import type { Agent } from "@/lib/content/types";
import Line from "./Line";

/** The first agent leads the rest. */
export default function AgentTree({ agents, flow }: { agents: Agent[]; flow: string[] }) {
  return (
    <>
      <ul className="tree">
        {agents.map((agent, index) => (
          <Line key={agent.name} as="li" at={5 + index * 3} className={index === 0 ? "node root" : "node"}>
            <b>{agent.name}</b>
            <span>{agent.role}</span>
            <span className="about">{agent.about}</span>
          </Line>
        ))}
      </ul>
      {flow.length > 0 && (
        <Line as="ol" at={6 + agents.length * 3} className="flow" aria-label="How a request moves through the team">
          {flow.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </Line>
      )}
    </>
  );
}
